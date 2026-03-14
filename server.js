const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const server = http.createServer((req, res) => {
    let filePath = '.' + req.url;
    if (filePath === './') {
        filePath = './index.html';
    }

    const extname = String(path.extname(filePath)).toLowerCase();
    const mimeTypes = {
        '.html': 'text/html',
        '.js': 'text/javascript',
        '.css': 'text/css',
        '.json': 'application/json',
        '.png': 'image/png',
        '.jpg': 'image/jpg',
        '.gif': 'image/gif',
        '.svg': 'image/svg+xml',
        '.wav': 'audio/wav',
        '.mp4': 'video/mp4',
        '.woff': 'application/font-woff',
        '.ttf': 'application/font-ttf',
        '.eot': 'application/vnd.ms-fontobject',
        '.otf': 'application/font-otf',
        '.wasm': 'application/wasm'
    };

    const contentType = mimeTypes[extname] || 'application/octet-stream';

    // 检查文件是否存在
    fs.exists(filePath, (exists) => {
        if (!exists) {
            fs.readFile('./404.html', (error, content) => {
                res.writeHead(404, {
                    'Content-Type': 'text/html',
                    'Cache-Control': 'max-age=86400',
                    'Expires': new Date(Date.now() + 86400000).toUTCString()
                });
                res.end(content, 'utf-8');
            });
            return;
        }

        // 检查文件是否是目录
        if (fs.statSync(filePath).isDirectory()) {
            filePath += '/index.html';
        }

        // 读取文件
        fs.readFile(filePath, (error, content) => {
            if (error) {
                res.writeHead(500);
                res.end('Sorry, check with the site admin for error: ' + error.code + ' ..\n');
                res.end(); 
            } else {
                // 获取文件状态，用于Last-Modified和ETag
                const stat = fs.statSync(filePath);
                const lastModified = stat.mtime.toUTCString();
                const etag = '"' + stat.size + '-' + Date.parse(lastModified) + '"';

                // 检查缓存
                const ifModifiedSince = req.headers['if-modified-since'];
                const ifNoneMatch = req.headers['if-none-match'];

                // 设置缓存头
                const headers = {
                    'Content-Type': contentType,
                    'Last-Modified': lastModified,
                    'ETag': etag,
                    'Cache-Control': 'max-age=86400',
                    'Expires': new Date(Date.now() + 86400000).toUTCString()
                };

                // 检查是否需要发送文件
                if (ifModifiedSince === lastModified || ifNoneMatch === etag) {
                    res.writeHead(304, headers);
                    res.end();
                    return;
                }

                // 检查是否支持压缩
                const acceptEncoding = req.headers['accept-encoding'] || '';
                const supportsGzip = acceptEncoding.includes('gzip');
                const supportsDeflate = acceptEncoding.includes('deflate');

                if (supportsGzip || supportsDeflate) {
                    if (supportsGzip) {
                        zlib.gzip(content, (err, compressedContent) => {
                            if (err) {
                                res.writeHead(200, headers);
                                res.end(content, 'utf-8');
                                return;
                            }
                            headers['Content-Encoding'] = 'gzip';
                            headers['Content-Length'] = compressedContent.length;
                            res.writeHead(200, headers);
                            res.end(compressedContent);
                        });
                    } else if (supportsDeflate) {
                        zlib.deflate(content, (err, compressedContent) => {
                            if (err) {
                                res.writeHead(200, headers);
                                res.end(content, 'utf-8');
                                return;
                            }
                            headers['Content-Encoding'] = 'deflate';
                            headers['Content-Length'] = compressedContent.length;
                            res.writeHead(200, headers);
                            res.end(compressedContent);
                        });
                    }
                } else {
                    // 不支持压缩，直接发送
                    headers['Content-Length'] = content.length;
                    res.writeHead(200, headers);
                    res.end(content, 'utf-8');
                }
            }
        });
    });
});

const PORT = process.env.PORT || 8000;
server.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}/`);
});