const crypto = require('crypto');

const ALLOWED_TYPES = ['settings','news','events','results','documents','people','gallery','partners','social','pages'];
const ARRAY_TYPES = ALLOWED_TYPES.filter(t => t !== 'settings');

function json(statusCode, data, extraHeaders = {}) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extraHeaders },
    body: JSON.stringify(data)
  };
}
function env(name, required = true) {
  const value = process.env[name];
  if (required && !value) throw new Error(`Missing env variable: ${name}`);
  return value || '';
}
function parseCookies(header = '') {
  return Object.fromEntries(header.split(';').map(v => v.trim()).filter(Boolean).map(v => {
    const i = v.indexOf('='); return [v.slice(0, i), decodeURIComponent(v.slice(i + 1))];
  }));
}
function sign(value) {
  return crypto.createHmac('sha256', env('SESSION_SECRET')).update(value).digest('hex');
}
function createSessionCookie() {
  const payload = `${Date.now()}.${crypto.randomBytes(12).toString('hex')}`;
  const token = `${payload}.${sign(payload)}`;
  const secure = process.env.NETLIFY ? ' Secure;' : '';
  return `fgsm_session=${encodeURIComponent(token)}; HttpOnly;${secure} SameSite=Lax; Path=/; Max-Age=${60 * 60 * 8}`;
}
function clearSessionCookie() {
  return 'fgsm_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0';
}
function isAuthenticated(event) {
  const cookies = parseCookies(event.headers.cookie || event.headers.Cookie || '');
  const token = cookies.fgsm_session;
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const payload = `${parts[0]}.${parts[1]}`;
  const expected = sign(payload);
  try {
    if (!crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(parts[2]))) return false;
  } catch (e) { return false; }
  const age = Date.now() - Number(parts[0]);
  return Number.isFinite(age) && age >= 0 && age < 1000 * 60 * 60 * 8;
}
function requireAuth(event) {
  if (!isAuthenticated(event)) return json(401, { error: 'Not authenticated' });
  return null;
}
function safeType(type) {
  if (!ALLOWED_TYPES.includes(type)) throw new Error('Invalid content type');
  return type;
}
function safeFileName(name) {
  const base = String(name || 'upload.bin').replace(/[^a-zA-Z0-9._-]/g, '-').replace(/-+/g, '-').slice(-90);
  return `${Date.now()}-${base || 'upload.bin'}`;
}
function ghHeaders() {
  return {
    'Authorization': `Bearer ${env('GITHUB_TOKEN')}`,
    'Accept': 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'fgsm-dual-admin'
  };
}
function ghBase() {
  return `https://api.github.com/repos/${env('GITHUB_OWNER')}/${env('GITHUB_REPO')}/contents`;
}
function branch() { return env('GITHUB_BRANCH', false) || 'main'; }
async function getGitHubFile(path) {
  const url = `${ghBase()}/${encodeURIComponent(path).replace(/%2F/g, '/')}?ref=${encodeURIComponent(branch())}`;
  const res = await fetch(url, { headers: ghHeaders() });
  if (res.status === 404) return { exists: false, sha: null, content: null };
  if (!res.ok) throw new Error(`GitHub read failed: ${res.status}`);
  const data = await res.json();
  const content = Buffer.from(data.content || '', 'base64').toString('utf8');
  return { exists: true, sha: data.sha, content };
}
async function putGitHubFile(path, content, message, sha = null) {
  const body = { message, content: Buffer.from(content, 'utf8').toString('base64'), branch: branch() };
  if (sha) body.sha = sha;
  const url = `${ghBase()}/${encodeURIComponent(path).replace(/%2F/g, '/')}`;
  const res = await fetch(url, { method: 'PUT', headers: { ...ghHeaders(), 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `GitHub write failed: ${res.status}`);
  return data;
}

async function putGitHubFileBase64(path, base64Content, message, sha = null) {
  const body = { message, content: base64Content, branch: branch() };
  if (sha) body.sha = sha;
  const url = `${ghBase()}/${encodeURIComponent(path).replace(/%2F/g, '/')}`;
  const res = await fetch(url, { method: 'PUT', headers: { ...ghHeaders(), 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `GitHub write failed: ${res.status}`);
  return data;
}

async function readContent(type) {
  type = safeType(type);
  const path = `content/${type}.json`;
  const file = await getGitHubFile(path);
  if (!file.exists) return type === 'settings' ? {} : [];
  try { return JSON.parse(file.content); } catch (e) { return type === 'settings' ? {} : []; }
}
async function writeContent(type, data, message) {
  type = safeType(type);
  const path = `content/${type}.json`;
  const current = await getGitHubFile(path);
  return putGitHubFile(path, JSON.stringify(data, null, 2) + '\n', message || `Update ${type}`, current.sha);
}
function normalizeItem(item, type) {
  const now = new Date().toISOString();
  const out = { ...(item || {}) };
  if (type !== 'settings') {
    out.id = out.id || `${type}-${Date.now().toString(36)}`;
    out.status = out.status || 'published';
    out.createdAt = out.createdAt || now;
    out.updatedAt = now;
  }
  return out;
}
module.exports = { json, env, createSessionCookie, clearSessionCookie, isAuthenticated, requireAuth, safeType, safeFileName, getGitHubFile, putGitHubFile, putGitHubFileBase64, readContent, writeContent, normalizeItem, ARRAY_TYPES };
