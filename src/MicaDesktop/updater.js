// Checks GitHub Releases for a newer Mica and picks the download for this system
// (Windows: the installer; macOS: .dmg for this chip; Linux: .AppImage, or .deb if Mica was installed from one).
const Repo = 'iscooliscool/mica';
const RepoUrl = 'https://github.com/' + Repo;

function newer(a, b) {
  const pa = String(a).split('.').map(Number), pb = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) { if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0); }
  return false;
}

function pick(assets) {
  const names = assets.map(a => a.name);
  const find = re => assets.find(a => re.test(a.name));
  if (process.platform === 'darwin') {
    const arm = process.arch === 'arm64';
    return find(arm ? /mac-arm64\.dmg$/i : /mac-x64\.dmg$/i) || find(/mac.*\.dmg$/i);
  }
  if (process.platform === 'linux') {
    if (!process.env.APPIMAGE) { const deb = find(/linux.*amd64\.deb$|linux.*x64\.deb$/i); if (deb) return deb; }
    return find(/linux.*\.AppImage$/i);
  }
  if (process.platform === 'win32') {
    // a 32-bit Mica stays 32-bit
    return process.arch === 'ia32' ? find(/Setup-32bit\.exe$/i) || find(/Setup\.exe$/i) : find(/Setup\.exe$/i);
  }
  return null;
}

// Windows: download the installer and run it; it closes Mica, updates it and opens it again.
async function installWindows(url, onProgress) {
  const fs = require('fs'), path = require('path'), os = require('os');
  const r = await fetch(url, { headers: { 'User-Agent': 'Mica' } });
  if (!r.ok || !r.body) throw new Error('Download failed');
  const total = Number(r.headers.get('content-length')) || 0;
  const file = path.join(os.tmpdir(), 'Mica-Setup-' + Date.now() + '.exe');
  const out = fs.createWriteStream(file);
  let got = 0, lastPct = -1;
  for await (const chunk of r.body) {
    out.write(chunk); got += chunk.length;
    const pct = total ? Math.floor(got * 100 / total) : 0;
    if (pct !== lastPct) { lastPct = pct; if (onProgress) onProgress(pct); }
  }
  await new Promise((res, rej) => out.end(e => e ? rej(e) : res()));
  require('child_process').spawn(file, ['--updated'], { detached: true, stdio: 'ignore' }).unref();
}

async function check(current) {
  try {
    const r = await fetch('https://api.github.com/repos/' + Repo + '/releases/latest', { headers: { 'User-Agent': 'Mica' } });
    if (!r.ok) return null;
    const d = await r.json();
    const tag = String(d.tag_name || '').replace(/^v/, '');
    if (!tag || !newer(tag, current)) return null;
    const a = pick(d.assets || []);
    return { version: tag, url: a ? a.browser_download_url : null, page: d.html_url || RepoUrl + '/releases' };
  } catch { return null; }
}

module.exports = { check, RepoUrl, newer, installWindows };
