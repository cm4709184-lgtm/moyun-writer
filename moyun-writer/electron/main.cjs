const { app, BrowserWindow, dialog } = require('electron');
const path = require('path');
const http = require('http');
const fs = require('fs');

var PORT = 9527;

function getMimeType(ext) {
  var mimes = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.woff2': 'font/woff2',
    '.png': 'image/png',
  };
  return mimes[ext] || 'application/octet-stream';
}

function serveFile(filePath, res) {
  try {
    var data = fs.readFileSync(filePath);
    res.writeHead(200, { 'Content-Type': getMimeType(path.extname(filePath)), 'Access-Control-Allow-Origin': '*' });
    res.end(data);
    return true;
  } catch (e) {
    return false;
  }
}

var staticDir = path.join(__dirname, 'dist');

function startServer(callback) {
  var server = http.createServer(function (req, res) {
    // API: 打开文件夹选择器
    if (req.method === 'POST' && req.url === '/api/pick-folder') {
      dialog.showOpenDialog(mainWindow, {
        title: '选择默认导出目录',
        properties: ['openDirectory', 'createDirectory'],
      }).then(function (result) {
        if (result.canceled || !result.filePaths || !result.filePaths[0]) {
          sendJson(res, 200, { canceled: true });
          return;
        }
        sendJson(res, 200, { path: result.filePaths[0] });
      }).catch(function (err) {
        sendJson(res, 500, { error: err.message });
      });
      return;
    }

    // API: 导出章节正文
    if (req.method === 'POST' && req.url === '/api/export-chapters') {
      var body = '';
      req.on('data', function (chunk) { body += chunk; });
      req.on('end', function () {
        try {
          var data = JSON.parse(body);
          var projectName = data.projectName || '未命名项目';
          var chapters = data.chapters || [];
          var defaultDir = data.defaultDir || '';
          if (chapters.length === 0) { sendJson(res, 400, { error: '没有章节可导出' }); return; }

          // 打开目录选择对话框
          dialog.showOpenDialog(mainWindow, {
            title: '选择导出目录',
            defaultPath: defaultDir || undefined,
            properties: ['openDirectory', 'createDirectory'],
          }).then(function (result) {
            if (result.canceled || !result.filePaths || !result.filePaths[0]) {
              sendJson(res, 200, { canceled: true });
              return;
            }
            var baseDir = result.filePaths[0];
            var projectDir = path.join(baseDir, sanitize(projectName));
            fs.mkdirSync(projectDir, { recursive: true });

            var written = 0;
            for (var i = 0; i < chapters.length; i++) {
              var ch = chapters[i];
              if (!ch.content || ch.content.trim().length === 0) continue;
              var fileName = '第' + (i + 1) + '章 ' + sanitize(ch.title || '') + '.txt';
              var filePath = path.join(projectDir, fileName);
              var header = '『' + projectName + '』 第' + (i + 1) + '章 ' + ch.title + '\r\n';
              header += '————————————————————————\r\n\r\n';
              fs.writeFileSync(filePath, header + ch.content, 'utf-8');
              written++;
            }

            sendJson(res, 200, { success: true, dir: projectDir, written: written, total: chapters.length });
          }).catch(function (err) {
            sendJson(res, 500, { error: err.message });
          });
        } catch (e) {
          sendJson(res, 400, { error: '无效的请求数据: ' + e.message });
        }
      });
      return;
    }

    var urlPath = req.url.split('?')[0].replace(/\.\.(\/|\\)/g, '');
    if (urlPath === '/' || urlPath === '') urlPath = '/index.html';
    var filePath = path.join(staticDir, urlPath);
    if (serveFile(filePath, res)) return;
    serveFile(path.join(staticDir, 'index.html'), res);
  });

  server.listen(PORT, '127.0.0.1', function () {
    callback(null, server);
  });

  server.on('error', function (err) {
    if (err.code === 'EADDRINUSE') {
      PORT++;
      server.listen(PORT, '127.0.0.1');
    } else {
      callback(err, null);
    }
  });

  return server;
}

var mainWindow = null;
var httpServer = null;

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

function sanitize(name) {
  return name.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim();
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 680,
    title: '墨韵写作助手',
    backgroundColor: '#1A1209',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
    show: false,
  });

  mainWindow.setMenuBarVisibility(false);
  mainWindow.loadURL('http://127.0.0.1:' + PORT);

  mainWindow.once('ready-to-show', function () {
    mainWindow.show();
  });

  mainWindow.on('closed', function () {
    mainWindow = null;
  });
}

app.whenReady().then(function () {
  startServer(function (err, server) {
    if (err) {
      console.error('Server start failed:', err);
      app.quit();
      return;
    }
    httpServer = server;
    createWindow();
  });
});

app.on('window-all-closed', function () {
  if (httpServer) httpServer.close();
  app.quit();
});

app.on('activate', function () {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
