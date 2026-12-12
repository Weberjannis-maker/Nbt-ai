// NBT AI Backend – zero dependencies, run with: node server.js
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, 'data.json');
const COSTS = { roblox: 5, website: 4, foto: 2, video: 6, photo: 2 };
const TOOL_NAMES = { roblox: 'Roblox-Game', website: 'Website', foto: 'Foto', video: 'Video', photo: 'Foto' };

function loadData() {
  try { return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); }
  catch { return { users: [], projects: [], sessions: {} }; }
}
let db = loadData();
function saveData() {
  const tmp = DATA_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DATA_FILE);
}
const id = () => crypto.randomUUID();
const hash = (text, salt) => crypto.scryptSync(text, salt, 64).toString('hex');
const sha256 = text => crypto.createHash('sha256').update(text).digest('hex');
function publicUser(u) {
  return { id: u.id, name: u.name, role: u.role, credits: u.credits, bannedUntil: u.bannedUntil || null, museConnected: !!u.museCodeHash, createdAt: u.createdAt };
}
function send(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS' });
  res.end(body);
}
function readBody(req) {
  return new Promise(resolve => {
    let data = '';
    req.on('data', c => { data += c; if (data.length > 1e6) req.destroy(); });
    req.on('end', () => { try { resolve(JSON.parse(data || '{}')); } catch { resolve({}); } });
  });
}
function authUser(req) {
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const userId = db.sessions[sha256(token)];
  return db.users.find(u => u.id === userId) || null;
}
function isBanned(u) { return u.bannedUntil && new Date(u.bannedUntil) > new Date(); }
function makeSession(user) {
  const token = crypto.randomBytes(32).toString('hex');
  db.sessions[sha256(token)] = user.id;
  saveData();
  return token;
}
function makeMuseCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const part = () => Array.from({ length: 4 }, () => chars[crypto.randomInt(chars.length)]).join('');
  return 'NBT-' + part() + '-' + part();
}
function createProject(user, type, title, prompt, source) {
  const key = String(type || '').toLowerCase();
  const cost = COSTS[key];
  if (!cost) return { error: 'Ungültiger Typ. Erlaubt: roblox, website, foto, video', status: 400 };
  if (isBanned(user)) return { error: 'Account ist gesperrt bis ' + user.bannedUntil, status: 403 };
  if (user.credits < cost) return { error: 'Nicht genug Credits', credits: user.credits, cost, status: 402 };
  user.credits -= cost;
  const project = {
    id: id(), userId: user.id, type: key === 'photo' ? 'foto' : key,
    tool: TOOL_NAMES[key], title: String(title || prompt || 'Neues Projekt').slice(0, 120),
    prompt: String(prompt || ''), cost, source: source || 'web', createdAt: new Date().toISOString()
  };
  db.projects.push(project);
  saveData();
  return { project, credits: user.credits, cost };
}

