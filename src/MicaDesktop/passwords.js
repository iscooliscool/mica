// Mica's password vault on macOS and Linux (same behavior as Passwords.cs on Windows).
// passwords.dat is encrypted with Electron safeStorage: the macOS Keychain, or the Linux desktop's
// keyring (GNOME Keyring / KWallet). Logins are matched to the exact origin they were saved on.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { safeStorage, systemPreferences, dialog } = require('electron');

// Windows: decrypt a vault written by the old Mica for Windows (DPAPI + passwords.key entropy),
// using the built-in PowerShell so nothing extra ships with Mica.
function fromOldWindowsVault(file) {
  try {
    const key = path.join(path.dirname(file), 'passwords.key');
    if (!fs.existsSync(key)) return null;
    const ps = "$ErrorActionPreference='Stop';Add-Type -AssemblyName System.Security;" +
      "$b=[IO.File]::ReadAllBytes($env:MICA_PW_FILE);$e=[IO.File]::ReadAllBytes($env:MICA_PW_KEY);" +
      "$p=[Security.Cryptography.ProtectedData]::Unprotect($b,$e,[Security.Cryptography.DataProtectionScope]::CurrentUser);" +
      "[Convert]::ToBase64String($p)";
    const out = require('child_process').execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps],
      { env: Object.assign({}, process.env, { MICA_PW_FILE: file, MICA_PW_KEY: key }), windowsHide: true, timeout: 20000 }).toString().trim();
    return JSON.parse(Buffer.from(out, 'base64').toString('utf8'));
  } catch { return null; }
}

// On Linux without a keyring (GNOME Keyring / KWallet), Electron falls back to a fixed built-in key,
// which isn't real protection — refuse instead of pretending.
function secure() {
  if (!safeStorage.isEncryptionAvailable()) return false;
  if (process.platform === 'linux') {
    try { if (safeStorage.getSelectedStorageBackend() === 'basic_text') return false; } catch { }
  }
  return true;
}

function originOf(url) {
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
    return u.protocol + '//' + u.host.toLowerCase();
  } catch { return null; }
}
function hostOf(origin) { try { return new URL(origin).hostname; } catch { return origin; } }

