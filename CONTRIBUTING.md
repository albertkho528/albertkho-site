# Contributing to Albert Kho’s portfolio

Describe the change and its expected behavior in a pull request. For larger changes, discuss the approach in an issue first.

## Verify your change

Run `npm ci && npm run build` for the public site. For the Worker, run `npm --prefix admin ci && npm --prefix admin test`.

Preview `/`, `/id/`, and `/zh/`. When editing the admin, follow `admin/SETUP.md` and test authorization with fixtures. Describe translation and accessibility changes in the PR.

Include the commands run and any checks that still need a reviewer. Use redacted fixtures in examples and screenshots.