const server = http.createServer(async (req, res) => {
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
  if (p === '/api/health') return send(res, 200, { ok: true, service: 'NBT AI', users: db.users.length, projects: db.projects.length });

  const body = ['POST', 'PUT', 'PATCH'].includes(req.method) ? await readBody(req) : {};

  if (p === '/api/register' && req.method === 'POST') {
    const name = String(body.name || '').trim();
    const password = String(body.password || '');
    if (name.length < 2 || password.length < 4) return send(res, 400, { error: 'Name (min. 2) und Passwort (min. 4) nötig' });
    if (db.users.some(u => u.name.toLowerCase() === name.toLowerCase())) return send(res, 409, { error: 'Dieser Name ist schon vergeben' });
    const salt = crypto.randomBytes(16).toString('hex');
    const user = { id: id(), name, salt, passwordHash: hash(password, salt), role: db.users.length === 0 ? 'Owner' : 'User', credits: 10, bannedUntil: null, museCodeHash: null, createdAt: new Date().toISOString() };
    db.users.push(user);
    const token = makeSession(user);
    return send(res, 201, { token, user: publicUser(user) });
  }
  if (p === '/api/login' && req.method === 'POST') {
    const user = db.users.find(u => u.name.toLowerCase() === String(body.name || '').trim().toLowerCase());
    if (!user || hash(String(body.password || ''), user.salt) !== user.passwordHash) return send(res, 401, { error: 'Name oder Passwort ist falsch' });
    if (isBanned(user)) return send(res, 403, { error: 'Account ist gesperrt bis ' + user.bannedUntil });
    return send(res, 200, { token: makeSession(user), user: publicUser(user) });
  }

  // Muse connection: create project with personal code, credits deducted
  if (p === '/api/muse/create' && req.method === 'POST') {
    const code = String(body.code || '').trim().toUpperCase();
    const user = db.users.find(u => u.museCodeHash && u.museCodeHash === sha256(code));
    if (!user) return send(res, 401, { error: 'Ungültiger Muse-Code' });
    const result = createProject(user, body.type, body.title, body.prompt, 'muse');
    if (result.error) return send(res, result.status || 400, result);
    return send(res, 201, { ok: true, project: result.project, credits: result.credits, message: 'Projekt erstellt, ' + result.cost + ' Credits abgezogen. Rest: ' + result.credits });
  }

  const me = authUser(req);
  if (p.startsWith('/api/') && !me) return send(res, 401, { error: 'Nicht angemeldet' });

  if (p === '/api/me' && req.method === 'GET') return send(res, 200, { user: publicUser(me) });

  if (p === '/api/muse/connect-code' && req.method === 'POST') {
    if (body.revoke) { me.museCodeHash = null; saveData(); return send(res, 200, { ok: true, museConnected: false }); }
    const code = makeMuseCode();
    me.museCodeHash = sha256(code);
    saveData();
    return send(res, 200, { ok: true, code, museConnected: true, textForClaude: 'Connecte dich mit NBT AI, mein Code ist ' + code });
  }

  if (p === '/api/projects' && req.method === 'GET') {
    return send(res, 200, { projects: db.projects.filter(x => x.userId === me.id) });
  }
  if (p === '/api/projects' && req.method === 'POST') {
    const result = createProject(me, body.type, body.title, body.prompt, 'web');
    if (result.error) return send(res, result.status || 400, result);
    return send(res, 201, result);
  }

  if (p === '/api/users' && req.method === 'GET') {
    if (!['Owner', 'Admin'].includes(me.role)) return send(res, 403, { error: 'Nur Owner/Admin' });
    return send(res, 200, { users: db.users.map(publicUser) });
  }
  const banMatch = p.match(/^\/api\/users\/([^/]+)\/ban$/);
  if (banMatch && req.method === 'POST') {
    if (!['Owner', 'Admin'].includes(me.role)) return send(res, 403, { error: 'Nur Owner/Admin' });
    const target = db.users.find(u => u.id === banMatch[1]);
    if (!target) return send(res, 404, { error: 'User nicht gefunden' });
    let days = Number(body.days || 1);
    if (me.role === 'Admin' && days > 10) return send(res, 403, { error: 'Admins können maximal 10 Tage sperren' });
    target.bannedUntil = days > 0 ? new Date(Date.now() + days * 864e5).toISOString() : null;
    saveData();
    return send(res, 200, { ok: true, user: publicUser(target) });
  }
  const roleMatch = p.match(/^\/api\/users\/([^/]+)\/role$/);
  if (roleMatch && req.method === 'POST') {
    if (me.role !== 'Owner') return send(res, 403, { error: 'Nur der Owner kann Rollen ändern' });
    const target = db.users.find(u => u.id === roleMatch[1]);
    if (!target || !['Owner', 'Admin', 'User'].includes(body.role)) return send(res, 400, { error: 'User oder Rolle ungültig' });
    target.role = body.role; saveData();
    return send(res, 200, { ok: true, user: publicUser(target) });
  }
  const delMatch = p.match(/^\/api\/users\/([^/]+)$/);
  if (delMatch && req.method === 'DELETE') {
    if (me.role !== 'Owner') return send(res, 403, { error: 'Nur der Owner kann Accounts löschen' });
    const before = db.users.length;
    db.users = db.users.filter(u => u.id !== delMatch[1]);
    db.projects = db.projects.filter(x => x.userId !== delMatch[1]);
    saveData();
    return send(res, before === db.users.length ? 404 : 200, { ok: before !== db.users.length });
  }

  return send(res, 404, { error: 'Nicht gefunden' });
});

server.listen(PORT, () => console.log('NBT AI Backend läuft auf http://localhost:' + PORT));
