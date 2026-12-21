import react from '@astrojs/react'
import starlight from '@astrojs/starlight'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'astro/config'

export default defineConfig({
  site: 'https://myscribe.dev',
  integrations: [
    starlight({
      title: 'MyScribe Docs',
      logo: {
        src: './src/assets/cobalt-waveform.svg',
        alt: 'MyScribe Cobalt Ink waveform mark',
      },
      favicon: '/favicon.svg',
      social: [
        {
          icon: 'github',
          label: 'GitHub',
          href: 'https://github.com/nurmuhamadas/myscribe',
        },
      ],
      customCss: ['./src/styles/docs.css'],
      components: {
        SiteTitle: './src/components/starlight/SiteTitle.astro',
      },
      sidebar: [
        {
          label: 'Getting Started',
          items: [{ label: 'Introduction', slug: 'docs' }],
        },
      ],
      pagefind: true,
    }),
    react(),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
})
