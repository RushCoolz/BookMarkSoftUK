import react from '@vitejs/plugin-react';
import {createHash} from 'crypto';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

/** Writes sw.js with the files the app needs to open without internet. The big world map is kept once it has been used. */
const offline = {
  name: 'offline',
  apply: 'build' as const,
  generateBundle(_: unknown, bundle: Record<string, {type: string; code?: string; source?: string | Uint8Array}>) {
    const files = Object.keys(bundle).filter((f) => /\.(js|css|woff2)$/.test(f) && !/countries/.test(f)).sort();
    const code = fs.readFileSync(path.resolve(__dirname, 'src/sw.js'), 'utf8');
    const extra = ['index.html', 'public/manifest.webmanifest', 'public/icon-192.png'].map((f) => fs.readFileSync(path.resolve(__dirname, f)));
    const id = extra.reduce((h, b) => h.update(b), createHash('sha256').update(code + files.join())).digest('hex').slice(0, 10);
    const list = ['./', './manifest.webmanifest', './icon-192.png', ...files.map((f) => `./${f}`)];
    (this as unknown as {emitFile: (f: object) => void}).emitFile({type: 'asset', fileName: 'sw.js', source: code.replace('__ID__', id).replace('__FILES__', JSON.stringify(list))});
  },
};

export default defineConfig(() => {
  return {
    plugins: [react(), offline],
    resolve: {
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
