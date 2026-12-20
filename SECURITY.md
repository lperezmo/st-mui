# Security policy

## Supported versions

Security fixes go into the latest release on PyPI. Older versions are not
patched; upgrade to the newest `st-mui` to pick up a fix.

## Reporting a vulnerability

Please report vulnerabilities privately, not in a public issue:

1. Open the repository's **Security** tab.
2. Choose **Report a vulnerability** and describe the problem, the affected
   version, and how to reproduce it.

You should get a reply within a week. Once a fix is released, the advisory is
published with credit to the reporter unless they ask otherwise.

## Scope

This policy covers the code in this repository: the Python wrappers, the
frontend bundles built from `st_mui/frontend`, and the build and release
workflows. Vulnerabilities in Material UI, MUI X or Streamlit themselves
belong with those projects, though a report is welcome here when `st-mui` needs
a dependency bump to pick up their fix.
