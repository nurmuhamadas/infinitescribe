import react from '@astrojs/react'
import starlight from '@astrojs/starlight'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'astro/config'

import {
  DOCS_SITE_TITLE,
  SITE_URL,
  STARLIGHT_SIDEBAR,
} from './src/lib/site-config.ts'
import { GITHUB_URL } from './src/lib/site-links.ts'

export default defineConfig({
  site: SITE_URL,
  build: {
    inlineStylesheets: 'always',
  },
  integrations: [
    starlight({
      title: { ...DOCS_SITE_TITLE },
      defaultLocale: 'root',
      locales: {
        root: {
          label: 'English',
          lang: 'en',
        },
        id: {
          label: 'Bahasa Indonesia',
          lang: 'id',
        },
      },
      favicon: '/favicon.svg',
      social: [
        {
          icon: 'github',
          label: 'GitHub',
          href: GITHUB_URL,
        },
      ],
      customCss: ['./src/styles/docs.css'],
      components: {
        Footer: './src/components/starlight/Footer.astro',
        Head: './src/components/starlight/Head.astro',
        SiteTitle: './src/components/starlight/SiteTitle.astro',
        ThemeProvider: './src/components/starlight/ThemeProvider.astro',
        ThemeSelect: './src/components/starlight/ThemeSelect.astro',
      },
      sidebar: STARLIGHT_SIDEBAR,
      pagefind: true,
    }),
    react(),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
})
