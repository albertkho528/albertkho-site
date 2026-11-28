import type { ImageMetadata } from 'astro';
import type { T3 } from '../lib/i18n';
import shotBtc from '../assets/builds/btc.png';
import shotInti from '../assets/builds/intikepri.png';
import shotWaterstop from '../assets/builds/waterstop.png';

import catalog from './projects.json';

interface Project {
  kind: T3;
  name: T3;
  body: T3;
  stack?: string[];
  image?: ImageMetadata;
  imageAlt?: T3;
  links: { href: string; label: T3; primary?: boolean }[];
}

const screenshots: Record<string, ImageMetadata> = { btc: shotBtc, intikepri: shotInti, waterstop: shotWaterstop };

const records: (Omit<Project, 'image'> & { image?: string })[] = catalog;
export const projects: Project[] = records.map(({ image, ...fields }) => ({
  ...fields,
  image: image ? screenshots[image] : undefined,
}));

export interface Preset { id: string; label: T3; hue: number; light: number; vivid: number; harmony: 'analogous' | 'complementary' | 'triadic' | 'split' }
export const presets: Preset[] = [
  { id: 'batam', label: { en: 'Batam sea', id: 'Laut Batam', zh: '巴淡海' }, hue: 222, light: 22, vivid: 70, harmony: 'analogous' },
  { id: 'dusk', label: { en: 'Beijing dusk', id: 'Senja Beijing', zh: '北京暮色' }, hue: 28, light: 80, vivid: 70, harmony: 'split' },
  { id: 'jade', label: { en: 'Jade', id: 'Giok', zh: '玉' }, hue: 165, light: 88, vivid: 55, harmony: 'analogous' },
  { id: 'cinnabar', label: { en: 'Cinnabar', id: 'Sinabar', zh: '朱砂' }, hue: 25, light: 10, vivid: 85, harmony: 'complementary' },
  { id: 'neon', label: { en: 'Neon', id: 'Neon', zh: '霓虹' }, hue: 305, light: 92, vivid: 100, harmony: 'triadic' },
  { id: 'paper', label: { en: 'Paper', id: 'Kertas', zh: '素纸' }, hue: 250, light: 0, vivid: 8, harmony: 'analogous' },
];

export const harmonies: { id: Preset['harmony']; label: T3 }[] = [
  { id: 'analogous', label: { en: 'Analogous', id: 'Analog', zh: '类似色' } },
  { id: 'complementary', label: { en: 'Complementary', id: 'Komplementer', zh: '互补色' } },
  { id: 'triadic', label: { en: 'Triadic', id: 'Triadik', zh: '三角配色' } },
  { id: 'split', label: { en: 'Split complement', id: 'Split komplementer', zh: '分裂互补' } },
];
