"""``set_value`` replaces the value of a keyed component from Python."""

from __future__ import annotations

import datetime as dt
import importlib
import sys
from typing import Any

import pytest
import streamlit as st

from st_mui import _compat, _set_value
from st_mui._set_value import set_value, with_set_value


@pytest.fixture
def state(monkeypatch):
    values: dict[str, Any] = {}
    monkeypatch.setattr(st, "session_state", values)
    return values


@pytest.fixture
def load(monkeypatch, state):
    loaded = []

    def _load(widget: str):
        calls: list[dict[str, Any]] = []

        def register(_name: str, **_kwargs: Any):
            def render(**kwargs: Any):
                calls.append(kwargs)
                key = kwargs.get("key")
                if key is None:
                    return kwargs["default"]
                return state.setdefault(str(key), dict(kwargs["default"]))

            return with_set_value(render)

        monkeypatch.setattr(_compat, "component", register)
        name = f"st_mui.{widget}"
        sys.modules.pop(name, None)
        loaded.append(name)
        return getattr(importlib.import_module(name), widget), calls

    yield _load
    for name in loaded:
        sys.modules.pop(name, None)


@pytest.mark.parametrize(
    ("widget", "kwargs", "value", "expected", "sent"),
    [
        ("slider", {"value": 10}, 20, 20, {"selectedValue": 20}),
        ("slider", {"value": (1, 2)}, (3, 4), (3, 4), {"selectedValue": [3, 4]}),
        ("rating", {"value": 1}, 3, 3, {"selectedValue": 3}),
        ("rating", {"value": 1}, None, None, {"selectedValue": None}),
        (
            "autocomplete",
            {"options": ["a", "b"], "value": "a"},
            "b",
            "b",
            {"selectedValue": "b"},
        ),
        (
            "date_picker",
            {"value": dt.date(2026, 1, 5)},
            dt.date(2026, 3, 9),
            dt.date(2026, 3, 9),
            {"value": "2026-03-09"},
        ),
        (
            "time_picker",
            {"value": dt.time(9, 30)},
            dt.time(14, 45),
            dt.time(14, 45),
            {"value": "14:45:00"},
        ),
        (
            "date_time_picker",
            {"value": dt.datetime(2026, 1, 5, 9, 30)},
            dt.datetime(2026, 3, 9, 14, 45),
            dt.datetime(2026, 3, 9, 14, 45),
            {"value": "2026-03-09T14:45:00"},
        ),
        (
            "date_range_picker",
            {"value": (dt.date(2026, 1, 5), dt.date(2026, 1, 9))},
            (dt.date(2026, 3, 9), dt.date(2026, 3, 12)),
            (dt.date(2026, 3, 9), dt.date(2026, 3, 12)),
            {"startValue": "2026-03-09", "endValue": "2026-03-12"},
        ),
    ],
)
def test_replaces_what_the_user_selected(
    state, load, widget, kwargs, value, expected, sent
):
    render, calls = load(widget)
    first = render(key="c", **kwargs)
    set_value("c", value)
    assert render(key="c", **kwargs) == expected != first
    assert calls[-1]["data"]["setValue"]["data"] == sent
    # What value= gives stays as it is, so the browser can tell the two apart.
    assert {name: calls[-1]["data"][name] for name in sent} == {
        name: calls[0]["data"][name] for name in sent
    }


def _browser(state, value, seen=None):
    """What the browser sends with a rerun: its value, and the last set it showed."""
    state["c"] = {"selected_value": value, **({"set_value_id": seen} if seen else {})}


def test_holds_until_the_browser_shows_it_then_the_user_decides(state, load):
    render, calls = load("slider")
    kwargs = {"value": 10}
    render(key="c", **kwargs)
    set_value("c", 20)
    for _ in range(3):
        # Still the user's old value: a closed popover, or a click made too soon.
        _browser(state, 11)
        assert render(key="c", **kwargs) == 20
        assert calls[-1]["data"]["setValue"]["confirmed"] is False
    seen = calls[-1]["data"]["setValue"]["id"]
    _browser(state, 20, seen)
    assert render(key="c", **kwargs) == 20
    assert calls[-1]["data"]["setValue"]["confirmed"] is True
    _browser(state, 11, seen)
    assert render(key="c", **kwargs) == 11


