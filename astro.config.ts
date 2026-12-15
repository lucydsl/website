import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import lucy from '@lucy/astro';
import { dropDataLanguage, tocAndAnchors } from './src/markdown/toc-and-anchors.ts';
import { playgroundLinks } from './src/markdown/playground-links.ts';
import './src/prism.ts';

export default defineConfig({
  site: 'https://lucy.spooky.click',
  trailingSlash: 'always',
  // Keep the whitespace between tags as written, like the Eleventy site.
  compressHTML: false,
  // Machines with views as components (the demos), hydrated in the browser.
  integrations: [lucy({ hydrate: true })],
  markdown: {
    syntaxHighlight: 'prism',
    processor: satteri({
      hastPlugins: [dropDataLanguage, tocAndAnchors, playgroundLinks],
      features: { gfm: false, smartPunctuation: false },
    }),
  },
});
