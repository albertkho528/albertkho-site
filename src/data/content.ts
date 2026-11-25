import type { ImageMetadata } from 'astro';
import type { T3 } from '../lib/i18n';
import shotBtc from '../assets/builds/btc.png';
import shotInti from '../assets/builds/intikepri.png';
import shotWaterstop from '../assets/builds/waterstop.png';

interface Project {
  kind: T3;
  name: T3;
  body: T3;
  stack?: string[];
  image?: ImageMetadata;
  imageAlt?: T3;
  links: { href: string; label: T3; primary?: boolean }[];
}

export const projects: Project[] = [
  {
    "kind": {
      "en": "Finance simulation",
      "id": "Simulasi keuangan",
      "zh": "金融模拟"
    },
    "name": {
      "en": "Market Lab · Harbor Quarter",
      "id": "Market Lab · Harbor Quarter",
      "zh": "Market Lab · 港湾街区"
    },
    "body": {
      "en": "A playable money market. At the shipyard, you can buy commercial paper and see what happens when the borrower needs to refinance. The prototype includes eight instruments.",
      "id": "Simulasi pasar uang dengan delapan instrumen. Di galangan kapal, pemain bisa membeli surat berharga komersial dan melihat apa yang terjadi ketika penerbit harus membiayai kembali utangnya.",
      "zh": "这款货币市场游戏原型包含八种工具。在造船厂购买商业票据，观察借款人需要再融资时会发生什么。"
    },
    "links": [
      {
        "href": "https://marketlabcity.albertkho.com/",
        "label": {
          "en": "Play Market Lab",
          "id": "Mainkan Market Lab",
          "zh": "进入 Market Lab"
        },
        "primary": true
      }
    ]
  },
  {
    "kind": {
      "en": "Quantitative research",
      "id": "Riset kuantitatif",
      "zh": "量化研究"
    },
    "name": {
      "en": "Is a Daily Return a Coin Flip?",
      "id": "Apakah return harian seperti lemparan koin?",
      "zh": "日收益率像抛硬币吗？"
    },
    "body": {
      "en": "A research project testing five assumptions about daily returns, from the odds of an up day in Bitcoin to the effect of price limits on Chinese A-shares.",
      "id": "Proyek riset yang menguji lima asumsi tentang return harian, mulai dari peluang harga Bitcoin naik hingga dampak batas harga pada saham A Tiongkok.",
      "zh": "研究日收益率的五个分布假设，涵盖比特币上涨概率和中国 A 股涨跌停限制的影响。"
    },
    "links": [
      {
        "href": "https://github.com/albertkho528/return-distribution-tests",
        "label": "GitHub"
      }
    ]
  },
  { kind: {"en":"Quantitative research","id":"Riset kuantitatif","zh":"量化研究"}, image: shotBtc, imageAlt: { en: 'Screenshot of the Bitcoin study’s code explorer, with a log-scale price chart', id: 'Tangkapan layar code explorer studi Bitcoin, dengan grafik harga skala log', zh: '比特币研究代码浏览网站截图，含对数刻度价格图' },
      name: { en: 'Bitcoin risk–return predictability', id: 'Prediktabilitas risiko–return Bitcoin', zh: '比特币风险收益可预测性' },
      body: { en: 'We tested whether past Bitcoin prices could predict next-day returns and volatility. In the 2024–2025 test period, the momentum forecast fell short of the historical mean. An exponentially weighted model improved on the rolling volatility forecast.', id: 'Kami menguji apakah harga Bitcoin sebelumnya dapat memprediksi return dan volatilitas hari berikutnya. Pada periode uji 2024–2025, model momentum kalah dari rata-rata historis. Model berbobot eksponensial menghasilkan prakiraan volatilitas yang lebih akurat daripada rata-rata bergulir.', zh: '我们检验了历史价格对比特币次日收益与波动率的预测能力。在 2024 至 2025 年的测试期内，动量模型的表现略逊于历史均值，而指数加权模型的波动率预测优于滚动平均模型。' },
      stack: ['Python', 'pandas', 'Out-of-sample R²'],
      links: [
        { href: 'https://btc-risk-return-predictability.vercel.app', label: { en: 'Code explorer', id: 'Code explorer', zh: '代码浏览' }, primary: true },
        { href: 'https://github.com/albertkho528/btc-risk-return-predictability', label: 'GitHub' },
      ] },
  {
    "kind": {
      "en": "Language learning",
      "id": "Pembelajaran bahasa",
      "zh": "语言学习"
    },
    "name": {
      "en": "English Trainer",
      "id": "English Trainer",
      "zh": "English Trainer"
    },
    "body": {
      "en": "An installable vocabulary and pronunciation trainer with British IPA, listening exercises and spaced repetition.",
      "id": "Aplikasi kosakata dan pelafalan dengan transkripsi IPA Inggris, latihan menyimak, dan pengulangan berjeda.",
      "zh": "可安装的英语词汇与发音练习应用，提供英式音标、听辨练习和间隔复习。"
    },
    "links": [
      {
        "href": "https://github.com/albertkho528/english-trainer",
        "label": "GitHub"
      }
    ]
  },
  { kind: { en: 'Website', id: 'Website', zh: '网站' }, name: 'intikepri.com', image: shotInti, imageAlt: { en: 'Screenshot of the intikepri.com home page', id: 'Tangkapan layar beranda intikepri.com', zh: 'intikepri.com 首页截图' },
      body: { en: 'Official site of INTI Kepri. I designed and built the whole front end, UI/UX and SEO; Vincent Yongky Pratama built the infrastructure and CMS.', id: 'Website resmi INTI Kepri. Saya merancang dan membangun seluruh front end, UI/UX, dan SEO; Vincent Yongky Pratama membangun infrastruktur dan CMS.', zh: 'INTI 廖内群岛分会官网。我负责全部前端、UI/UX 与 SEO 的设计和开发；基础设施和 CMS 由 Vincent Yongky Pratama 完成。' },
      stack: ['Next.js', 'TypeScript', 'Tailwind', 'Playwright'],
      links: [{ href: 'https://intikepri.com', label: { en: 'Visit site', id: 'Kunjungi', zh: '访问网站' }, primary: true }] },
  { kind: { en: 'Website', id: 'Website', zh: '网站' }, name: 'waterstop.id', image: shotWaterstop, imageAlt: { en: 'Screenshot of the waterstop.id home page with its 3D roof cross-section', id: 'Tangkapan layar beranda waterstop.id dengan penampang dak 3D', zh: 'waterstop.id 首页截图，含 3D 屋面剖面' },
      body: { en: 'A trilingual site for a Batam waterproofing supplier, with interactive three.js scenes and a WhatsApp enquiry on every product. Designed and built on my own.', id: 'Website tiga bahasa untuk pemasok waterproofing di Batam, dengan adegan three.js interaktif dan tombol WhatsApp di setiap produk. Dirancang dan dibangun sendiri.', zh: '为巴淡岛防水材料供应商打造的三语网站，含交互式 three.js 场景，每件产品都可一键 WhatsApp 咨询。独立设计与开发。' },
      stack: ['Astro', 'three.js', 'i18n'],
      links: [{ href: 'https://github.com/albertkho528/waterstop-static', label: 'GitHub' }, { href: 'https://waterstop.id', label: { en: 'Visit site', id: 'Kunjungi', zh: '访问网站' }, primary: true }] }
];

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
