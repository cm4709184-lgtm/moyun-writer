'use strict';
var fs = require('fs');
var path = require('path');
var cp = require('child_process');

var root = path.resolve(__dirname, '..');
var srcDir = path.join(root, 'release', 'win-unpacked');
var outDir = path.join(root, 'distributable', '墨韵写作助手');

var skipNames = [
  'LICENSE.electron.txt',
  'LICENSES.chromium.html',
  'locales',
  'builder-debug.yml',
  'builder-effective-config.yaml',
];

if (!fs.existsSync(path.join(srcDir, '墨韵写作助手.exe'))) {
  console.error('BUILD NOT FOUND. Run: npm run build:exe');
  process.exit(1);
}

if (fs.existsSync(outDir)) fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

var entries = fs.readdirSync(srcDir);
for (var i = 0; i < entries.length; i++) {
  var name = entries[i];
  if (skipNames.indexOf(name) >= 0) continue;
  var src = path.join(srcDir, name);
  var dst = path.join(outDir, name);
  var stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.cpSync(src, dst, { recursive: true });
  } else {
    fs.copyFileSync(src, dst);
  }
}

var tag = new Date().toISOString().slice(0, 10).replace(/-/g, '');
var zipName = '墨韵写作助手_v1.0.0_' + tag + '.zip';
var zipPath = path.join(root, 'distributable', zipName);
var readmePath = path.join(root, 'distributable', 'README.txt');

if (fs.existsSync(zipPath)) fs.unlinkSync(zipPath);

var psCmd =
  'Add-Type -AssemblyName System.IO.Compression.FileSystem;' +
  '$src = \'' + path.resolve(outDir) + '\';' +
  '$dest = \'' + path.resolve(zipPath) + '\';' +
  '[System.IO.Compression.ZipFile]::CreateFromDirectory($src, $dest, [System.IO.Compression.CompressionLevel]::Optimal, $false);' +
  'Write-Host (\'OK:\' + ([math]::Round((Get-Item $dest).Length/1MB,1)) + \'MB\')';

cp.execSync('powershell -NoProfile -Command "' + psCmd + '"', { stdio: 'inherit' });

var readme = '========================================\r\n' +
  '       墨韵写作助手 v1.0.0\r\n' +
  '========================================\r\n\r\n' +
  '【系统要求】\r\n' +
  '  - Windows 10/11 64位\r\n' +
  '  - 无需安装任何其他软件\r\n\r\n' +
  '【运行方式】\r\n' +
  '  解压 ' + zipName + ' 到任意文件夹\r\n' +
  '  进入 "墨韵写作助手" 文件夹\r\n' +
  '  双击 "墨韵写作助手.exe" 启动\r\n\r\n' +
  '【首次使用】\r\n' +
  '  应用默认连接到 LM Studio API\r\n' +
  '  (http://10.121.141.175:1234)\r\n' +
  '  如需更换 API 地址，点击右上角齿轮图标\r\n' +
  '  进入设置页面修改\r\n\r\n' +
  '【数据存储】\r\n' +
  '  所有项目数据存储在本地浏览器\r\n' +
  '  IndexedDB 数据库中\r\n' +
  '  数据位于 Electron 用户数据目录\r\n\r\n' +
  '【版本】v1.0.0\r\n' +
  '【构建日期】' + new Date().toISOString().slice(0, 10) + '\r\n';

fs.writeFileSync(readmePath, readme, 'utf-8');

console.log('');
console.log('========== 打包完成 ==========');
console.log('  distributable\\墨韵写作助手\\  (应用文件夹)');
console.log('  distributable\\' + zipName + '  (压缩包)');
console.log('  distributable\\README.txt  (运行说明)');
console.log('');