function parseCsv(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); cell = ''; if (row.length > 1 || row[0]) rows.push(row); row = []; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
// One vault per profile: <profile folder>/passwords.dat
function Vault(dir) {
  const FILE = path.join(dir, 'passwords.dat');
  let logins = null, never = null;

  function load() {
    if (logins) return;
    logins = []; never = new Set();
    try {
      if (!fs.existsSync(FILE)) return;
      const raw = fs.readFileSync(FILE);
      let d;
      try { d = JSON.parse(safeStorage.decryptString(raw)); }
      catch (e) {
        // a vault from Mica for Windows 1.3–1.4 (encrypted for the Windows account): move it over once
        const old = process.platform === 'win32' ? fromOldWindowsVault(FILE) : null;
        if (!old) throw e;
        d = old;
        fs.copyFileSync(FILE, FILE + '.old');
        logins = []; never = new Set();
        for (const o of d.logins || []) logins.push({ id: o.id || crypto.randomUUID(), origin: o.origin || '', user: o.user || '', pass: o.pass || '', created: o.created || 0, used: o.used || 0 });
        for (const x of d.never || []) never.add(x);
        try { save(); fs.rmSync(path.join(path.dirname(FILE), 'passwords.key'), { force: true }); fs.rmSync(FILE + '.old', { force: true }); } catch { }
        return;
      }
      for (const o of d.logins || []) logins.push({ id: o.id || crypto.randomUUID(), origin: o.origin || '', user: o.user || '', pass: o.pass || '', created: o.created || 0, used: o.used || 0 });
      for (const s of d.never || []) never.add(s);
    } catch {
      // can't decrypt (another user/PC, or the keyring is locked): keep the file, start empty in memory
      try { fs.copyFileSync(FILE, FILE + '.unreadable'); } catch { }
    }
  }

  function save() {
    if (!secure()) throw new Error("Your system's keyring isn't available, so Mica won't store passwords (they wouldn't be safe).");
    const data = JSON.stringify({ v: 1, logins, never: [...never] });
    const tmp = FILE + '.tmp';
    fs.writeFileSync(tmp, safeStorage.encryptString(data), { mode: 0o600 });
    fs.renameSync(tmp, FILE);
  }

  function forOrigin(origin) { load(); return origin ? logins.filter(l => l.origin === origin).sort((a, b) => b.used - a.used) : []; }
  function all() { load(); return logins.slice().sort((a, b) => hostOf(a.origin).localeCompare(hostOf(b.origin)) || a.user.localeCompare(b.user)); }
  function get(id) { load(); return logins.find(l => l.id === id); }
  function isNever(origin) { load(); return !!origin && never.has(origin); }
  function neverList() { load(); return [...never].sort(); }
  function check(origin, user, pass) { load(); const s = logins.find(l => l.origin === origin && l.user === user); return !s ? 'new' : s.pass === pass ? 'same' : 'update'; }
  function upsert(origin, user, pass) {
    load();
    const l = logins.find(x => x.origin === origin && x.user === user);
    if (l) { l.pass = pass; l.used = Date.now(); } else logins.push({ id: crypto.randomUUID(), origin, user: user || '', pass, created: Date.now(), used: Date.now() });
    save();
  }
  function edit(id, user, pass) { const l = get(id); if (!l) return; if (user != null) l.user = user; if (pass) l.pass = pass; save(); }
  function touch(id) { const l = get(id); if (l) { l.used = Date.now(); try { save(); } catch { } } }
  function remove(id) { load(); logins = logins.filter(l => l.id !== id); save(); }
  function addNever(origin) { load(); never.add(origin); save(); }
  function removeNever(origin) { load(); never.delete(origin); save(); }

  function importCsv(file) {
    load();
    const rows = parseCsv(fs.readFileSync(file, 'utf8').replace(/^﻿/, ''));
    if (!rows.length) return 0;
    const head = rows[0].map(h => h.trim().toLowerCase());
    const iu = head.indexOf('url'), iuser = head.indexOf('username'), ip = head.indexOf('password');
    if (iu < 0 || ip < 0) throw new Error("This isn't a passwords CSV file (it needs url and password columns).");
    let n = 0;
    for (const r of rows.slice(1)) {
      const origin = originOf(r[iu] || ''), pass = r[ip];
      if (!origin || !pass) continue;
      const user = iuser >= 0 ? r[iuser] || '' : '';
      if (check(origin, user, pass) === 'same') continue;
      const l = logins.find(x => x.origin === origin && x.user === user);
      if (l) l.pass = pass; else logins.push({ id: crypto.randomUUID(), origin, user, pass, created: Date.now(), used: 0 });
      n++;
    }
    save();
    return n;
  }
  function exportCsv(file) {
    const csv = s => '"' + String(s || '').replace(/"/g, '""') + '"';
    const lines = ['name,url,username,password,note'];
    for (const l of all()) lines.push([csv(hostOf(l.origin)), csv(l.origin + '/'), csv(l.user), csv(l.pass), ''].join(','));
    fs.writeFileSync(file, lines.join('\r\n') + '\r\n', { mode: 0o600 });
  }


  return { secure, originOf, hostOf, verifyUser, forOrigin, all, get, isNever, neverList, check, upsert, edit, touch, remove, addNever, removeNever, importCsv, exportCsv };
}

// Prove it's the person at the computer before showing, copying or exporting a password.
async function verifyUser(win, why) {
  if (process.platform === 'darwin') {
    try {
      if (systemPreferences.canPromptTouchID()) { await systemPreferences.promptTouchID('Mica wants to ' + why); return true; }
    } catch { return false; }
  }
  if (process.platform === 'win32') {
    const r = await windowsPasswordPrompt(win, 'Mica wants to ' + why + '. Enter your password to allow this.');
    if (r !== null) return r;
  }
  // No Touch ID (or Linux, which has no standard "confirm it's you" prompt): ask clearly.
  const r = await dialog.showMessageBox(win, {
    type: 'warning', buttons: ['Cancel', 'Continue'], defaultId: 0, cancelId: 0,
    message: 'Mica wants to ' + why + '.', detail: 'Only continue if this is your computer and no one is watching your screen.',
  });
  return r.response === 1;
}

// Windows: the system's own sign-in prompt for the current account, checked with LogonUser.
// true = verified, false = cancelled or wrong 3 times, null = the prompt couldn't be shown.
const WIN_AUTH = `
using System; using System.Runtime.InteropServices; using System.Text;
public static class MicaAuth {
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
  struct CREDUI_INFO { public int cbSize; public IntPtr hwndParent; public string pszMessageText; public string pszCaptionText; public IntPtr hbmBanner; }
  [DllImport("credui.dll", CharSet = CharSet.Unicode)] static extern int CredUIPromptForWindowsCredentials(ref CREDUI_INFO info, int authError, ref uint authPackage, IntPtr inBuf, uint inSize, out IntPtr outBuf, out uint outSize, ref bool save, int flags);
  [DllImport("credui.dll", CharSet = CharSet.Unicode)] static extern bool CredUnPackAuthenticationBuffer(int flags, IntPtr buf, uint size, StringBuilder user, ref int userLen, StringBuilder domain, ref int domainLen, StringBuilder pass, ref int passLen);
  [DllImport("ole32.dll")] static extern void CoTaskMemFree(IntPtr p);
  [DllImport("advapi32.dll", CharSet = CharSet.Unicode, SetLastError = true)] static extern bool LogonUser(string user, string domain, string pass, int type, int provider, out IntPtr token);
  [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);
  public static string Ask(long owner, string message) {
    int error = 0;
    for (int attempt = 0; attempt < 3; attempt++) {
      var info = new CREDUI_INFO { cbSize = Marshal.SizeOf(typeof(CREDUI_INFO)), hwndParent = new IntPtr(owner), pszCaptionText = "Mica", pszMessageText = message };
      uint pkg = 0; bool save = false; IntPtr buf; uint size;
      if (CredUIPromptForWindowsCredentials(ref info, error, ref pkg, IntPtr.Zero, 0, out buf, out size, ref save, 0x200) != 0) return "no";
      var u = new StringBuilder(256); var d = new StringBuilder(256); var p = new StringBuilder(256);
      int ul = 256, dl = 256, pl = 256;
      bool ok1 = CredUnPackAuthenticationBuffer(1, buf, size, u, ref ul, d, ref dl, p, ref pl) || CredUnPackAuthenticationBuffer(0, buf, size, u, ref ul, d, ref dl, p, ref pl);
      for (int i = 0; i < size; i++) Marshal.WriteByte(buf, i, 0);
      CoTaskMemFree(buf);
      if (!ok1) return "no";
      string user = u.ToString(), domain = d.ToString();
      if (domain.Length == 0 && user.IndexOf((char)92) >= 0) { var parts = user.Split((char)92); domain = parts[0]; user = parts[1]; }
      IntPtr token;
      bool ok = LogonUser(user, domain.Length == 0 ? "." : domain, p.ToString(), 2, 0, out token);
      p.Clear();
      if (ok) { CloseHandle(token); return "yes"; }
      error = Marshal.GetLastWin32Error();
    }
    return "no";
  }
}`;
function windowsPasswordPrompt(win, message) {
  return new Promise(resolve => {
    let hwnd = 0;
    try { const b = win.getNativeWindowHandle(); hwnd = b.length >= 8 ? Number(b.readBigUInt64LE(0)) : b.readUInt32LE(0); } catch { }
    const ps = "$ErrorActionPreference='Stop';Add-Type -TypeDefinition $env:MICA_AUTH_SRC;[MicaAuth]::Ask([long]$env:MICA_AUTH_HWND,$env:MICA_AUTH_MSG)";
    require('child_process').execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], {
      env: Object.assign({}, process.env, { MICA_AUTH_SRC: WIN_AUTH, MICA_AUTH_HWND: String(hwnd), MICA_AUTH_MSG: message }), windowsHide: true, timeout: 300000,
    }, (err, out) => {
      const v = String(out || '').trim();
      resolve(v === 'yes' ? true : v === 'no' ? false : null);
    });
  });
}

module.exports = { Vault, secure, originOf, hostOf, verifyUser };
