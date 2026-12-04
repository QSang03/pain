import catalog from '../../dist/skill-catalog.json' with { type: 'json' };
import gemCatalog from '../../dist/gem-catalog.json' with { type: 'json' };
import { validBuild } from '../../build-rules.mjs';

const gems = new Set(gemCatalog.map(item => item.id));
const encoder = new TextEncoder();
const cookieName = 'haitrinh_admin';
const sessionAge = 12 * 60 * 60;
const attemptWindow = 15 * 60;

const hex = bytes => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
const digest = async value => new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value)));
const hash = async value => hex(await digest(value));
const json = (value, status = 200, extra = {}) => Response.json(value, {
  status, headers: { 'Cache-Control': 'no-store', ...extra },
});
const sessionCookie = (token, age) =>
  `${cookieName}=${token}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=${age}`;

function tokenOf(request) {
  return request.headers.get('Cookie')?.match(/(?:^|;\s*)haitrinh_admin=([a-f0-9]{64})(?:;|$)/)?.[1];
}

async function samePassword(left, right) {
  const [a, b] = await Promise.all([digest(left), digest(right)]);
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a[i] ^ b[i];
  return difference === 0;
}

async function jsonBody(request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let text = '', size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return JSON.parse(text + decoder.decode());
    size += value.byteLength;
    if (size > 8192) {
      await reader.cancel();
      throw new SyntaxError('Request too large');
    }
    text += decoder.decode(value, { stream: true });
  }
}

export async function onRequest({ request, env }) {
  const db = env.GUIDE_DB;
  const password = env.GUIDE_ADMIN_PASSWORD;
  const configured = typeof password === 'string' && password.length >= 12 && password.length <= 256;
  if (!db) return json({ error: 'Máy chủ chưa kết nối cơ sở dữ liệu guide.' }, 503);
  const url = new URL(request.url);
  const method = request.method;
  const now = Math.floor(Date.now() / 1000);
  try {
    const token = tokenOf(request);
    const tokenHash = configured && token ? await hash(`${password}\0${token}`) : null;
    const session = async () => configured && tokenHash && await db.prepare(
      'SELECT expires FROM guide_sessions WHERE token_hash = ? AND expires > ?',
    ).bind(tokenHash, now).first();

    if (method === 'GET' && url.pathname === '/api/builds') {
      const [admin, { results }] = await Promise.all([session(), db.prepare('SELECT guide_id, payload FROM guide_builds').all()]);
      return json({ isAdmin: !!admin, configured, setup: 'cloudflare',
        builds: Object.fromEntries(results.map(row => [row.guide_id, JSON.parse(row.payload)])) });
    }
    if (request.headers.get('Origin') !== url.origin || !request.headers.get('Content-Type')?.startsWith('application/json')) {
      return json({ error: 'Yêu cầu không hợp lệ.' }, 403);
    }

    if (method === 'POST' && url.pathname === '/api/login') {
      if (!configured) return json({ error: 'Máy chủ chưa thiết lập mật khẩu quản trị.' }, 503);
      const ip = await hash(request.headers.get('CF-Connecting-IP') || 'unknown');
      const rate = await db.prepare(`INSERT INTO guide_login_attempts (ip_hash, attempts, expires) VALUES (?, 1, ?)
        ON CONFLICT(ip_hash) DO UPDATE SET
          attempts = CASE WHEN expires <= ? THEN 1 ELSE attempts + 1 END,
          expires = CASE WHEN expires <= ? THEN excluded.expires ELSE expires END
        RETURNING attempts`).bind(ip, now + attemptWindow, now, now).first();
      if (rate.attempts > 10) return json({ error: 'Thử đăng nhập lại sau 15 phút.' }, 429);
      const login = await jsonBody(request);
      if (login?.username !== 'admin' || typeof login.password !== 'string' || login.password.length > 256 ||
          !await samePassword(login.password, password)) {
        return json({ error: 'Tài khoản hoặc mật khẩu không đúng.' }, 401);
      }
      const nextToken = hex(crypto.getRandomValues(new Uint8Array(32)));
      await db.batch([
        db.prepare('DELETE FROM guide_login_attempts WHERE ip_hash = ? OR expires <= ?').bind(ip, now),
        db.prepare('DELETE FROM guide_sessions WHERE expires <= ? OR token_hash = ?').bind(now, tokenHash ?? ''),
        db.prepare('INSERT INTO guide_sessions (token_hash, expires) VALUES (?, ?)').bind(await hash(`${password}\0${nextToken}`), now + sessionAge),
      ]);
      return json({ isAdmin: true }, 200, { 'Set-Cookie': sessionCookie(nextToken, sessionAge) });
    }

    if (method === 'POST' && url.pathname === '/api/logout') {
      if (tokenHash) await db.prepare('DELETE FROM guide_sessions WHERE token_hash = ?').bind(tokenHash).run();
      return json({ isAdmin: false }, 200, { 'Set-Cookie': sessionCookie('', 0) });
    }

    const id = url.pathname.match(/^\/api\/builds\/([1-9]\d*)$/)?.[1];
    if (method === 'PUT' && id && Object.hasOwn(catalog, id)) {
      if (!await session()) return json({ error: 'Cần đăng nhập quản trị để lưu.' }, 401);
      const body = await jsonBody(request);
      if (!validBuild(body, catalog[id], gems)) return json({ error: 'Kỹ năng hoặc ngọc không đúng quy tắc.' }, 400);
      const build = { slots: body.slots, gems: body.gems };
      await db.prepare(`INSERT INTO guide_builds (guide_id, payload) VALUES (?, ?)
        ON CONFLICT(guide_id) DO UPDATE SET payload = excluded.payload`).bind(id, JSON.stringify(build)).run();
      return json(build);
    }
    return json({ error: 'Không tìm thấy.' }, 404);
  } catch (error) {
    if (error instanceof SyntaxError) return json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, 400);
    console.error('Guide API:', error.message);
    return json({ error: 'Máy chủ chưa thể xử lý yêu cầu. Kiểm tra cấu hình D1.' }, 503);
  }
}