def test_the_same_value_in_every_run_needs_one_confirmation(state, load):
    render, calls = load("slider")
    ids, shows = [], []
    for run in range(5):
        set_value("c", 20)
        assert render(key="c", **{"value": 10}) == 20
        request = calls[-1]["data"]["setValue"]
        ids.append(request["id"])
        shows.append(request["show"])
        if run == 3:
            _browser(state, 11, request["id"])  # the user picks another one
        else:
            _browser(state, 20, request["id"])
    assert len(set(ids[:4])) == 1
    assert ids[4] != ids[3]
    assert len(set(shows)) == 5


def test_on_change_is_for_the_user_only(state, load):
    render, calls = load("slider")
    changes = []
    kwargs = {**{"value": 10}, "key": "c", "on_change": lambda: changes.append(1)}
    render(**kwargs)

    def report():
        next(
            call
            for name, call in calls[-1].items()
            if name == "on_selected_value_change"
        )()

    report()
    assert changes == [1]
    set_value("c", 20)
    render(**kwargs)
    seen = calls[-1]["data"]["setValue"]["id"]
    _browser(state, 11)
    report()  # sent before the browser had the new value
    _browser(state, 20, seen)
    report()  # the confirmation
    assert changes == [1]
    render(**kwargs)
    _browser(state, 11, seen)
    report()
    assert changes == [1, 1]


def test_other_components_are_left_alone(state, load):
    render, calls = load("slider")
    set_value("other", 20)
    render(key="c", value=10)
    render(value=10)
    assert all("setValue" not in call["data"] for call in calls)


def test_a_refused_value_changes_nothing_and_is_refused_once(state, load):
    render, calls = load("slider")
    first = render(key="c", value=10)
    set_value("c", (20, 30))
    with pytest.raises((TypeError, ValueError)):
        render(key="c", value=10)
    assert render(key="c", value=10) == first
    assert "setValue" not in calls[-1]["data"]


def test_a_component_without_its_state_starts_over(state, load):
    render, calls = load("slider")
    set_value("c", 20)
    render(key="c", value=10)
    del state["c"]
    render(key="c", value=10)
    assert "setValue" not in calls[-1]["data"]


def test_the_app_can_change_its_list_afterwards(state, load):
    render, _ = load("autocomplete")
    value = ["b"]
    set_value("c", value)
    value.append("a")
    assert render(key="c", options=["a", "b"], multiple=True) == ["b"]


def test_components_without_a_value_say_so(state, load):
    render, _ = load("tree_view")
    set_value("c", "a")
    with pytest.raises(ValueError, match="does not support"):
        render(items=[{"id": "a", "label": "a"}], key="c")


@pytest.mark.parametrize("key", [None, True, 1.5])
def test_needs_a_key(state, key):
    with pytest.raises(TypeError, match="key"):
        set_value(key, 1)


def test_a_value_the_component_no_longer_takes_gives_way(state, load):
    render, calls = load("slider")
    set_value("c", 80)
    assert render(key="c", value=10) == 80
    assert render(key="c", value=10, max_value=50) == 10
    assert calls[-1]["data"]["setValue"]["data"] is None


def test_a_change_back_to_the_set_value_is_still_the_user(state, load):
    render, calls = load("slider")
    changes = []
    set_value("c", 20)
    render(key="c", on_change=lambda: changes.append(1), **{"value": 10})
    seen = calls[-1]["data"]["setValue"]["id"]
    for value in (20, 11, 20):
        _browser(state, value, seen)
        calls[-1]["on_selected_value_change"]()
    assert changes == [1, 1]


def test_a_rerun_during_the_check_does_not_lose_the_value(state, load, monkeypatch):
    class Rerun(BaseException):
        pass

    def stop(*_args):
        raise Rerun

    render, _ = load("slider")
    set_value("c", 20)
    with monkeypatch.context() as patch:
        patch.setattr(_set_value, "_check", stop)
        with pytest.raises(Rerun):
            render(key="c", **{"value": 10})
    assert render(key="c", **{"value": 10}) == 20


def test_a_number_as_key(state, load):
    render, _ = load("slider")
    set_value(7, 20)
    assert render(key=7, **{"value": 10}) == 20
