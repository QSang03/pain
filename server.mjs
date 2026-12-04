import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { validBuild } from './build-rules.mjs';

const root = fileURLToPath(new URL('./dist/', import.meta.url));
const dataDirectory = resolve(process.env.GUIDE_DATA_DIR || fileURLToPath(new URL('./.guide-data/', import.meta.url)));
const accountFile = resolve(dataDirectory, 'admin.json');
const buildsFile = resolve(dataDirectory, 'builds.json');
const sessionAge = 12 * 60 * 60 * 1000;
const sessions = new Map();
const attempts = new Map();
const cookieName = 'haitrinh_admin';
const secureCookie = process.env.GUIDE_SECURE_COOKIE === '1' ? '; Secure' : '';
const contentTypes = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png' };

function readJson(file, fallback) {
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : fallback;
}

function storeJson(file, value) {
  mkdirSync(dataDirectory, { recursive: true, mode: 0o700 });
  const temporary = `${file}.${randomBytes(6).toString('hex')}.tmp`;
  writeFileSync(temporary, JSON.stringify(value, null, 2), { mode: 0o600 });
  renameSync(temporary, file);
}

function hashPassword(password, salt) {
  return scryptSync(password, salt, 64);
}

function accountFor(password) {
  const salt = randomBytes(16).toString('hex');
  return { salt, hash: hashPassword(password, salt).toString('hex') };
}

async function setupAdmin() {
  if (!process.stdin.isTTY) throw new Error('Run password setup in an interactive terminal.');
  const output = new Writable({ write(_chunk, _encoding, done) { done(); } });
  output.isTTY = true;
  const input = createInterface({ input: process.stdin, output, terminal: true, historySize: 0 });
  const ask = prompt => new Promise(done => {
    process.stdout.write(prompt);
    input.question('', answer => { process.stdout.write('\n'); done(answer); });
  });
  try {
    while (true) {
      const password = await ask('New admin password (12–256 characters, input hidden): ');
      if (password.length < 12 || password.length > 256) {
        process.stdout.write('Password must be 12–256 characters. Try again.\n');
        continue;
      }
      const confirm = await ask('Repeat the same password (input hidden): ');
      if (password !== confirm) {
        process.stdout.write('Passwords do not match. Try again.\n');
        continue;
      }
      storeJson(accountFile, accountFor(password));
      process.stdout.write('Admin account saved. Sign in as admin.\n');
      break;
    }
  } finally { input.close(); }
}

function json(response, status, body, headers = {}) {
  response.writeHead(status, { 'Content-Type': contentTypes['.json'], 'Cache-Control': 'no-store', ...headers });
  response.end(JSON.stringify(body));
}

async function bodyOf(request) {
  let data = '';
  for await (const chunk of request) {
    data += chunk;
    if (data.length > 8192) throw new Error('Request too large');
  }
  return JSON.parse(data);
}

function sessionToken(request) {
  return request.headers.cookie?.match(/(?:^|;\s*)haitrinh_admin=([a-f0-9]{64})(?:;|$)/)?.[1];
}

function writeAllowed(request) {
  if (!request.headers['content-type']?.startsWith('application/json')) return false;
  if (!request.headers.origin) return true;
  try { return new URL(request.headers.origin).host === request.headers.host; }
  catch { return false; }
}

function serveStatic(request, response, pathname) {
  if (!['GET', 'HEAD'].includes(request.method)) return json(response, 405, { error: 'Method not allowed.' });
  const target = resolve(root, `.${pathname === '/' ? '/index.html' : decodeURIComponent(pathname)}`);
  const type = contentTypes[extname(target).toLowerCase()];
  if (!target.startsWith(resolve(root) + sep) || !type || !existsSync(target) || !statSync(target).isFile()) {
    return json(response, 404, { error: 'Not found.' });
  }
  response.writeHead(200, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff',
    'Cache-Control': target.includes(`${sep}assets${sep}`) ? 'public, max-age=3600' : 'no-cache' });
  if (request.method === 'HEAD') return response.end();
  createReadStream(target).on('error', () => response.destroy()).pipe(response);
}

