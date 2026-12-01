// Builds UDEX web components into plain ES modules for the EDS site.
// Run once per UDEX version: npm install && npm run build
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import resolve from '@rollup/plugin-node-resolve';
import json from '@rollup/plugin-json';
import commonjs from '@rollup/plugin-commonjs';
import terser from '@rollup/plugin-terser';

const pkg = JSON.parse(readFileSync(new URL('./node_modules/@sapudex/web-components/package.json', import.meta.url)));
const VERSION = `v${pkg.version}`;
const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const OUT = process.env.UDEX_OUT || here('../../scripts/vendor/udex');

export default {
  input: {
    'udex-config': here('src/udex-config.js'),
    'udex-date-picker': here('src/udex-date-picker.js'),
    'udex-masthead': here('src/udex-masthead.js'),
    'udex-media-player': here('src/udex-media-player.js'),
  },
  output: {
    dir: `${OUT}/${VERSION}`,
    format: 'es',
    entryFileNames: '[name].js',
    chunkFileNames: 'chunks/[name]-[hash].js',
    banner: `/* @sapudex/web-components ${pkg.version} - built for EDS, do not edit */`,
  },
  maxParallelFileOps: 4,
  plugins: [resolve({ browser: true }), commonjs(), json(), terser({ maxWorkers: 2 })],
};