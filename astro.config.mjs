// @ts-check
import { defineConfig } from 'astro/config';

// Set SITE_URL in Vercel (e.g. https://albertkho.vercel.app or your own domain)
// so canonical and language links are absolute.
export default defineConfig({
  site: process.env.SITE_URL || undefined,
  trailingSlash: 'ignore',
  build: { inlineStylesheets: 'auto' },
});
