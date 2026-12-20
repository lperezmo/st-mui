"""Regression coverage for the semantic-release lock synchronization path."""

from __future__ import annotations

import importlib.util
import re
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
HAS_TOMLLIB = importlib.util.find_spec("tomllib") is not None


def _semantic_release_config() -> str:
    pyproject = (ROOT / "pyproject.toml").read_text(encoding="utf-8")
    match = re.search(
        r"(?ms)^\[tool\.semantic_release\]\n(?P<body>.*?)(?=^\[|\Z)",
        pyproject,
    )
    assert match is not None
    return match.group("body")


def test_release_lock_command_is_exact_and_fail_fast() -> None:
    config = _semantic_release_config()
    command_match = re.search(r"(?m)^build_command = '(?P<command>[^']+)'$", config)

    assert command_match is not None
    assert command_match.group("command") == (
        'python -m pip install "uv==0.13.12"'
        ' && uv lock --upgrade-package "st-mui"'
        " && git add uv.lock"
    )


def test_release_and_ci_verify_the_tagged_lock() -> None:
    release_workflow = (ROOT / ".github/workflows/release.yml").read_text(
        encoding="utf-8"
    )
    tests_workflow = (ROOT / ".github/workflows/tests.yml").read_text(encoding="utf-8")
    manual_publish_workflow = (ROOT / ".github/workflows/publish.yml").read_text(
        encoding="utf-8"
    )

    assert "uv lock --check" in release_workflow
    assert "python scripts/assert_lock_security.py" in release_workflow
    assert "uv lock --check" in tests_workflow
    assert "python scripts/assert_lock_security.py" in tests_workflow
    assert "uv lock --check" in manual_publish_workflow
    assert "python scripts/assert_lock_security.py" in manual_publish_workflow


WORKFLOWS = sorted((ROOT / ".github/workflows").glob("*.yml"))
RELEASE_WORKFLOWS = ("release.yml", "publish.yml")


def _jobs(workflow: str) -> dict[str, str]:
    """Split a workflow's text into its top-level jobs, keyed by job id."""
    body = workflow.split("\njobs:\n", 1)[1]
    parts = re.split(r"(?m)^  ([A-Za-z0-9_-]+):\n", body)
    return dict(zip(parts[1::2], parts[2::2], strict=True))


def test_workflows_pin_actions_to_full_commit_shas() -> None:
    assert {path.name for path in WORKFLOWS} >= {"tests.yml", *RELEASE_WORKFLOWS}
    for path in WORKFLOWS:
        workflow = path.read_text(encoding="utf-8")
        action_refs = re.findall(r"(?m)^\s*(?:- )?uses:\s+([^\s#]+)", workflow)

        assert action_refs
        assert all(
            re.fullmatch(r"[^@]+@[0-9a-f]{40}", action_ref)
            for action_ref in action_refs
        ), f"{path.name} contains mutable action references: {action_refs}"


def _without_comments(text: str) -> str:
    lines = (re.sub(r"(^|\s)#.*$", "", line).rstrip() for line in text.splitlines())
    return "\n".join(line for line in lines if line.strip()) + "\n"


def test_workflows_grant_no_default_token_permissions() -> None:
    for path in WORKFLOWS:
        workflow = _without_comments(path.read_text(encoding="utf-8"))
        match = re.search(r"(?m)^permissions:(.*)\n((?:  .+\n)*)", workflow)

        assert match is not None, f"{path.name} has no top-level permissions"
        granted = [match.group(1).strip(), *match.group(2).split("\n")]
        granted = [grant.strip() for grant in granted if grant.strip()]
        assert all(
            grant == "{}" or re.fullmatch(r"[a-z-]+: (read|none)", grant)
            for grant in granted
        ), (
            f"{path.name} grants {granted} to every job; grant write access "
            "on the one job that needs it"
        )


def _script_lines(workflow: str) -> list[tuple[int, str]]:
    """Return the numbered lines of a workflow that are shell script text."""
    found = []
    block_indent: int | None = None
    for number, line in enumerate(workflow.splitlines(), start=1):
        indent = len(line) - len(line.lstrip())
        if block_indent is not None and line.strip() and indent <= block_indent:
            block_indent = None
        run = re.match(r"(\s*(?:- )?)run:(.*)", line)
        if block_indent is None and run is not None:
            # A block scalar ends at the first line indented no deeper than
            # the "run" key itself, which sits after any "- " list marker.
            if re.fullmatch(r"[|>][+-]?\d?[+-]?", run.group(2).strip()):
                block_indent = len(run.group(1))
            found.append((number, line))
        elif block_indent is not None:
            found.append((number, line))
    return found


def test_script_lines_cover_run_blocks_only() -> None:
    workflow = """
      - run: |+
          echo one
        env:
          A: ${{ github.ref }}
      - name: x
        run: echo two
        working-directory: here
"""
    assert [line.strip() for _, line in _script_lines(workflow)] == [
        "- run: |+",
        "echo one",
        "run: echo two",
    ]


def test_run_steps_do_not_interpolate_expressions() -> None:
    """A ${{ }} inside a script is pasted in as code; pass values through env."""
    for path in WORKFLOWS:
        scripts = _script_lines(path.read_text(encoding="utf-8"))

        assert scripts
        for number, line in scripts:
            assert "${{" not in line, (
                f"{path.name}:{number} interpolates an expression into a script"
            )


