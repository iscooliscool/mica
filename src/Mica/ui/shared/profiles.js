// Profile avatars and the "make / customize a profile" form, shared by the browser UI (chrome.js)
// and the profile picker page (pages/profiles.html).
'use strict';
const MicaProfiles = (() => {
  const G = {
    smile: '<circle cx="9" cy="10" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="10" r="1" fill="currentColor" stroke="none"/><path d="M8 14.2c1 1.5 2.4 2.2 4 2.2s3-.7 4-2.2"/>',
    cat: '<path d="M5 10V4.5l4 3h6l4-3V10c0 5-3 8.5-7 8.5S5 15 5 10z"/><circle cx="9.5" cy="11.5" r=".9" fill="currentColor" stroke="none"/><circle cx="14.5" cy="11.5" r=".9" fill="currentColor" stroke="none"/><path d="M11 14.5h2l-1 1z"/>',
    dog: '<path d="M7.5 6.5h9V13a4.5 4.5 0 0 1-9 0z"/><path d="M7.5 7 4.5 8.5l1 5 2-1M16.5 7l3 1.5-1 5-2-1"/><circle cx="12" cy="13.5" r="1" fill="currentColor" stroke="none"/><circle cx="10" cy="10.5" r=".8" fill="currentColor" stroke="none"/><circle cx="14" cy="10.5" r=".8" fill="currentColor" stroke="none"/>',
    star: '<path d="M12 4.2l2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 16.6l-4.8 2.5.9-5.4-3.9-3.8 5.4-.8z"/>',
    heart: '<path d="M12 19s-7-4.3-7-9.6A3.8 3.8 0 0 1 12 7.3a3.8 3.8 0 0 1 7 2.1C19 14.7 12 19 12 19z"/>',
    leaf: '<path d="M5.5 18.5c0-7.5 4.8-12.4 13-13.5-.9 8.4-5.7 13.2-13 13.5z"/><path d="M5.5 18.5 13 11"/>',
    rocket: '<path d="M12 3.5c2.9 2 4.8 5.3 4.8 8.7L15 15H9l-1.8-2.8c0-3.4 1.9-6.7 4.8-8.7z"/><circle cx="12" cy="10" r="1.6"/><path d="M9.3 15 7.5 19l3-1.2M14.7 15l1.8 4-3-1.2"/>',
    music: '<path d="M9.5 16.5V6.5l9-2v10"/><circle cx="7.5" cy="16.5" r="2"/><circle cx="16.5" cy="14.5" r="2"/>',
    game: '<rect x="3.5" y="8" width="17" height="9" rx="4.5"/><path d="M8 10.8v3.4M6.3 12.5h3.4"/><circle cx="15.2" cy="11.4" r=".9" fill="currentColor" stroke="none"/><circle cx="17" cy="13.5" r=".9" fill="currentColor" stroke="none"/>',
    book: '<path d="M5.5 5.6A1.6 1.6 0 0 1 7.1 4h11.4v13.5H7.1a1.6 1.6 0 0 0-1.6 1.6z"/><path d="M5.5 19.1a1.6 1.6 0 0 0 1.6 1.4h11.4"/>',
    briefcase: '<rect x="4" y="8" width="16" height="11" rx="2"/><path d="M9 8V6.2a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1V8M4 13h16"/>',
    home: '<path d="M4.5 11 12 5l7.5 6v8a1 1 0 0 1-1 1H15v-5H9v5H5.5a1 1 0 0 1-1-1z"/>',
    coffee: '<path d="M5 9.5h11v4.5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16M8.5 4v2.5M11.5 4v2.5M14.5 4v2.5"/>',
    sun: '<circle cx="12" cy="12" r="3.6"/><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6 18 18M6 18l1.4-1.4M16.6 7.4 18 6"/>',
    moon: '<path d="M18.5 14.6A7.2 7.2 0 0 1 9.4 5.5a7.2 7.2 0 1 0 9.1 9.1z"/>',
    guest: '<circle cx="12" cy="9.2" r="3.4"/><path d="M5.8 19c1.2-3.2 3.5-4.8 6.2-4.8s5 1.6 6.2 4.8"/>',
  };
  const NAMES = { letter: 'First letter', smile: 'Smile', cat: 'Cat', dog: 'Dog', star: 'Star', heart: 'Heart', leaf: 'Leaf', rocket: 'Rocket', music: 'Music', game: 'Games', book: 'Book', briefcase: 'Work', home: 'Home', coffee: 'Coffee', sun: 'Sun', moon: 'Moon' };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const initial = name => { const s = String(name || '').trim(); return s ? [...s][0].toUpperCase() : '?'; };

  // <span class="pf-av"> filled with the profile color, showing the first letter or a little picture
  function avatar(p, size, extraClass) {
    css();
    p = p || {};
    const sz = size || 28;
    const style = 'width:' + sz + 'px;height:' + sz + 'px;background:' + esc(p.color || '#64748b') + ';font-size:' + Math.round(sz * 0.46) + 'px';
    const inner = (!p.avatar || p.avatar === 'letter') ? esc(initial(p.name))
      : '<svg viewBox="0 0 24 24" width="' + Math.round(sz * 0.66) + '" height="' + Math.round(sz * 0.66) + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (G[p.avatar] || G.guest) + '</svg>';
    return '<span class="pf-av ' + (extraClass || '') + '" style="' + style + '" aria-hidden="true">' + inner + '</span>';
  }

  let cssDone = false;
  function css() {
    if (cssDone || typeof document === 'undefined' || !document.head) return; cssDone = true;
    const s = document.createElement('style');
    s.textContent = `
      .pf-av { display: inline-grid; place-items: center; flex: none; border-radius: 50%; color: #fff; font-weight: 650; line-height: 1; box-shadow: inset 0 0 0 1px rgba(0,0,0,.06); user-select: none; }
      .pf-form { display: grid; gap: 18px; }
      .pf-preview { display: flex; align-items: center; gap: 14px; }
      .pf-preview .pf-av { box-shadow: 0 6px 18px rgba(0,0,0,.18); }
      .pf-name { flex: 1; height: 40px; padding: 0 12px; border-radius: 10px; border: 1px solid var(--line, rgba(0,0,0,.15)); background: var(--surface2, rgba(127,127,127,.08)); color: inherit; font: inherit; font-size: 15px; outline: none; }
      .pf-name:focus { border-color: var(--accent, #6b7cf6); box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent, #6b7cf6) 25%, transparent); }
      .pf-label { font-size: 11.5px; font-weight: 700; letter-spacing: .05em; text-transform: uppercase; color: var(--dim, #6b7280); margin-bottom: 8px; }
      .pf-colors { display: flex; flex-wrap: wrap; gap: 6px; }
      .pf-color { width: 27px; height: 27px; border-radius: 50%; border: 0; cursor: pointer; padding: 0; outline: none; transition: transform .12s; }
      .pf-color:hover { transform: scale(1.08); }
      .pf-color.on { box-shadow: 0 0 0 2px var(--bg, #fff), 0 0 0 4px currentColor; }
      .pf-avatars { display: grid; grid-template-columns: repeat(8, 1fr); gap: 8px; }
      .pf-pick { border: 0; background: none; padding: 3px; border-radius: 50%; cursor: pointer; display: grid; place-items: center; outline: none; }
      .pf-pick .pf-av { transition: transform .12s; }
      .pf-pick:hover .pf-av { transform: scale(1.07); }
      .pf-pick.on { box-shadow: 0 0 0 2px var(--accent, #6b7cf6); }
      .pf-check { display: flex; align-items: center; gap: 10px; font-size: 13.5px; cursor: pointer; }
      .pf-check input { width: 16px; height: 16px; accent-color: var(--accent, #6b7cf6); }
    `;
    document.head.appendChild(s);
  }

  // The form for a new profile or "Customize profile". Returns { el, value() }.
  // o: { name, color, avatar, colors, avatars, canShortcut, shortcutDefault }
  function form(o) {
    css();
    const st = { name: o.name || '', color: o.color || o.colors[0], avatar: o.avatar || 'letter' };
    const el = document.createElement('div');
    el.className = 'pf-form';
    el.innerHTML =
      '<div class="pf-preview"><span class="pf-big"></span><input class="pf-name" maxlength="40" spellcheck="false" placeholder="Name, like Work or School"></div>' +
      '<div><div class="pf-label">Color</div><div class="pf-colors">' + o.colors.map(c => '<button type="button" class="pf-color" data-c="' + c + '" title="' + c + '" style="background:' + c + ';color:' + c + '"></button>').join('') + '</div></div>' +
      '<div><div class="pf-label">Picture</div><div class="pf-avatars"></div></div>' +
      (o.canShortcut ? '<label class="pf-check"><input type="checkbox" class="pf-sc"' + (o.shortcutDefault ? ' checked' : '') + '>Add a desktop shortcut for this profile</label>' : '');
    const nameEl = el.querySelector('.pf-name');
    nameEl.value = st.name;
    const draw = () => {
      el.querySelector('.pf-big').innerHTML = avatar({ name: st.name || 'P', color: st.color, avatar: st.avatar }, 56);
      el.querySelectorAll('.pf-color').forEach(b => b.classList.toggle('on', b.dataset.c === st.color));
      el.querySelector('.pf-avatars').innerHTML = o.avatars.map(a => '<button type="button" class="pf-pick' + (a === st.avatar ? ' on' : '') + '" data-a="' + a + '" title="' + esc(NAMES[a] || a) + '">' + avatar({ name: st.name || 'P', color: st.color, avatar: a }, 34) + '</button>').join('');
    };
    nameEl.addEventListener('input', () => { st.name = nameEl.value; draw(); });
    el.addEventListener('click', e => {
      const c = e.target.closest('.pf-color'); if (c) { st.color = c.dataset.c; draw(); return; }
      const a = e.target.closest('.pf-pick'); if (a) { st.avatar = a.dataset.a; draw(); }
    });
    draw();
    return {
      el, focus: () => { nameEl.focus(); nameEl.select(); },
      value: () => ({ name: nameEl.value.trim(), color: st.color, avatar: st.avatar, shortcut: !!(el.querySelector('.pf-sc') || {}).checked }),
    };
  }

  function statsText(s) {
    const n = (k, one, many) => (s[k] || 0) + ' ' + ((s[k] || 0) === 1 ? one : many);
    return [n('bookmarks', 'bookmark', 'bookmarks'), n('history', 'history item', 'history items'), n('passwords', 'saved password', 'saved passwords'), n('extensions', 'extension', 'extensions')];
  }

  return { avatar, form, css, statsText, initial };
})();
if (typeof window !== 'undefined') window.MicaProfiles = MicaProfiles;