async function start() {
  const catalog = readJson(resolve(root, 'skill-catalog.json'), {});
  const gems = new Set(readJson(resolve(root, 'gem-catalog.json'), []).map(item => item.id));
  const envPassword = process.env.GUIDE_ADMIN_PASSWORD;
  if (envPassword && envPassword.length < 12) throw new Error('GUIDE_ADMIN_PASSWORD requires at least 12 characters.');
  const envAccount = envPassword ? accountFor(envPassword) : null;
  const server = createServer(async (request, response) => {
    try {
      const { pathname } = new URL(request.url, 'http://localhost');
      if (!pathname.startsWith('/api/')) return serveStatic(request, response, pathname);
      const token = sessionToken(request);
      const account = () => envAccount || readJson(accountFile, null);
      const session = sessions.get(token);
      const now = Date.now();
      const isAdmin = !!session && session.expires > now && session.accountHash === account()?.hash;
      if (request.method === 'GET' && pathname === '/api/builds') {
        return json(response, 200, { isAdmin, configured: !!account(), builds: readJson(buildsFile, {}) });
      }
      if (!writeAllowed(request)) return json(response, 403, { error: 'Yêu cầu không hợp lệ.' });
      if (request.method === 'POST' && pathname === '/api/login') {
        const admin = account();
        if (!admin) return json(response, 503, { error: 'Máy chủ chưa thiết lập tài khoản quản trị.' });
        const ip = request.socket.remoteAddress;
        for (const [key, item] of attempts) if (item.until <= now) attempts.delete(key);
        const rate = attempts.get(ip) || { count: 0, until: now + 15 * 60 * 1000 };
        if (rate.count >= 10) return json(response, 429, { error: 'Thử đăng nhập lại sau 15 phút.' });
        const login = await bodyOf(request);
        if (typeof login?.password !== 'string' || login.password.length > 256 ||
            !timingSafeEqual(hashPassword(login.password, admin.salt), Buffer.from(admin.hash, 'hex')) || login.username !== 'admin') {
          attempts.set(ip, { ...rate, count: rate.count + 1 });
          return json(response, 401, { error: 'Tài khoản hoặc mật khẩu không đúng.' });
        }
        attempts.delete(ip);
        for (const [key, item] of sessions) if (item.expires <= now || key === token) sessions.delete(key);
        const newToken = randomBytes(32).toString('hex');
        sessions.set(newToken, { expires: now + sessionAge, accountHash: admin.hash });
        return json(response, 200, { isAdmin: true }, { 'Set-Cookie': `${cookieName}=${newToken}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${sessionAge/1000}${secureCookie}` });
      }
      if (request.method === 'POST' && pathname === '/api/logout') {
        sessions.delete(token);
        return json(response, 200, { isAdmin: false }, { 'Set-Cookie': `${cookieName}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secureCookie}` });
      }
      const guideId = pathname.match(/^\/api\/builds\/([1-9]\d*)$/)?.[1];
      if (request.method === 'PUT' && guideId && Object.hasOwn(catalog, guideId)) {
        if (!isAdmin) return json(response, 401, { error: 'Cần đăng nhập quản trị để lưu.' });
        const build = await bodyOf(request);
        if (!validBuild(build, catalog[guideId], gems)) return json(response, 400, { error: 'Kỹ năng hoặc ngọc không đúng quy tắc.' });
        const builds = readJson(buildsFile, {});
        builds[guideId] = { slots: build.slots, gems: build.gems };
        storeJson(buildsFile, builds);
        return json(response, 200, builds[guideId]);
      }
      return json(response, 404, { error: 'Không tìm thấy.' });
    } catch (error) {
      if (error instanceof SyntaxError || error.message === 'Request too large') return json(response, 400, { error: 'Dữ liệu gửi lên không hợp lệ.' });
      console.error(error.message);
      json(response, 500, { error: 'Máy chủ chưa thể xử lý yêu cầu.' });
    }
  });
  const port = Number(process.env.PORT || 8766);
  server.listen(port, process.env.HOST || '127.0.0.1', () => {
    console.log(`Hải Trình Guide: http://localhost:${server.address().port}`);
  });
}

if (process.argv.includes('--setup-admin')) await setupAdmin();
else await start();
