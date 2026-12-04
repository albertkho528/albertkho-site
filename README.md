# albertkho-site

Albert Kho’s portfolio of finance research, learning tools, and client websites. Astro generates static pages in English at `/`, Indonesian at `/id/`, and Chinese at `/zh/`.

## Local development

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

## Repository maintenance

[Contributing](CONTRIBUTING.md) · [Security policy](SECURITY.md) · [Changelog](CHANGELOG.md) · [Rights and licensing](LICENSE)
