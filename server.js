const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PORT = 8080;
const HOST = '0.0.0.0';
const ROOT = __dirname;

const mime = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
};

function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return mime[ext] || 'application/octet-stream';
}

function parseRange(rangeHeader, fileSize) {
  // Range: bytes=start-end
  const match = rangeHeader.match(/bytes=(\d*)-(\d*)/);
  if (!match) return null;

  let start = parseInt(match[1], 10);
  let end = match[2] ? parseInt(match[2], 10) : fileSize - 1;

  if (isNaN(start)) {
    // bytes=-500 表示最后500字节
    start = fileSize - end;
    end = fileSize - 1;
  }

  if (isNaN(end) || end >= fileSize) {
    end = fileSize - 1;
  }

  if (start > end || start < 0 || end < 0 || start >= fileSize) {
    return null;
  }

  return { start, end };
}

const server = http.createServer((req, res) => {
  let filePath = path.join(ROOT, req.url === '/' ? 'index.html' : decodeURIComponent(req.url));
  const contentType = getMimeType(filePath);

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    const fileSize = stats.size;
    const rangeHeader = req.headers.range;

    // 对视频/音频文件支持 Range 请求
    const supportRange = contentType.startsWith('video/') || contentType.startsWith('audio/');

    if (rangeHeader && supportRange) {
      const range = parseRange(rangeHeader, fileSize);
      if (!range) {
        res.writeHead(416, {
          'Content-Type': 'text/plain; charset=utf-8',
          'Content-Range': `bytes */${fileSize}`,
        });
        res.end('Requested Range Not Satisfiable');
        return;
      }

      const { start, end } = range;
      const chunkSize = end - start + 1;

      res.writeHead(206, {
        'Content-Type': contentType,
        'Content-Length': chunkSize,
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
      });

      const stream = fs.createReadStream(filePath, { start, end });
      stream.pipe(res);
      stream.on('error', (err) => {
        console.error('Stream error:', err);
        res.end();
      });
      return;
    }

    // 普通请求（整文件返回）
    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': fileSize,
      ...(supportRange ? { 'Accept-Ranges': 'bytes' } : {}),
    });

    const stream = fs.createReadStream(filePath);
    stream.pipe(res);
    stream.on('error', (err) => {
      console.error('Stream error:', err);
      res.end();
    });
  });
});

function getLocalIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const net of interfaces[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address;
      }
    }
  }
  return '127.0.0.1';
}

server.listen(PORT, HOST, () => {
  const localIP = getLocalIP();
  console.log('='.repeat(50));
  console.log('服务器已启动！其他设备可以通过以下地址访问：');
  console.log(`  本机:   http://localhost:${PORT}/`);
  console.log(`  局域网: http://${localIP}:${PORT}/`);
  console.log('='.repeat(50));
});
