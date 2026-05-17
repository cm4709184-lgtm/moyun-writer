const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const src = path.join(root, 'electron', 'main.cjs');
const dist = path.join(root, 'dist');
const dstApp = path.join(root, 'release', 'win-unpacked', 'resources', 'app');
const asar = path.join(root, 'release', 'win-unpacked', 'resources', 'app.asar');

if (fs.existsSync(asar)) fs.rmSync(asar, { force: true });
if (fs.existsSync(dstApp)) fs.rmSync(dstApp, { recursive: true, force: true });

fs.mkdirSync(dstApp, { recursive: true });
fs.cpSync(src, path.join(dstApp, 'main.cjs'));
fs.cpSync(dist, path.join(dstApp, 'dist'), { recursive: true });
fs.writeFileSync(path.join(dstApp, 'package.json'), JSON.stringify({ name: 'moyun-writer', main: 'main.cjs' }));

console.log('Electron 应用部署完成: ' + dstApp);
console.log('运行: .\\release\\win-unpacked\\墨韵写作助手.exe');