def test_dists_are_built_without_publish_credentials() -> None:
    """Dependency code runs in the build job; only later jobs may publish."""
    for workflow_name in RELEASE_WORKFLOWS:
        jobs = _jobs(
            (ROOT / ".github/workflows" / workflow_name).read_text(encoding="utf-8")
        )
        build, publish = jobs["build"], jobs["publish"]

        assert "bun install --frozen-lockfile" in build
        assert "id-token" not in build and "contents: write" not in build
        assert "persist-credentials: false" in build
        assert (
            "pip install --require-hashes -r .github/requirements/release-tools.txt"
            in build
        )
        assert "python -m build --no-isolation" in build

        assert "id-token: write" in publish
        assert "contents: write" not in publish
        assert "actions/checkout" not in publish
        assert not re.search(r"(?m)^\s*(?:- )?run:", publish)


def test_pypi_uploads_are_attested() -> None:
    """Each publish step signs its files so PyPI can show their provenance."""
    for workflow_name in RELEASE_WORKFLOWS:
        publish = _jobs(
            (ROOT / ".github/workflows" / workflow_name).read_text(encoding="utf-8")
        )["publish"]
        step = publish.split("pypa/gh-action-pypi-publish@", 1)[1]

        assert re.search(r"(?m)^\s+attestations: true\s*$", step), workflow_name
        assert "attestations: false" not in publish
        # Signing needs the same id-token permission as trusted publishing.
        assert "id-token: write" in publish
        # The action quietly turns attestations off when a password is set
        # or the upload goes anywhere other than pypi.org.
        assert "password:" not in publish
        assert "repository-url:" not in publish


def test_release_assets_job_only_handles_built_files() -> None:
    """It holds a write token, so it must not check out or run repo code."""
    workflow = (ROOT / ".github/workflows/release.yml").read_text(encoding="utf-8")
    job = _jobs(workflow)["release-assets"]

    assert "id-token" not in job
    assert "actions/checkout" not in job
    assert "actions/download-artifact" in job
    runs = re.findall(r"(?m)^\s*(?:- )?run:\s*(.*)$", job)
    assert runs == ['gh release upload "$TAG" dist/* --clobber']


def test_release_tools_lock_is_hash_pinned() -> None:
    lock = (ROOT / ".github/requirements/release-tools.txt").read_text(encoding="utf-8")
    pins = re.findall(r"(?m)^([A-Za-z0-9_.-]+)==\S+((?:.*\\\n)+.*)", lock)
    names = {name.lower() for name, _ in pins}

    assert {"build", "twine", "setuptools", "wheel"} <= names
    assert all("--hash=sha256:" in rest for _, rest in pins)
    # Every requirement line is an exact pin: nothing floats.
    requirement_lines = [
        line for line in lock.splitlines() if line and not line.startswith((" ", "#"))
    ]
    assert len(requirement_lines) == len(pins)


@pytest.mark.skipif(not HAS_TOMLLIB, reason="lock guard runs in Python 3.13 CI jobs")
def test_lock_guard_rejects_project_version_drift(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    from scripts.assert_lock_security import main as assert_lock_security

    (tmp_path / "st_mui").mkdir()
    project = '[project]\nname = "st-mui"\nversion = "0.5.0"\n'
    (tmp_path / "pyproject.toml").write_text(project, encoding="utf-8")
    (tmp_path / "st_mui/pyproject.toml").write_text(project, encoding="utf-8")
    (tmp_path / "uv.lock").write_text(
        """
version = 1

[[package]]
name = "gitpython"
version = "3.1.57"

[[package]]
name = "st-mui"
version = "0.4.0"
""".lstrip(),
        encoding="utf-8",
    )
    monkeypatch.chdir(tmp_path)

    with pytest.raises(
        SystemExit,
        match=r"uv\.lock st-mui version '0\.4\.0' does not match project version 0\.5\.0",
    ):
        assert_lock_security()


@pytest.mark.skipif(not HAS_TOMLLIB, reason="lock guard runs in Python 3.13 CI jobs")
def test_lock_guard_floors(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    from scripts.assert_lock_security import main as assert_lock_security

    (tmp_path / "st_mui").mkdir()
    project = '[project]\nname = "st-mui"\nversion = "0.5.0"\n'
    (tmp_path / "pyproject.toml").write_text(project, encoding="utf-8")
    (tmp_path / "st_mui/pyproject.toml").write_text(project, encoding="utf-8")
    lock = tmp_path / "uv.lock"
    monkeypatch.chdir(tmp_path)

    # Packages absent from the resolution pass; a present one below its floor fails.
    lock.write_text(
        'version = 1\n\n[[package]]\nname = "st-mui"\nversion = "0.5.0"\n',
        encoding="utf-8",
    )
    assert_lock_security()

    with lock.open("a", encoding="utf-8") as handle:
        handle.write('\n[[package]]\nname = "tornado"\nversion = "6.5.7"\n')
    with pytest.raises(
        SystemExit, match=r"tornado 6\.5\.7 is below the secure floor 6\.5\.8"
    ):
        assert_lock_security()
