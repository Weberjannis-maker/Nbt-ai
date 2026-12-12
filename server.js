// NBT AI Backend – zero dependencies, run with: node server.js
// Storage: Supabase (if SUPABASE_URL + SUPABASE_SERVICE_KEY set), else data.json fallback.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, 'data.json');
const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || '';
const USE_SUPABASE = !!(SUPABASE_URL && SUPABASE_SERVICE_KEY);
const SESSION_SECRET = process.env.SESSION_SECRET || SUPABASE_SERVICE_KEY || 'nbt-ai-dev-secret-change-me';
const COSTS = { roblox: 5, website: 4, foto: 2, video: 6, photo: 2 };
const TOOL_NAMES = { roblox: 'Roblox-Game', website: 'Website', foto: 'Foto', video: 'Video', photo: 'Foto' };

const id = () => crypto.randomUUID();
const sha256 = text => crypto.createHash('sha256').update(text).digest('hex');
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  return salt + ':' + crypto.scryptSync(password, salt, 64).toString('hex');
}
function checkPassword(password, stored) {
  const [salt, expected] = String(stored || '').split(':');
  if (!salt || !expected) return false;
  const actual = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(actual), Buffer.from(expected));
}
function publicUser(u) {
  return { id: u.id, name: u.name, role: u.role, credits: u.credits, bannedUntil: u.bannedUntil || null, museConnected: !!u.museCodeHash, createdAt: u.createdAt };
}
function publicProject(p) {
  return { id: p.id, userId: p.userId, type: p.type, tool: TOOL_NAMES[p.type] || p.type, title: p.title, prompt: p.prompt, cost: p.cost, source: p.source || 'web', createdAt: p.createdAt };
}

// ---------- Stateless session token (HMAC) ----------
function makeToken(user) {
  const payload = Buffer.from(JSON.stringify({ uid: user.id, exp: Date.now() + 30 * 864e5 })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return payload + '.' + sig;
}
function tokenUserId(token) {
  const [payload, sig] = String(token || '').split('.');
  if (!payload || !sig) return null;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return data.exp > Date.now() ? data.uid : null;
  } catch { return null; }
}

