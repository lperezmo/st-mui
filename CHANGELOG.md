# CHANGELOG


## v0.7.1 (2026-12-23)

### Bug Fixes

- A refused set_value no longer comes back from the browser
  ([#45](https://github.com/lperezmo/st-mui/pull/45),
  [`469f9a2`](https://github.com/lperezmo/st-mui/commit/469f9a284241933b5063bb9bb2aba78a43eb2325))

### Chores

- Bump demo app requirement to v0.7.0
  ([`a172de0`](https://github.com/lperezmo/st-mui/commit/a172de06bceba84b72af8594ca6f63e46b65ea13))


## v0.7.0 (2026-12-23)

### Chores

- Bump demo app requirement to v0.6.1
  ([`c1e2f6d`](https://github.com/lperezmo/st-mui/commit/c1e2f6d5f5d95cd91e4e5a711dc2b091edeccd70))

### Features

- Set a component's value from Python with set_value
  ([#44](https://github.com/lperezmo/st-mui/pull/44),
  [`22b1fd9`](https://github.com/lperezmo/st-mui/commit/22b1fd9b4507de9f7e2738e1d6677ad72ab16a2d))


## v0.6.1 (2026-12-23)

### Bug Fixes

- Return typed grid filters, slider maximum and remaining selections, and stop endless reruns
  ([#43](https://github.com/lperezmo/st-mui/pull/43),
  [`3e293f2`](https://github.com/lperezmo/st-mui/commit/3e293f289cf2e9e58753acbc76922099f25625c5))

### Build System

- Bring actions, build tools and locked dependencies up to date
  ([#42](https://github.com/lperezmo/st-mui/pull/42),
  [`458c230`](https://github.com/lperezmo/st-mui/commit/458c230d6c4f2cca99817159f72d5179e8e29df1))

### Chores

- Bump demo app requirement to v0.6.0
  ([`0582915`](https://github.com/lperezmo/st-mui/commit/05829150a151b7de1c67553292c5b5cb809b151b))


## v0.6.0 (2026-12-20)

### Build System

- Bump pinned bun to 1.4.4 ([#34](https://github.com/lperezmo/st-mui/pull/34),
  [`0feb3b6`](https://github.com/lperezmo/st-mui/commit/0feb3b6201a2c39eef9c5d14a460908176f5fa26))

- Require Python 3.11 so the lock can take Pillow 13
  ([`e6e8930`](https://github.com/lperezmo/st-mui/commit/e6e893085d08b41014b1b34da4798c8bca12f495))

- **frontend**: Bump bun to 1.5.0 and drop canary
  ([#36](https://github.com/lperezmo/st-mui/pull/36),
  [`09da470`](https://github.com/lperezmo/st-mui/commit/09da470417a04f6f25fdcb15c21c6f35dab28685))

- **frontend**: Bump vite to 8.3.7 and ws to 8.23.0
  ([#35](https://github.com/lperezmo/st-mui/pull/35),
  [`5c6b8e5`](https://github.com/lperezmo/st-mui/commit/5c6b8e58bcdf531e94750c96367ebeb86a29e2c6))

- **frontend**: Move frontend tooling from npm to bun
  ([`e0ae901`](https://github.com/lperezmo/st-mui/commit/e0ae90127541db83040eab56fbd64ada7344bc89))

### Chores

- **deps**: Bump the npm_and_yarn group across 1 directory with 2 updates
  ([`f1c02e4`](https://github.com/lperezmo/st-mui/commit/f1c02e49834b11e654005dd41338e99105c539da))

- **deps**: Bump tornado, gitpython and urllib3 for security alerts; group Dependabot security
  updates
  ([`e91e0e7`](https://github.com/lperezmo/st-mui/commit/e91e0e7b86ff53b04ab484e4bbaf75f253b047e7))

- **deps**: Clear lockfile security advisories
  ([`04c9255`](https://github.com/lperezmo/st-mui/commit/04c9255930a348c0686fa7221242d1ec508ead9a))

- **frontend**: Declare @testing-library/dom explicitly
  ([`32a5d29`](https://github.com/lperezmo/st-mui/commit/32a5d2955a1677f233f9ee34308e28e87630ca30))

- **frontend**: Enforce type imports and unused-code checks
  ([`cf1e161`](https://github.com/lperezmo/st-mui/commit/cf1e1615aa14f45ef57212c728d54d5ac2ea93f3))

- **frontend**: Format with prettier and gate it in CI
  ([`78ab717`](https://github.com/lperezmo/st-mui/commit/78ab717faccc78c6f89a95909232249274e72638))

- **frontend**: Pin prettier config and add a format:check script
  ([`8f3a5f6`](https://github.com/lperezmo/st-mui/commit/8f3a5f62f33fcddc6b5e8194d95ee2e1e1240a0f))

- **frontend**: Swap tree view tests to testing-library and dedupe ids
  ([`e9bec60`](https://github.com/lperezmo/st-mui/commit/e9bec60c7397455438c60d054c3ce1dc973a9966))

### Continuous Integration

- Harden the release pipeline and build tooling ([#37](https://github.com/lperezmo/st-mui/pull/37),
  [`92182a1`](https://github.com/lperezmo/st-mui/commit/92182a1f42a72d5ff6f0bff805d18d634219330d))

- Let the lock guard pass packages Streamlit no longer installs
  ([`ebd5d1c`](https://github.com/lperezmo/st-mui/commit/ebd5d1c0e8d086ff220c814748e2f18468e74d1d))

- Publish PyPI attestations ([#39](https://github.com/lperezmo/st-mui/pull/39),
  [`01c20aa`](https://github.com/lperezmo/st-mui/commit/01c20aa83b9831ce7f60de982e7a2b303001ed97))

- Redeploy the demo app after a release, once PyPI can serve it
  ([`175e34b`](https://github.com/lperezmo/st-mui/commit/175e34b60f0968568c84ebef538aa6155a8a1f36))

- Submit bun.lock to the dependency graph
  ([`69486c6`](https://github.com/lperezmo/st-mui/commit/69486c6c1947f94277f65cd43a015a9c232c769e))

### Features

- **rating**: Add show_value to write the rating beside the stars
  ([#41](https://github.com/lperezmo/st-mui/pull/41),
  [`0e062fd`](https://github.com/lperezmo/st-mui/commit/0e062fd843ea4312ce32b4b0a2e706dad87b6072))

### Testing

- **frontend**: Cover tree view render pass-through and label fallback
  ([`ab8cc33`](https://github.com/lperezmo/st-mui/commit/ab8cc336d4e83205004f4b2353a835353dd526fc))


## v0.5.9 (2026-09-12)

### Bug Fixes

- **deps**: Resolve dependency security alerts
  ([`57fbb6d`](https://github.com/lperezmo/st-mui/commit/57fbb6d405c9297eece3ef202a3cb333a8f5b210))


## v0.5.8 (2026-09-04)

### Bug Fixes

- **frontend**: Harden theme, renderer, tree, grid, pickers and controls
  ([`fb596b5`](https://github.com/lperezmo/st-mui/commit/fb596b593970db94f80ddaee237c16b1ef05cec9))


## v0.5.7 (2026-08-30)

### Bug Fixes

- **security**: Scope manual releases to trusted version tags
  ([`ed2f83f`](https://github.com/lperezmo/st-mui/commit/ed2f83f52e55194b9d9806366b267d7332f223b0))


## v0.5.6 (2026-08-30)

### Bug Fixes

- **ci**: Disable shared dependency caches throughout workflows
  ([`c7a7351`](https://github.com/lperezmo/st-mui/commit/c7a73516655d38bd30e36259c20235b45d0bb79c))

- **security**: Isolate publishing from caches and patch dependencies
  ([`b9dca44`](https://github.com/lperezmo/st-mui/commit/b9dca44d122cd0f91f33341d0b23690bd5ff94a7))


## v0.5.5 (2026-08-24)

### Bug Fixes

- **security**: Pin CI actions to immutable commits
  ([`b766949`](https://github.com/lperezmo/st-mui/commit/b766949351e12b0f7b4ac7eb841574f91deb7710))

### Testing

- **security**: Guard every workflow action ref
  ([`1dda23e`](https://github.com/lperezmo/st-mui/commit/1dda23e723c3983a8776200d635329f5013f5b80))


## v0.5.4 (2026-08-12)

### Bug Fixes

- **security**: Validate component state and pin release actions
  ([`62ce411`](https://github.com/lperezmo/st-mui/commit/62ce4112350eba49d552c251b22cc601be55c43a))


## v0.5.3 (2026-07-31)

### Bug Fixes

- Read theme variables from the component host element
  ([`c2b66fa`](https://github.com/lperezmo/st-mui/commit/c2b66fa898ba17bff4eeb7a39600bd500dee12a6))


## v0.5.2 (2026-07-31)

### Bug Fixes

- Align picker minute options with minutes_step
  ([`e88df74`](https://github.com/lperezmo/st-mui/commit/e88df745439b37b6fade82f17318d997dae2d08d))


## v0.5.1 (2026-07-30)

### Bug Fixes

- Make release lock synchronization fail fast
  ([`f3d7b44`](https://github.com/lperezmo/st-mui/commit/f3d7b44c493b49e399a8e62f64d75a05e4827cbe))


## v0.5.0 (2026-07-30)

### Features

- Expand MIT picker components and harden releases
  ([`0c93705`](https://github.com/lperezmo/st-mui/commit/0c93705175c5d1329291b79cc44ba86e97c3045b))


## v0.4.0 (2026-07-30)

### Bug Fixes

- Expand showcase and restore data grid rendering
  ([`dacaeeb`](https://github.com/lperezmo/st-mui/commit/dacaeeb6ef91a8437bab3750aa19635ffa9592f6))

### Features

- Add interactive MUI components and data grid
  ([`1152b9b`](https://github.com/lperezmo/st-mui/commit/1152b9bc95c72d1b0c227a056f1a221b8d426287))


## v0.3.7 (2026-07-30)

### Bug Fixes

- Correct component behavior
  ([`a8824fc`](https://github.com/lperezmo/st-mui/commit/a8824fc5c0f6296001f3e604c8f756daa9378d17))


## v0.3.6 (2026-07-12)


## v0.3.5 (2026-07-12)

### Bug Fixes

- Ship minified production bundles without sourcemaps
  ([`025b1f1`](https://github.com/lperezmo/st-mui/commit/025b1f1f3cd7d5c3dd89c2256d240676e5f59c7c))


## v0.3.4 (2026-07-12)

### Bug Fixes

- Defer component registration until first use
  ([`d1297c4`](https://github.com/lperezmo/st-mui/commit/d1297c4347daacd6c579a4ed46f9dc8ec841a4f3))

- Remove broken data_grid stub
  ([`6044610`](https://github.com/lperezmo/st-mui/commit/60446102eba1737fe10e7142768d977a966e3a7f))

- Remove orphaned data_grid frontend source
  ([`b15d80b`](https://github.com/lperezmo/st-mui/commit/b15d80bf2d146fdbe4e8d9c62e89dc660184495a))

- Support Streamlit 1.51 and 1.52 via isolate_styles compat shim
  ([`987603e`](https://github.com/lperezmo/st-mui/commit/987603eaed09885cc0939e245c16859f64b6ae23))

### Chores

- Replace broken static.streamlit.io badge with shields.io
  ([`8c5d4a2`](https://github.com/lperezmo/st-mui/commit/8c5d4a27f0421e3206edc1cbe6f1b3abe2bea2c8))

- Resolve all 30 open Dependabot alerts (vite 8 + lockfile bumps)
  ([`c4f1f3c`](https://github.com/lperezmo/st-mui/commit/c4f1f3c7b29c5edf6c1b680ad6a57b92749874ae))


## v0.3.3 (2026-03-15)

### Bug Fixes

- Include new component build assets in package data
  ([`121faf7`](https://github.com/lperezmo/st-mui/commit/121faf767f4e49159f6d40e1bb7893c39effdd7a))

### Chores

- Update example app requirements
  ([`3d4da6d`](https://github.com/lperezmo/st-mui/commit/3d4da6d5e12dd551f467f7665ccb036cd5b6b4b9))

### Documentation

- Add MUI X Pro license warning to README and showcase app
  ([`bb9f384`](https://github.com/lperezmo/st-mui/commit/bb9f38415bd2703792ae37958df69e603363c351))


## v0.3.2 (2026-03-15)

### Bug Fixes

- **ci**: Use gh release upload instead of create to avoid duplicate release error
  ([`1e4e69a`](https://github.com/lperezmo/st-mui/commit/1e4e69aafb5693e12d5af261e8ae87f727e87dc9))


## v0.3.1 (2026-03-15)


## v0.3.0 (2026-03-15)

### Bug Fixes

- **ci**: Upgrade actions to Node 24 and fix detached HEAD in release workflow
  ([`76b3183`](https://github.com/lperezmo/st-mui/commit/76b3183653b8d1f88be31a43570e5d53f8eeb6e9))

### Features

- Add DateRangePicker, DateTimeRangePicker, TreeView and automated releases
  ([`c6b8288`](https://github.com/lperezmo/st-mui/commit/c6b8288f606c8d593d2026692c10a4bcddb880ec))


## v0.2.5 (2026-03-14)


## v0.2.4 (2026-03-14)

### Bug Fixes

- Bump version to 0.2.4, fix author metadata, disable PyPI attestations
  ([`01b4f28`](https://github.com/lperezmo/st-mui/commit/01b4f28a6ca547499a3ae638f47c15974207d971))


## v0.2.2 (2026-03-14)

### Bug Fixes

- Use explicit PEP 621 table format for license field
  ([`214cdd5`](https://github.com/lperezmo/st-mui/commit/214cdd570821a9be318cae5c1045854ff183d129))


## v0.2.1 (2026-03-14)


## v0.2.0 (2026-03-14)


## v0.1.0 (2026-03-14)
