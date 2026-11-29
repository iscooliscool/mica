<p align="center">
  <img src="assets/mica-256.png" width="128" alt="Mica logo">
</p>

<h1 align="center">Mica</h1>
<p align="center"><b>A fast, light, good-looking browser built to run smoothly on old laptops.</b><br>
Chromium engine · themes you can make your own · free built-in AI · no account, no ads.</p>

<p align="center">
  <a href="https://iscooliscool.github.io/mica/"><b>⬇ Download for Windows, Mac or Linux</b></a>
</p>

![Mica with side tabs, split screen and the AI panel](docs/screenshot-split.png)

## Why Mica

Most browsers assume you have plenty of memory. Mica is designed for PCs with **2–4 GB of RAM**:

- **Sleeping tabs.** Tabs you aren't using are put to sleep after a few minutes and use *zero* memory until you click them. The welcome tour recommends a timer based on your PC.
- **Restored tabs stay asleep.** Open Mica with 20 tabs from last time and only the one you're looking at loads.
- **Potato mode.** Uses Chromium's low-memory mode, fewer background processes, and turns off blur and animations. Mica offers it automatically on slower PCs.
- **Profiles.** Separate bookmarks, history, passwords, extensions, theme and sign-ins for work, school or everyone who shares the computer, plus Guest mode.
- **Memory meter.** See exactly how much memory Mica is using, and put background tabs to sleep with one click.

## Features

| | |
|---|---|
| 🎨 **Themes** | Clean, Graphite, Midnight Sky, Liquid Glass, Dark Glow, Daylight and Retro, any accent color, or build your own (colors, roundness, glass blur, spacing, font). |
| 🗂 **Tabs your way** | Tabs on top or down the side. Drag to reorder, right-click for more. |
| ✦ **Free AI helper** | Optional side panel with **Duck.ai** (Claude, GPT-4o mini, Llama and more) or **ChatGPT**. No login, no cost. Summarize the page, or highlight text → right-click → *Ask Mica AI*. Off by default; uses no memory when closed. |
| 🕶 **Private windows** | `Ctrl+Shift+N`. Nothing is saved, and everything is wiped when you close the window. |
| ◫ **Split screen** | Two sites side by side, with a draggable divider. |
| 📷 **Screenshots** | Visible area or the full page, saved and copied to the clipboard. |
| ⧉ **Picture-in-picture** | A small *Pop out* button appears at the top of videos. |
| 🛠 **Inspect** | Chromium developer tools docked in a side panel: `F12`, `Ctrl+Shift+I`, or right-click → Inspect. |
| 🧩 **Extensions** | Install from the Chrome Web Store (*Add to Mica*), or bring yours over from Chrome, Brave, Vivaldi, Opera or Chromium. Their icons sit next to the address bar: click for the popup, or open ChatGPT, Claude and other side-panel extensions in a panel beside the page. |
| 🏠 **New tab page** | Clock, weather (no account needed), shortcuts, your own wallpaper. |
| ⭐ **Bookmarks & history** | A bookmarks bar with folders, and one-click import of bookmarks, history and extensions from Chrome, Brave, Vivaldi, Opera or Chromium (any profile). |
| 🧭 **Welcome tour** | Pick your look, layout and speed settings, then a quick guided tour of the real buttons. |
| ⬇️ **Downloads** | A download button appears in the toolbar when you download something, with live progress, pause/resume and a full history page (`Ctrl+J`). |
| 🔎 **Mica-made menus** | The right-click menu, find bar (`Ctrl+F`) and site permission prompts are Mica's own, matching your theme. |
| 👤 **Profiles** | Click your picture next to the menu: switch profiles, add one (name, color, picture, desktop shortcut), open a Guest window, or manage them all on the *Who's using Mica?* page. Turn on *Show on startup* to pick a profile every time. |
| 🔄 **Updates** | Checks GitHub Releases and asks before updating, or turn on *Update automatically*. |

