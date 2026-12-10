# albertkho-site

Albert Kho’s portfolio of finance research, learning tools, and client websites. Astro generates static pages in English at `/`, Indonesian at `/id/`, and Chinese at `/zh/`.

## Local development

Use Node.js 24 LTS. Install from the committed lockfile; do not regenerate it on every check.

```sh
npm ci
npm run dev
```

Run `npm run build` to generate the site in `dist/`. Use `npm run preview` to inspect the production build locally.

## Editing the portfolio

- Use the private project editor to write an English entry, generate Indonesian and Chinese drafts, review, reorder, and publish. Follow the [admin setup guide](admin/SETUP.md) to connect Cloudflare Access and GitHub.
- For repository edits, the catalog is `src/data/projects.json`. The list order applies to all three languages.
- Store project screenshots in `src/assets/builds/`. Astro generates responsive WebP images during the build.
- Edit navigation and interface translations in `src/data/ui.ts`, and profile links and the displayed update date in `src/data/site.ts`.
- The theme presets are in `src/data/content.ts`. The color calculations are in `src/lib/theme-core.js`.

## Deployment

Use `npm run build` as the build command and `dist` as the output directory. Set `SITE_URL` to the production origin to generate canonical URLs and alternate-language links.

## Maintenance runbook

- Check the public build and private editor separately. From a clean checkout, run `npm ci && npm run build` and `npm --prefix admin ci && npm --prefix admin test`. Update one dependency group in a branch and repeat both checks.
- In the public preview, open `/`, `/id/`, and `/zh/`; inspect the project cards, language links, and canonical URLs. After shipping, match the successful Cloudflare deployment to the commit before repeating the public checks. The signed-out editor should still prompt for Access.
- For a public regression, select the last verified public deployment in Cloudflare or revert the offending Git commit and rebuild. Do not roll back the private editor or change Access settings to repair the public site. If only `www` fails while the apex works, check DNS and the canonical redirect separately.

## Repository maintenance

[Contributing](CONTRIBUTING.md) · [Security policy](SECURITY.md) · [Changelog](CHANGELOG.md) · [Rights and licensing](LICENSE)
