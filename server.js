import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, existsSync, readFileSync, writeFileSync, renameSync, createReadStream, createWriteStream } from 'node:fs';
import { unlink } from 'node:fs/promises';
import { randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { pipeline } from 'node:stream/promises';
import { Transform } from 'node:stream';
const root = path.dirname(fileURLToPath(import.meta.url));
const data = path.resolve(process.env.DATA_DIR || path.join(root, 'data'));
mkdirSync(path.join(data, 'files'), { recursive: true, mode: 0o700 });
const dbFile = path.join(data, 'apps.json'), keyFile = path.join(data, 'admin-key.txt');
if (!process.env.ADMIN_TOKEN && !existsSync(keyFile)) writeFileSync(keyFile, randomBytes(24).toString('hex'), { mode: 0o600 });
const token = process.env.ADMIN_TOKEN || readFileSync(keyFile, 'utf8').trim();
let apps = existsSync(dbFile) ? JSON.parse(readFileSync(dbFile, 'utf8')) : [];
const save = () => { writeFileSync(dbFile + '.tmp', JSON.stringify(apps, null, 2), { mode: 0o600 }); renameSync(dbFile + '.tmp', dbFile); };
const maxSize = 200 * 1024 * 1024;
const categories = ['Game', 'Produktivitas', 'Fotografi', 'Hiburan', 'Personalisasi'];
function json(res, status, value) { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(value)); }
function authorized(req) {
 const supplied = Buffer.from((req.headers.authorization || '').replace(/^Bearer /, '')), expected = Buffer.from(token);
 return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}
function metadata(req) {
 let m;
 try { m = JSON.parse(decodeURIComponent(req.headers['x-app-metadata'] || '')); } catch { throw new Error('Informasi aplikasi tidak valid.'); }
 if (!m || typeof m !== 'object') throw new Error('Informasi aplikasi tidak valid.');
 for (const [key, limit] of Object.entries({ name: 70, version: 30, description: 4000, features: 500, filename: 180 })) {
  if (typeof m[key] !== 'string' || !m[key].trim() || m[key].length > limit) throw new Error('Lengkapi informasi aplikasi sesuai batas karakter.');
  m[key] = m[key].trim();
 }
 if (!categories.includes(m.category)) throw new Error('Kategori tidak valid.');
 if (!/\.(apk|xapk)$/i.test(m.filename)) throw new Error('Gunakan file APK atau XAPK.');
 return m;
}
const server = http.createServer(async (req, res) => {
 res.setHeader('X-Content-Type-Options', 'nosniff');
 res.setHeader('Referrer-Policy', 'same-origin');
 res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
 try {
  const url = new URL(req.url, 'http://localhost');
  if (req.method === 'GET' && url.pathname === '/api/apps') return json(res, 200, apps);
  if (req.method === 'POST' && url.pathname === '/api/apps') {
   if (!authorized(req)) return json(res, 401, { error: 'Kunci admin tidak sesuai.' });
   let m;
   try { m = metadata(req); } catch (e) { return json(res, 400, { error: e.message }); }
   if (Number(req.headers['content-length']) > maxSize) return json(res, 413, { error: 'Ukuran maksimum 200 MB.' });
   const id = randomUUID(), extension = path.extname(m.filename).toLowerCase(), target = path.join(data, 'files', id + extension);
   let size = 0, signature = Buffer.alloc(0);
   const limiter = new Transform({ transform(chunk, encoding, callback) {
    size += chunk.length;
    if (signature.length < 4) signature = Buffer.concat([signature, chunk.subarray(0, 4 - signature.length)]);
    if (size > maxSize) return callback(new Error('Ukuran maksimum 200 MB.'));
    callback(null, chunk);
   }});
   try {
    await pipeline(req, limiter, createWriteStream(target, { flags: 'wx', mode: 0o600 }));
    if (signature.toString('hex') !== '504b0304') throw new Error('File harus berupa arsip APK/XAPK yang valid.');
    const app = { id, name: m.name, version: m.version, description: m.description, features: m.features, category: m.category, extension, size, downloads: 0, createdAt: new Date().toISOString() };
    apps.unshift(app);
    try { save(); } catch (e) { apps = apps.filter(a => a.id !== id); throw e; }
    return json(res, 201, app);
   } catch (e) { await unlink(target).catch(() => {}); if (!res.destroyed) return json(res, 400, { error: e.message }); return; }
  }
  const download = /^\/download\/([a-f0-9-]{36})$/.exec(url.pathname);
  if (req.method === 'GET' && download) {
   const app = apps.find(a => a.id === download[1]);
   if (!app) return json(res, 404, { error: 'Aplikasi tidak ditemukan.' });
   const file = path.join(data, 'files', app.id + app.extension);
   if (!existsSync(file)) return json(res, 404, { error: 'File tidak tersedia.' });
   app.downloads++; save();
   res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': app.size, 'Content-Disposition': `attachment; filename="${app.id}${app.extension}"; filename*=UTF-8''${encodeURIComponent(app.name + '-' + app.version + app.extension).replace(/'/g, '%27')}` });
   await pipeline(createReadStream(file), res); return;
  }
  const files = { '/': ['index.html', 'text/html; charset=utf-8'], '/styles.css': ['styles.css', 'text/css'], '/app.js': ['app.js', 'text/javascript; charset=utf-8'] }, entry = files[url.pathname];
  if (req.method === 'GET' && entry) { res.writeHead(200, { 'Content-Type': entry[1] }); await pipeline(createReadStream(path.join(root, 'public', entry[0])), res); return; }
  json(res, 404, { error: 'Halaman tidak ditemukan.' });
 } catch (e) { console.error(e.message); if (!res.headersSent) json(res, 500, { error: 'Terjadi kesalahan server.' }); else res.destroy(); }
});
server.requestTimeout = 10 * 60 * 1000;
server.listen(Number(process.env.PORT || 3000), process.env.HOST || '127.0.0.1', () => {
 console.log(`ModSpace berjalan di http://${process.env.HOST || '127.0.0.1'}:${server.address().port}`);
 console.log(process.env.ADMIN_TOKEN ? 'Kunci admin menggunakan ADMIN_TOKEN.' : `Kunci admin tersimpan di ${keyFile}`);
});