<p>
  <img src="docs/screenshot-welcome.png" width="49%" alt="Welcome tour">
  <img src="docs/screenshot-private.png" width="49%" alt="Private window">
</p>

## Requirements

- **Windows:** 64-bit Windows 10 or 11 (ARM PCs run it too). No admin rights needed: Mica installs just for you. Updating from Mica 1.4 or older keeps your bookmarks, history, settings, passwords and extensions.
- **Mac:** macOS 12 or newer, Apple silicon (`mac-arm64.dmg`) or Intel (`mac-x64.dmg`). Mica isn't notarized yet, so the first time, right-click Mica in Applications → **Open**.
- **Linux:** any 64-bit desktop. The `.AppImage` runs on most distros (`chmod +x` it, then open it); the `.deb` installs on Ubuntu, Debian and Mint. Saved passwords need your desktop's keyring (GNOME Keyring or KWallet).

On Mac and Linux, use `Cmd`/`Ctrl` for the shortcuts below.

## Keyboard shortcuts

| Action | Keys |
|---|---|
| New tab / close tab | `Ctrl+T` / `Ctrl+W` |
| Reopen closed tab | `Ctrl+Shift+T` |
| Private window | `Ctrl+Shift+N` |
| Next / previous tab | `Ctrl+Tab` / `Ctrl+Shift+Tab` |
| Address bar | `Ctrl+L` |
| Bookmark page | `Ctrl+D` |
| Find on page | `Ctrl+F` |
| History / bookmarks / downloads | `Ctrl+H` / `Ctrl+Shift+O` / `Ctrl+J` |
| AI helper | `Ctrl+Shift+A` |
| Screenshot | `Ctrl+Shift+S` |
| Full screen | `F11` |
| Inspect | `F12` |
| Settings | `Ctrl+,` |

## Building from source

Mica is one app for Windows, macOS and Linux: an Electron (Chromium) host in `src/MicaDesktop/` running the interface in `src/Mica/ui/`. You need [Node.js](https://nodejs.org) 22.

```sh
cd src/MicaDesktop
npm ci
npm start                       # run Mica
npx electron-builder --win      # or --mac / --linux: installers in dist/
```

How it's put together:

- `src/MicaDesktop/window.js`: one Mica window (the interface view plus one view per awake tab), tabs, menus, downloads, extensions, passwords.
- `src/MicaDesktop/profiles.js`: profiles (each has its own folder and browser session) and Guest windows.
- `src/Mica/ui/chrome.*`: the browser interface (tabs, toolbar, menus, profile menu, welcome tour) as plain HTML/CSS/JS.
- `src/Mica/ui/pages/`: Mica's own pages: new tab, settings, history, bookmarks, downloads, passwords, extensions and the profile picker.
- `src/Mica/ui/shared/themes.js`: every theme is a set of CSS variables, shared by the interface and the pages.
- `.github/workflows/desktop.yml`: builds and smoke-tests the Windows, Mac and Linux versions, and attaches them to each release.

Tip: set `MICA_DATA` to a folder to use a separate profile (handy for testing, or a portable USB setup).

## Privacy

Mica has no account, no telemetry and no ads. It talks to: the sites you visit; your chosen search engine; Open-Meteo for weather (only if you set a city); DuckDuckGo's icon service for shortcut icons; GitHub to check for updates (can be turned off); and Duck.ai or ChatGPT only when you open the AI panel. Tracking prevention is on by default.

## Code signing policy

Free code signing provided by [SignPath.io](https://about.signpath.io), certificate by [SignPath Foundation](https://signpath.org).

- **Committers and reviewers:** [iscooliscool](https://github.com/iscooliscool)
- **Approvers:** [iscooliscool](https://github.com/iscooliscool)

Privacy: Mica's network use is described in [Privacy](#privacy) above. Mica has no telemetry or ads; it contacts other systems (your search engine, weather, update checks, the AI panel) only as described there, and update checks can be turned off.

## License

[MIT](LICENSE)
