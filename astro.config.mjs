// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import fs from 'node:fs/promises';
import { localPortfolioAdminPlugin } from './dev/local-portfolio-admin.mjs';

/** @type {import('astro').AstroIntegration} */
const devOnlyAdmin = {
  name: 'dev-only-admin',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      await fs.rm(new URL('./admin-local/', dir), { recursive: true, force: true });
      await fs.rm(new URL('./admin-local.html', dir), { force: true });
      const assets = new URL('./_astro/', dir);
      try {
        for (const file of await fs.readdir(assets)) {
          if (/^admin-local\..*\.css$/.test(file)) {
            await fs.rm(new URL(file, assets), { force: true });
          }
        }
      } catch (error) {
        if (/** @type {NodeJS.ErrnoException} */ (error).code !== 'ENOENT') throw error;
      }
    },
  },
};

// https://astro.build/config
export default defineConfig({
  site: 'https://jonadavrivera.com',
  integrations: [devOnlyAdmin],
  vite: {
    plugins: [tailwindcss(), localPortfolioAdminPlugin()],
  },
});
