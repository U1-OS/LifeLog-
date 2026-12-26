import { readFileSync, renameSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { assetList } from './scripts/vite-asset-list.js';

const rootDir = fileURLToPath(new URL('.', import.meta.url));

const assets = {
  'worker.min.js': 'tesseract.js/dist/worker.min.js',
  'tesseract-core-lstm.wasm.js': 'tesseract.js-core/tesseract-core-lstm.wasm.js',
  'tesseract-core-lstm.wasm': 'tesseract.js-core/tesseract-core-lstm.wasm',
  'eng.traineddata.gz': '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz',
  'worker.LICENSE.txt': 'tesseract.js/dist/worker.min.js.LICENSE.txt',
  'core.LICENSE.txt': 'tesseract.js-core/LICENSE',
};

export default defineConfig({
  base: './',
  build: {
    outDir: 'dist-mobile',
    emptyOutDir: true,
    chunkSizeWarningLimit: 650,
    rolldownOptions: {
      input: resolve(rootDir, 'mobile.html'),
      output: {
        codeSplitting: {
          groups: [
            { name: 'three', test: /node_modules\/three/ },
            { name: 'pdf-lib', test: /node_modules\/pdf-lib/ },
            { name: 'lucide', test: /node_modules\/lucide-react/ },
          ],
        },
      },
    },
  },
  plugins: [
    assetList(),
    {
      name: 'lifelog-mobile-bundle',
      apply: 'build',
      generateBundle() {
        for (const [target, source] of Object.entries(assets)) {
          const bytes = readFileSync(new URL('./node_modules/' + source, import.meta.url));
          this.emitFile({ type: 'asset', fileName: 'ocr/' + target, source: bytes });
        }
      },
      closeBundle() {
        const srcHtml = resolve(rootDir, 'dist-mobile/mobile.html');
        const dstHtml = resolve(rootDir, 'dist-mobile/index.html');
        if (existsSync(srcHtml)) {
          renameSync(srcHtml, dstHtml);
        }
      },
    },
  ],
});
