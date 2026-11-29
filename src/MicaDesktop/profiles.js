// Profiles, like Chrome's: each profile is its own browser with its own bookmarks, history, settings,
// theme, passwords, extensions and sign-ins (cookies). profiles.json in the Mica folder lists them.
//   the first profile ("default") uses the Mica folder itself and Chromium's default session
//   every other profile uses <Mica folder>/profiles/<id> and the session "persist:mica-<id>"
const { session, app, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { Store, Root, read, write, setSessionDir } = require('./store');
const Passwords = require('./passwords');
const Extensions = require('./extensions');

// Profile colors (also the new profile's accent color, so every profile looks different at a glance)
const COLORS = ['#6b7cf6', '#3b82f6', '#06b6d4', '#10b981', '#84cc16', '#eab308', '#f97316', '#ef4444', '#ec4899', '#a855f7', '#64748b', '#8b5e3c'];
const AVATARS = ['letter', 'smile', 'cat', 'dog', 'star', 'heart', 'leaf', 'rocket', 'music', 'game', 'book', 'briefcase', 'home', 'coffee', 'sun', 'moon'];

let serveMica = null;
let data = null;
const live = new Map();        // id -> loaded profile
let guestCount = 0;

function load() {
  if (data) return data;
  let d = read('profiles.json', null);
  if (!d || !Array.isArray(d.list) || !d.list.length) {
    d = { list: [{ id: 'default', name: 'Person 1', color: COLORS[0], avatar: 'letter', created: Date.now() }], last: 'default', ask: false };
  }
  d.list = d.list.filter(p => p && /^[\w-]+$/.test(p.id || ''));
  if (!d.list.length) d.list.push({ id: 'default', name: 'Person 1', color: COLORS[0], avatar: 'letter', created: Date.now() });
  if (!d.list.some(p => p.id === d.last)) d.last = d.list[0].id;
  data = d;
  save();
  return data;
}
function save() { try { write('profiles.json', data); } catch { } }

function dirOf(id) { return id === 'default' ? Root : path.join(Root, 'profiles', id); }
function meta(id) { return load().list.find(p => p.id === id) || null; }
function exists(id) { return !!meta(id); }
function list() { return load().list.map(p => Object.assign({}, p)); }
function ask() { return !!load().ask; }
function setAsk(on) { load().ask = !!on; save(); }
function lastUsed() { return load().last; }
function setLast(id) { if (exists(id) && data.last !== id) { data.last = id; save(); } }

// The loaded profile: its store, browser session and password vault (made once, kept while Mica runs).
async function get(id) {
  if (!exists(id)) id = load().list[0].id;
  if (live.has(id)) { const p = live.get(id); await p.ready; return p; }
  const dir = dirOf(id);
  fs.mkdirSync(dir, { recursive: true });
  const ses = id === 'default' ? session.defaultSession : session.fromPartition('persist:mica-' + id);
  setSessionDir(ses, dir);
  if (id !== 'default' && serveMica) { try { ses.protocol.handle('mica', serveMica); } catch { } }
  const p = { id, dir, ses, store: new Store(dir), pw: Passwords.Vault(dir), guest: false, get meta() { return meta(id); } };
  p.ready = Extensions.loadAll(ses).catch(() => { });
  live.set(id, p);
  await p.ready;
  return p;
}

// A Guest window: a fresh in-memory session and settings; everything is gone when it closes.
function guest() {
  const id = 'guest' + (++guestCount);
  const ses = session.fromPartition('mica-guest-' + Date.now() + '-' + guestCount);
  const tmp = path.join(app.getPath('temp'), 'mica-' + id + '-' + process.pid);
  setSessionDir(ses, tmp);
  if (serveMica) { try { ses.protocol.handle('mica', serveMica); } catch { } }
  const store = new Store(tmp, true, { firstRunDone: true, restoreSession: false, savePasswords: false, bookmarksBar: false });
  return { id, dir: tmp, ses, store, pw: Passwords.Vault(tmp), guest: true, ready: Promise.resolve(), meta: { id, name: 'Guest', color: '#64748b', avatar: 'guest' } };
}

function clean(s, max) { return String(s || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, max); }
function nextName() {
  const names = new Set(load().list.map(p => p.name));
  for (let i = 1; ; i++) if (!names.has('Person ' + i)) return 'Person ' + i;
}

function create(o, version) {
  load();
  const id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const color = COLORS.includes(o.color) ? o.color : COLORS[data.list.length % COLORS.length];
  const p = { id, name: clean(o.name, 40) || nextName(), color, avatar: AVATARS.includes(o.avatar) ? o.avatar : 'letter', created: Date.now() };
  data.list.push(p);
  save();
  // the new profile starts with its color as the accent, already set up (no welcome tour)
  const dir = dirOf(id);
  fs.mkdirSync(dir, { recursive: true });
  write('settings.json', Object.assign({}, { accent: color, firstRunDone: true, whatsNewSeen: version, potatoAsked: true }, o.settings || {}), dir);
  return Object.assign({}, p);
}

function update(id, o) {
  const p = meta(id);
  if (!p) return null;
  if (o.name != null && clean(o.name, 40)) p.name = clean(o.name, 40);
  if (o.color && COLORS.includes(o.color)) p.color = o.color;
  if (o.avatar && AVATARS.includes(o.avatar)) p.avatar = o.avatar;
  save();
  return Object.assign({}, p);
}

// What deleting a profile would remove (shown in the "Delete this profile?" box, like Chrome).
async function stats(id) {
  const dir = dirOf(id);
  const lp = live.get(id);
  const st = lp ? lp.store : new Store(dir);
  let passwords = 0, extensions = 0;
  try { passwords = (lp ? lp.pw : Passwords.Vault(dir)).all().length; } catch { }
  try { const idx = read(path.join('extensions', 'index.json'), {}, dir); extensions = Object.keys(idx || {}).length; } catch { }
  return { bookmarks: st.bookmarks.length, history: st.history.length, passwords, extensions };
}

// Removes the profile and everything it saved on this computer. The caller closes its windows first.
async function remove(id) {
  load();
  const p = meta(id);
  if (!p || data.list.length <= 1) return false;
  const lp = live.get(id);
  const ses = lp ? lp.ses : (id === 'default' ? session.defaultSession : session.fromPartition('persist:mica-' + id));
  try { await ses.clearStorageData(); await ses.clearCache(); } catch { }
  for (const e of (() => { try { return ses.extensions ? ses.extensions.getAllExtensions() : ses.getAllExtensions(); } catch { return []; } })()) {
    try { (ses.extensions || ses).removeExtension(e.id); } catch { }
  }
  live.delete(id);
  data.list = data.list.filter(x => x.id !== id);
  if (data.last === id) data.last = data.list[0].id;
  save();
  const dir = dirOf(id);
  if (id === 'default') {
    // the first profile shares the Mica folder with the others: remove only its own files
    for (const f of ['settings.json', 'bookmarks.json', 'folders.json', 'history.json', 'session.json', 'passwords.dat', 'passwords.key', 'extensions'])
      fs.rmSync(path.join(dir, f), { recursive: true, force: true });
  } else {
    fs.rmSync(dir, { recursive: true, force: true });
    // Chromium keeps the session's own files (cookies, caches) under Partitions; they go after Mica restarts if busy
    const part = path.join(app.getPath('userData'), 'Partitions', 'mica-' + id);
    try { fs.rmSync(part, { recursive: true, force: true }); } catch { }
  }
  return true;
}

// A desktop shortcut that opens Mica straight into this profile.
function makeShortcut(id) {
  const p = meta(id);
  if (!p) return false;
  const name = 'Mica - ' + p.name.replace(/[\\/:*?"<>|]/g, '');
  try {
    if (process.platform === 'win32') {
      const exe = process.execPath;
      return shell.writeShortcutLink(path.join(app.getPath('desktop'), name + '.lnk'), 'create', {
        target: exe, args: '--profile=' + id, icon: exe, iconIndex: 0, description: 'Open Mica as ' + p.name,
      });
    }
    if (process.platform === 'linux') {
      const exe = process.env.APPIMAGE || process.execPath;
      const file = path.join(app.getPath('desktop'), name.replace(/\s+/g, '-') + '.desktop');
      fs.writeFileSync(file, `[Desktop Entry]\nType=Application\nName=${name}\nExec="${exe}" --profile=${id} %U\nIcon=mica\nCategories=Network;WebBrowser;\n`, { mode: 0o755 });
      return true;
    }
  } catch { }
  return false;
}

function init(o) { serveMica = o.serveMica; load(); }

module.exports = { init, get, guest, list, meta, exists, ask, setAsk, lastUsed, setLast, create, update, stats, remove, makeShortcut, COLORS, AVATARS, dirOf };
