'use strict';
var fs = require('fs');
var path = require('path');
var cp = require('child_process');

var root = path.resolve(__dirname, '..');
var electronDist = path.join(root, 'node_modules', 'electron', 'dist');
var viteDist = path.join(root, 'dist');
var electronMain = path.join(root, 'electron', 'main.cjs');
var outDir = path.join(root, 'distributable');

// Ensure distributable directory exists
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
var tempApp = path.join(outDir, 'app');
var finalApp = path.join(outDir, 'moyun-writer');
var outApp = finalApp;

function log(msg) { console.log(msg); }
function fail(msg) { console.error('ERROR: ' + msg); process.exit(1); }

if (!fs.existsSync(path.join(electronDist, 'electron.exe'))) fail('electron.exe missing');
if (!fs.existsSync(path.join(viteDist, 'index.html'))) fail('dist/index.html missing');
if (!fs.existsSync(electronMain)) fail('electron/main.cjs missing');

// Clean
try { fs.rmSync(outDir, { recursive: true, force: true }); } catch (e) {}
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(outApp, { recursive: true });

log('Copying Electron runtime...');
var elecFiles = fs.readdirSync(electronDist);
var skipNames = ['LICENSE', 'LICENSES.chromium.html', 'electron.exe'];
for (var i = 0; i < elecFiles.length; i++) {
  var name = elecFiles[i];
  if (skipNames.indexOf(name) >= 0) continue;
  var src = path.join(electronDist, name);
  var dst = path.join(outApp, name);
  if (fs.statSync(src).isDirectory()) {
    fs.cpSync(src, dst, { recursive: true });
  } else {
    fs.copyFileSync(src, dst);
  }
}
fs.copyFileSync(path.join(electronDist, 'electron.exe'), path.join(outApp, 'moyun-writer.exe'));
log('  binary files copied');

log('Setting up app resources...');
var resApp = path.join(outApp, 'resources', 'app');
try { fs.rmSync(resApp, { recursive: true, force: true }); } catch (e) {}
fs.mkdirSync(resApp, { recursive: true });

log('Copying web app...');
fs.cpSync(viteDist, path.join(resApp, 'dist'), { recursive: true });
var distOk = fs.readdirSync(path.join(resApp, 'dist'));
log('  dist contents: ' + distOk.join(','));
if (distOk.indexOf('assets') < 0) process.exit(1);

log('Copying main.cjs...');
fs.copyFileSync(electronMain, path.join(resApp, 'main.cjs'));
fs.writeFileSync(path.join(resApp, 'package.json'), '{"name":"moyun-writer","main":"main.cjs"}', 'utf-8');

log('Renaming exe...');
try { fs.renameSync(path.join(outApp, 'moyun-writer.exe'), path.join(outApp, '墨韵写作助手.exe')); } catch(e) {}
try { fs.renameSync(outApp, path.join(outDir, '墨韵写作助手')); outApp = path.join(outDir, '墨韵写作助手'); } catch(e) {}

log('Creating ZIP...');
var tag = new Date().toISOString().slice(0, 10).replace(/-/g, '');
var zipName = '墨韵写作助手_v1.0.0_' + tag + '.zip';
var zipPath = path.join(outDir, zipName);
var psCmd = 'Add-Type -As System.IO.Compression.FileSystem;[IO.Compression.ZipFile]::CreateFromDirectory(\'' + path.resolve(outApp) + '\',\'' + path.resolve(zipPath) + '\',[IO.Compression.CompressionLevel]::Optimal,$false);$s=[math]::Round((gi \'' + path.resolve(zipPath) + '\').Length/1MB,1);Write-Host \"ZIP:$s MB\"';
log('  Zipping (may take a moment)...');
cp.execSync('powershell -NoProfile -Command "' + psCmd + '"', { stdio: 'inherit' });

log('Generating PDF manual...');
try {
  cp.execSync('node "' + path.join(__dirname, 'generate-manual-pdf.cjs') + '"', { stdio: 'inherit' });
  log('  PDF generated');
} catch (e) {
  log('  PDF generation skipped (puppeteer may be unavailable)');
}

log('');
log('========== DONE ==========');
log('  distributable\\墨韵写作助手\\');
log('  distributable\\' + zipName);
if (fs.existsSync(path.join(outDir, '墨韵写作助手_使用说明.pdf'))) {
  log('  distributable\\墨韵写作助手_使用说明.pdf');
}
