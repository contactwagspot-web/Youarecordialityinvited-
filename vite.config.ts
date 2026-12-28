import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

const DEFAULT_SITE_URL =
  'https://ais-pre-dbxyq3ys5ikgsuly22rzse-1039092541382.asia-southeast1.run.app';

function normalizeOrigin(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed || trimmed === 'MY_APP_URL') return null;
  // Never emit internal authenticated dev preview hosts into public share cards
  if (trimmed.includes('ais-dev-') || trimmed.includes('localhost') || trimmed.includes('127.0.0.1')) {
    return null;
  }
  return trimmed.startsWith('http://') || trimmed.startsWith('https://')
    ? trimmed.replace(/^http:\/\//, 'https://')
    : `https://${trimmed}`;
}

function resolveSiteOrigin(): string {
  return (
    normalizeOrigin(process.env.VITE_SITE_URL) ||
    normalizeOrigin(process.env.SITE_URL) ||
    normalizeOrigin(process.env.VERCEL_PROJECT_PRODUCTION_URL) ||
    normalizeOrigin(process.env.VERCEL_URL) ||
    normalizeOrigin(process.env.APP_URL) ||
    DEFAULT_SITE_URL
  );
}

export default defineConfig(() => {
  const siteOrigin = resolveSiteOrigin();

  return {
    plugins: [
      react(),
      tailwindcss(),
      // Stamps the deployed HTTPS canonical origin directly into index.html so
      // WhatsApp, Facebook, Instagram, Telegram, and X crawlers read exact
      // absolute URLs from the initial HTML response without running JavaScript.
      {
        name: 'resolve-social-meta-origin',
        transformIndexHtml(html: string): string {
          if (siteOrigin === DEFAULT_SITE_URL) {
            return html;
          }
          return html.replaceAll(DEFAULT_SITE_URL, siteOrigin);
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
