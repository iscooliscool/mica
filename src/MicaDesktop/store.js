// Settings, bookmarks, folders and history, saved as small JSON files. Every profile has its own
// folder with the same files: the first profile uses the Mica folder itself (so data from earlier
// versions is simply there), other profiles live in <Mica folder>/profiles/<id>.
const fs = require('fs');
const path = require('path');
const { app } = require('electron');

// Windows keeps Mica's data in %LOCALAPPDATA%\Mica (where every earlier Mica for Windows kept it).
const Root = process.env.MICA_DATA || (process.platform === 'win32'
  ? path.join(process.env.LOCALAPPDATA || app.getPath('appData'), 'Mica')
  : path.join(app.getPath('appData'), 'Mica'));
const Dir = Root;
const WallDir = path.join(Root, 'wallpapers');
fs.mkdirSync(WallDir, { recursive: true });

// which profile folder a browser session belongs to (set by profiles.js)
const sessionDirs = new WeakMap();
function dirFor(ses) { return (ses && sessionDirs.get(ses)) || Root; }
function setSessionDir(ses, dir) { sessionDirs.set(ses, dir); }

function defaults() {
  const sc = (title, url) => ({ title, url });
  return {
    theme: 'clean', custom: null, accent: '#6b7cf6', tabs: 'top', search: 'google',
    sleepMinutes: 5, potato: false, potatoAsked: false,
    aiEnabled: false, aiProvider: 'duck', aiWidth: 400,
    showMemory: true, pipButton: true, bookmarksBar: false, savePasswords: true, animations: true,
    shortcuts: [sc('YouTube', 'https://www.youtube.com'), sc('Gmail', 'https://mail.google.com'), sc('Wikipedia', 'https://www.wikipedia.org'),
      sc('Drive', 'https://drive.google.com'), sc('GitHub', 'https://github.com'), sc('Reddit', 'https://www.reddit.com')],
    showWeather: true, weather: null, tempUnit: 'F', clock24: false, showClock: true,
    wallpaper: '', wallpaperDim: 0.2, restoreSession: true, firstRunDone: false,
    updateCheck: true, lastUpdateCheck: 0, skipVersion: '', tracking: 'balanced', window: null,
  };
}

function read(name, fallback, dir = Root) {
  try {
    const p = path.join(dir, name);
    return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : fallback;
  } catch { return fallback; }
}

function write(name, data, dir = Root) {
  const p = path.join(dir, name), tmp = p + '.tmp';
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(tmp, JSON.stringify(data));
  fs.renameSync(tmp, p);
}

class Store {
  // memory = true: a Guest window's store, which never touches the disk
  constructor(dir = Root, memory = false, extra = null) {
    this.dir = dir; this.memory = memory;
    const r = (n, f) => memory ? f : read(n, f, dir);
    this.settings = Object.assign(defaults(), r('settings.json', {}) || {}, extra || {});
    this.bookmarks = toList(r('bookmarks.json', []));
    this.folders = toList(r('folders.json', []));
    this.history = toList(r('history.json', []));
    this.dirty = new Set();
    this.timer = null;
  }
  get(k, def) { const v = this.settings[k]; return v === undefined || v === null ? def : v; }
  bool(k) { return !!this.settings[k]; }
  set(k, v) { this.settings[k] = v; this.mark('settings'); }
  mark(what) { this.dirty.add(what); clearTimeout(this.timer); this.timer = setTimeout(() => this.flush(), 1500); }
  read(name, fallback) { return this.memory ? fallback : read(name, fallback, this.dir); }
  write(name, data) { if (!this.memory) write(name, data, this.dir); }
  flush() {
    clearTimeout(this.timer);
    if (this.memory) { this.dirty.clear(); return; }
    const write = (n, d) => this.write(n, d);
    for (const d of this.dirty) {
      try {
        if (d === 'settings') write('settings.json', this.settings);
        else if (d === 'bookmarks') { write('bookmarks.json', this.bookmarks); write('folders.json', this.folders); }
        else if (d === 'history') write('history.json', this.history);
      } catch { /* disk full or locked: try again next time */ }
    }
    this.dirty.clear();
  }

  // ---------- history ----------
  addHistory(url, title) {
    if (!url || /^(mica|chrome-extension|about|data|devtools):/.test(url)) return;
    const i = this.history.findIndex(h => h.url === url);
    let visits = 1;
    if (i >= 0) { const e = this.history[i]; visits = (e.visits || 1) + 1; if (!title) title = e.title; this.history.splice(i, 1); }
    this.history.unshift({ url, title: title || '', t: Date.now(), visits });
    if (this.history.length > 3000) this.history.length = 3000;
    this.mark('history');
  }
  updateHistoryTitle(url, title) {
    const h = this.history.find(x => x.url === url);
    if (h && title && h.title !== title) { h.title = title; this.mark('history'); }
  }

  // ---------- bookmarks ----------
  isBookmarked(url) { return !!url && this.bookmarks.some(b => b.url === url); }
  toggleBookmark(url, title) {
    const i = this.bookmarks.findIndex(b => b.url === url);
    if (i >= 0) { this.bookmarks.splice(i, 1); this.mark('bookmarks'); return false; }
    this.bookmarks.push({ url, title: title || url, t: Date.now() });
    this.mark('bookmarks');
    return true;
  }
}

function toList(v) { return Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : []; }

module.exports = { Store, Root, Dir, WallDir, read, write, dirFor, setSessionDir, defaults };