// ---------- Storage: Supabase REST ----------
async function sb(method, tablePath, body, prefer) {
  const res = await fetch(SUPABASE_URL + '/rest/v1/' + tablePath, {
    method,
    headers: {
      apikey: SUPABASE_SERVICE_KEY,
      Authorization: 'Bearer ' + SUPABASE_SERVICE_KEY,
      'Content-Type': 'application/json',
      Prefer: prefer || 'return=representation'
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) throw new Error('Supabase ' + res.status + ': ' + text.slice(0, 300));
  return { data, headers: res.headers };
}
const rowToUser = r => r && ({ id: r.id, name: r.name, passwordHash: r.password_hash, role: r.role, credits: r.credits, museCodeHash: r.muse_code_hash, bannedUntil: r.banned_until, createdAt: r.created_at });
const rowToProject = r => r && ({ id: r.id, userId: r.user_id, type: r.type, title: r.title, prompt: r.prompt, cost: r.credits_cost, createdAt: r.created_at });
const esc = v => encodeURIComponent(String(v).replace(/[%_\\]/g, '\\$&'));

const supabaseStore = {
  async count(table) {
    const { headers } = await sb('GET', table + '?select=id&limit=1', null, 'count=exact');
    return Number(String(headers.get('content-range') || '0/0').split('/')[1] || 0);
  },
  countUsers() { return this.count('nbt_users'); },
  countProjects() { return this.count('nbt_projects'); },
  async findUserByName(name) {
    const { data } = await sb('GET', 'nbt_users?select=*&name=ilike.' + esc(name) + '&limit=1');
    return rowToUser(data && data[0]);
  },
  async findUserById(uid) {
    const { data } = await sb('GET', 'nbt_users?select=*&id=eq.' + encodeURIComponent(uid) + '&limit=1');
    return rowToUser(data && data[0]);
  },
  async findUserByMuseHash(hash) {
    const { data } = await sb('GET', 'nbt_users?select=*&muse_code_hash=eq.' + encodeURIComponent(hash) + '&limit=1');
    return rowToUser(data && data[0]);
  },
  async listUsers() {
    const { data } = await sb('GET', 'nbt_users?select=*&order=created_at.asc');
    return (data || []).map(rowToUser);
  },
  async createUser(u) {
    const { data } = await sb('POST', 'nbt_users', {
      id: u.id, name: u.name, password_hash: u.passwordHash, role: u.role,
      credits: u.credits, muse_code_hash: u.museCodeHash, banned_until: u.bannedUntil
    });
    return rowToUser(data[0]);
  },
  async updateUser(uid, patch) {
    const body = {};
    if ('credits' in patch) body.credits = patch.credits;
    if ('museCodeHash' in patch) body.muse_code_hash = patch.museCodeHash;
    if ('bannedUntil' in patch) body.banned_until = patch.bannedUntil;
    if ('role' in patch) body.role = patch.role;
    const { data } = await sb('PATCH', 'nbt_users?id=eq.' + encodeURIComponent(uid), body);
    return rowToUser(data && data[0]);
  },
  async deleteUser(uid) {
    const { data } = await sb('DELETE', 'nbt_users?id=eq.' + encodeURIComponent(uid));
    return !!(data && data.length);
  },
  async createProject(p) {
    const { data } = await sb('POST', 'nbt_projects', {
      id: p.id, user_id: p.userId, type: p.type, title: p.title,
      prompt: p.prompt, credits_cost: p.cost
    });
    return rowToProject(data[0]);
  },
  async listProjects(uid) {
    const { data } = await sb('GET', 'nbt_projects?select=*&user_id=eq.' + encodeURIComponent(uid) + '&order=created_at.desc');
    return (data || []).map(rowToProject);
  }
};

// ---------- Storage: data.json fallback (local test) ----------
function loadData() {
  try {
    const db = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    db.users = (db.users || []).map(u => ({
      ...u,
      passwordHash: u.passwordHash && u.passwordHash.includes(':') ? u.passwordHash : (u.salt ? u.salt + ':' + u.passwordHash : u.passwordHash)
    }));
    db.projects = db.projects || [];
    return db;
  } catch { return { users: [], projects: [] }; }
}
let fileDb = USE_SUPABASE ? null : loadData();
function saveData() {
  const tmp = DATA_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(fileDb, null, 2));
  fs.renameSync(tmp, DATA_FILE);
}
const fileStore = {
  async countUsers() { return fileDb.users.length; },
  async countProjects() { return fileDb.projects.length; },
  async findUserByName(name) { return fileDb.users.find(u => u.name.toLowerCase() === name.toLowerCase()) || null; },
  async findUserById(uid) { return fileDb.users.find(u => u.id === uid) || null; },
  async findUserByMuseHash(hash) { return fileDb.users.find(u => u.museCodeHash === hash) || null; },
  async listUsers() { return fileDb.users; },
  async createUser(u) { fileDb.users.push(u); saveData(); return u; },
  async updateUser(uid, patch) {
    const u = fileDb.users.find(x => x.id === uid);
    if (!u) return null;
    Object.assign(u, patch); saveData(); return u;
  },
  async deleteUser(uid) {
    const before = fileDb.users.length;
    fileDb.users = fileDb.users.filter(u => u.id !== uid);
    fileDb.projects = fileDb.projects.filter(p => p.userId !== uid);
    saveData();
    return fileDb.users.length !== before;
  },
  async createProject(p) { fileDb.projects.push(p); saveData(); return p; },
  async listProjects(uid) { return fileDb.projects.filter(p => p.userId === uid); }
};
const store = USE_SUPABASE ? supabaseStore : fileStore;

// ---------- Helpers ----------
function send(res, status, obj) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS' });
  res.end(JSON.stringify(obj));
}
function readBody(req) {
  return new Promise(resolve => {
    let data = '';
    req.on('data', c => { data += c; if (data.length > 1e6) req.destroy(); });
    req.on('end', () => { try { resolve(JSON.parse(data || '{}')); } catch { resolve({}); } });
  });
}
const isBanned = u => u.bannedUntil && new Date(u.bannedUntil) > new Date();
function makeMuseCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const part = () => Array.from({ length: 4 }, () => chars[crypto.randomInt(chars.length)]).join('');
  return 'NBT-' + part() + '-' + part();
}
async function createProject(user, type, title, prompt, source) {
  const key = String(type || '').toLowerCase();
  const cost = COSTS[key];
  if (!cost) return { error: 'Ungültiger Typ. Erlaubt: roblox, website, foto, video', status: 400 };
  if (isBanned(user)) return { error: 'Account ist gesperrt bis ' + user.bannedUntil, status: 403 };
  if (user.credits < cost) return { error: 'Nicht genug Credits', credits: user.credits, cost, status: 402 };
  const updated = await store.updateUser(user.id, { credits: user.credits - cost });
  const project = await store.createProject({
    id: id(), userId: user.id, type: key === 'photo' ? 'foto' : key,
    title: String(title || prompt || 'Neues Projekt').slice(0, 120),
    prompt: String(prompt || ''), cost, source: source || 'web', createdAt: new Date().toISOString()
  });
  return { project: publicProject(project), credits: updated.credits, cost };
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    const p = url.pathname;
    if (req.method === 'OPTIONS') return send(res, 204, {});

    if (p === '/' || p === '/index.html') {
      try {
        const html = fs.readFileSync(path.join(__dirname, 'index.html'));
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        return res.end(html);
      } catch { return send(res, 404, { error: 'index.html nicht gefunden' }); }
    }
    if (p === '/api/health') {
      return send(res, 200, { ok: true, service: 'NBT AI', storage: USE_SUPABASE ? 'supabase' : 'file', users: await store.countUsers(), projects: await store.countProjects() });
    }

    const body = ['POST', 'PUT', 'PATCH'].includes(req.method) ? await readBody(req) : {};

    if (p === '/api/register' && req.method === 'POST') {
      const name = String(body.name || '').trim();
      const password = String(body.password || '');
      if (name.length < 2 || password.length < 4) return send(res, 400, { error: 'Name (min. 2) und Passwort (min. 4) nötig' });
      if (await store.findUserByName(name)) return send(res, 409, { error: 'Dieser Name ist schon vergeben' });
      const user = await store.createUser({
        id: id(), name, passwordHash: hashPassword(password),
        role: (await store.countUsers()) === 0 ? 'Owner' : 'User',
        credits: 10, bannedUntil: null, museCodeHash: null, createdAt: new Date().toISOString()
      });
      return send(res, 201, { token: makeToken(user), user: publicUser(user) });
    }
    if (p === '/api/login' && req.method === 'POST') {
      const user = await store.findUserByName(String(body.name || '').trim());
      if (!user || !checkPassword(String(body.password || ''), user.passwordHash)) return send(res, 401, { error: 'Name oder Passwort ist falsch' });
      if (isBanned(user)) return send(res, 403, { error: 'Account ist gesperrt bis ' + user.bannedUntil });
      return send(res, 200, { token: makeToken(user), user: publicUser(user) });
    }

    if (p === '/api/muse/create' && req.method === 'POST') {
      const code = String(body.code || '').trim().toUpperCase();
      const user = code ? await store.findUserByMuseHash(sha256(code)) : null;
      if (!user) return send(res, 401, { error: 'Ungültiger Muse-Code' });
      const result = await createProject(user, body.type, body.title, body.prompt, 'muse');
      if (result.error) return send(res, result.status || 400, result);
      return send(res, 201, { ok: true, project: result.project, credits: result.credits, message: 'Projekt erstellt, ' + result.cost + ' Credits abgezogen. Rest: ' + result.credits });
    }

    const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    const uid = tokenUserId(token);
    const me = uid ? await store.findUserById(uid) : null;
    if (p.startsWith('/api/') && !me) return send(res, 401, { error: 'Nicht angemeldet' });

    if (p === '/api/me' && req.method === 'GET') return send(res, 200, { user: publicUser(me) });

    if (p === '/api/muse/connect-code' && req.method === 'POST') {
      if (body.revoke) {
        await store.updateUser(me.id, { museCodeHash: null });
        return send(res, 200, { ok: true, museConnected: false });
      }
      const code = makeMuseCode();
      await store.updateUser(me.id, { museCodeHash: sha256(code) });
      return send(res, 200, { ok: true, code, museConnected: true, textForClaude: 'Connecte dich mit NBT AI, mein Code ist ' + code });
    }

    if (p === '/api/projects' && req.method === 'GET') {
      return send(res, 200, { projects: (await store.listProjects(me.id)).map(publicProject) });
    }
    if (p === '/api/projects' && req.method === 'POST') {
      const result = await createProject(me, body.type, body.title, body.prompt, 'web');
      if (result.error) return send(res, result.status || 400, result);
      return send(res, 201, result);
    }

    if (p === '/api/users' && req.method === 'GET') {
      if (!['Owner', 'Admin'].includes(me.role)) return send(res, 403, { error: 'Nur Owner/Admin' });
      return send(res, 200, { users: (await store.listUsers()).map(publicUser) });
    }
    const banMatch = p.match(/^\/api\/users\/([^/]+)\/ban$/);
    if (banMatch && req.method === 'POST') {
      if (!['Owner', 'Admin'].includes(me.role)) return send(res, 403, { error: 'Nur Owner/Admin' });
      const target = await store.findUserById(banMatch[1]);
      if (!target) return send(res, 404, { error: 'User nicht gefunden' });
      const days = Number(body.days || 1);
      if (me.role === 'Admin' && days > 10) return send(res, 403, { error: 'Admins können maximal 10 Tage sperren' });
      const updated = await store.updateUser(target.id, { bannedUntil: days > 0 ? new Date(Date.now() + days * 864e5).toISOString() : null });
      return send(res, 200, { ok: true, user: publicUser(updated) });
    }
    const roleMatch = p.match(/^\/api\/users\/([^/]+)\/role$/);
    if (roleMatch && req.method === 'POST') {
      if (me.role !== 'Owner') return send(res, 403, { error: 'Nur der Owner kann Rollen ändern' });
      const target = await store.findUserById(roleMatch[1]);
      if (!target || !['Owner', 'Admin', 'User'].includes(body.role)) return send(res, 400, { error: 'User oder Rolle ungültig' });
      const updated = await store.updateUser(target.id, { role: body.role });
      return send(res, 200, { ok: true, user: publicUser(updated) });
    }
    const delMatch = p.match(/^\/api\/users\/([^/]+)$/);
    if (delMatch && req.method === 'DELETE') {
      if (me.role !== 'Owner') return send(res, 403, { error: 'Nur der Owner kann Accounts löschen' });
      const deleted = await store.deleteUser(delMatch[1]);
      return send(res, deleted ? 200 : 404, { ok: deleted });
    }

    return send(res, 404, { error: 'Nicht gefunden' });
  } catch (err) {
    console.error(err);
    return send(res, 500, { error: 'Serverfehler' });
  }
});

server.listen(PORT, () => console.log('NBT AI Backend läuft auf http://localhost:' + PORT + ' (Storage: ' + (USE_SUPABASE ? 'Supabase' : 'data.json') + ')'));
