import http from 'node:http';
import { randomBytes } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { connectUserStore, verifyPassword } from './users.mjs';

const ttl = 8 * 60 * 60 * 1000;
const cookieName = 'studentai_session';

export function createAuthServer({ userStore } = {}) {
  const sessions = new Map();
  const attempts = new Map();
  return http.createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const send = (status, body) => {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(body));
    };
    const now = Date.now();
    for (const [key, value] of sessions) if (value.expires <= now) sessions.delete(key);
    for (const [key, value] of attempts) if (value.until <= now) attempts.delete(key);
    const token = (req.headers.cookie || '').split(';').map(part => part.trim()).find(part => part.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1);
    const session = sessions.get(token);
    const path = new URL(req.url, 'http://localhost').pathname;
    const setCookie = (value, age) => res.setHeader('Set-Cookie', `${cookieName}=${value}; HttpOnly; SameSite=Strict; Path=/api/auth; Max-Age=${age}${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`);
    if (req.method === 'POST') {
      // Vite proxies browser requests from its own origin to this local server.
      const origin = req.headers.origin;
      const allowed = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';
      if (origin && origin !== allowed && origin !== 'http://127.0.0.1:5173') return send(403, { message: 'Nguồn yêu cầu không được phép.' });
    }
    if (path === '/api/auth/me' && req.method === 'GET') {
      return session ? send(200, { user: session.user }) : send(401, { message: 'Bạn chưa đăng nhập.' });
    }
    if (path === '/api/auth/logout' && req.method === 'POST') {
      sessions.delete(token);
      setCookie('', 0);
      return send(200, { message: 'Đã đăng xuất.' });
    }
    const registering = path === '/api/auth/register';
    if ((!registering && path !== '/api/auth/login') || req.method !== 'POST') return send(404, { message: 'API không tồn tại.' });
    if (!userStore) return send(503, { message: 'Dịch vụ tài khoản chưa kết nối cơ sở dữ liệu.' });
    const ip = req.socket.remoteAddress;
    const attempt = attempts.get(ip) || { count: 0, until: now + 60000 };
    if (attempt.count >= 10) return send(429, { message: 'Thử đăng nhập quá nhiều lần. Hãy chờ một phút.' });
    attempt.count += 1;
    attempts.set(ip, attempt);
    if (!req.headers['content-type']?.includes('application/json')) return send(415, { message: 'Yêu cầu cần dữ liệu JSON.' });
    try {
      let body = '';
      for await (const chunk of req) {
        body += chunk;
        if (Buffer.byteLength(body) > 4096) return send(413, { message: 'Dữ liệu quá lớn.' });
      }
      let data;
      try { data = JSON.parse(body); } catch { return send(400, { message: 'JSON không hợp lệ.' }); }
      if (!data || typeof data.email !== 'string' || typeof data.password !== 'string' || !data.password.length || data.password.length > 128) return send(400, { message: 'Vui lòng nhập email và mật khẩu hợp lệ.' });
      const email = data.email.trim().toLowerCase();
      if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return send(400, { message: 'Email không hợp lệ.' });
      let record;
      if (registering) {
        if (typeof data.name !== 'string' || !data.name.trim() || data.name.trim().length > 100) return send(400, { message: 'Tên phải có từ 1 đến 100 ký tự.' });
        if (data.password.length < 8) return send(400, { message: 'Mật khẩu phải có từ 8 đến 128 ký tự.' });
        try {
          record = await userStore.create({ name: data.name.trim(), email, password: data.password });
        } catch (error) {
          if (error.code === 11000) return send(409, { message: 'Email này đã được đăng ký.' });
          throw error;
        }
      } else {
        record = await userStore.findByEmail(email);
        if (!await verifyPassword(data.password, record?.credentials)) return send(401, { message: 'Email hoặc mật khẩu không đúng.' });
      }
      const user = { id: String(record._id), name: record.name, email: record.email };
      attempts.delete(ip);
      sessions.delete(token);
      const newToken = randomBytes(32).toString('hex');
      sessions.set(newToken, { expires: Date.now() + ttl, user });
      setCookie(newToken, ttl / 1000);
      return send(registering ? 201 : 200, { user });
    } catch {
      if (!res.headersSent) send(500, { message: 'Không thể xử lý đăng nhập. Vui lòng thử lại.' });
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || process.env.AUTH_PORT || 3001);
  const host = process.env.HOST || (process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1');
  const server = createAuthServer({ userStore: await connectUserStore() });
  server.on('error', error => { console.error(`Auth server: ${error.message}`); process.exitCode = 1; });
  server.listen(port, host, () => console.log(`StudentAI auth: http://${host}:${port}`));
}
