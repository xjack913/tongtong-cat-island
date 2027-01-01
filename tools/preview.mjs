// Build a static, disposable demo without the worker, production URLs, or analytics.
import { copyFile, cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { globSync, existsSync } from 'node:fs';
const sound = process.argv[4] === '--sound';
const flag = sound ? 'SOUND_TEST' : 'CHOIR_TEST';
const output = resolve(process.argv[2]);
const three = resolve(process.argv[3]);
if (output === process.cwd()) throw Error('Use a separate, empty static directory');
await mkdir(output, { recursive: true });
for (const file of globSync(['*.js', '*.css', '*.glb', '*.webp', '*.jpg', 'portraits/*.webp', 'choir/*', 'audio/**/*.mp3'])) {
  if (['ga.js', 'app.js', 'weather-controls.js', 'island-store.js', 'game-session.js', 'play-store.js', 'play-island.js'].includes(file) || file.startsWith('family')) continue;
  await mkdir(dirname(resolve(output, file)), { recursive: true });
  await copyFile(file, resolve(output, file));
}
for (const path of [
  'LICENSE',
  'build/three.module.js',
  ...[
    'controls/OrbitControls.js',
    'geometries/RoundedBoxGeometry.js',
    'renderers/CSS2DRenderer.js',
    'loaders/GLTFLoader.js',
    'libs/meshopt_decoder.module.js',
    'utils/BufferGeometryUtils.js',
  ].map((f) => 'examples/jsm/' + f),
])
  await cp(resolve(three, path), resolve(output, 'three', path));
const app = (await readFile('app.js', 'utf8'))
  .replace('const ' + flag + ' = false;', 'const ' + flag + ' = true;')
  .replace(/^import .*(?:weather-controls|island-store).*$/gm, '')
  .replace(/^.*islandSave\s*=.*$/m, '')
  .replace(/^.*if \(!PREVIEW && !islandSave\.current.*$/m, '')
  .replace(/^.*if \(!SANDBOX\) initWeatherControls.*$/m, '')
  .replace(/  if \(!PREVIEW\) return islandSave\.read\(\);[\s\S]*?(?=function matchRecord)/,
    '  return {};\n}\n\nfunction writeStore() { return true; }\n\n')
  .replace(/^const (STORE_KEY|LEGACY_STORE_KEY) = .*$/gm, "const $1 = 'island-preview';")
  .replace(/tong\.xjack\.tw/g, 'production')
  .replace(/^const CLOUD_API = .*$/m, "const CLOUD_API = '';")
  .replace(/^const REPORT_FORM = .*$/m, "const REPORT_FORM = '';")
  .replace(/https:\/\/docs.google.com[^'"]+/g, '');
if (!app.includes('const ' + flag + ' = true;') || /tong-api\.|tong-cat-island-v|localStorage|weather-controls/.test(app)) throw Error('isolation');
await writeFile(resolve(output, 'app.js'), app);
let page = (await readFile('index.html', 'utf8'))
  .replace('<script src="ga.js"></script>', '')
  .replace(/<a class="sticker mini-trip"[^>]*>[\s\S]*?<\/a>/g, '')
  .replace(/^.*(?:fonts\.googleapis|fonts\.gstatic|property="og:).*$/gm, '')
  .replaceAll('https://cdn.jsdelivr.net/npm/three@0.160.0/', './three/')
  .replace(
    '<head>',
    `<head>
<link rel="icon" href="portraits/cat.webp"><meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob:; connect-src 'self' blob: data:; worker-src 'self' blob:; form-action 'none'">
<style>#weather-open,#report-open,#cloud-get,.cloud-box,#mini-board,[data-island="rank"],#cloud-restore-open,#rank-reset {display:none!important}</style>`,
  );
if (sound) {
  page = page.replace('<title>桐桐貓貓島</title>', '<title>桐桐貓貓島 2.1｜聲音試玩島</title>')
    .replace('#mini-board,[data-island="rank"],', '')
    .replace('href="https://open-meteo.com/"', '')
    .replace('<head>', '<head><meta name="robots" content="noindex,nofollow">');
  if (existsSync(resolve(output, 'fonts.css'))) page = page.replace('</head>', '<link rel="stylesheet" href="fonts.css"></head>');
}
await writeFile(resolve(output, 'index.html'), page);
await writeFile(
  resolve(output, '_headers'),
  '/*\n  X-Robots-Tag: noindex, nofollow\n  Referrer-Policy: no-referrer\n  Cache-Control: no-cache\n',
);
await writeFile(resolve(output, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
