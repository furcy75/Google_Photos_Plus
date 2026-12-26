<div align="center">

<img src="extension/icons/icon128.png" alt="Google Photos Plus" width="88" height="88" />

# Google Photos Plus

**Fast, minimalist photo-triage companion for Google Photos on Windows & Linux.**

[![Version](https://img.shields.io/badge/version-2.1.0-2563eb?style=flat-square)](CHANGELOG.md)
[![Manifest V3](https://img.shields.io/badge/Chrome%20Extension-Manifest%20V3-16a34a?style=flat-square)](extension/manifest.json)
[![Platforms](https://img.shields.io/badge/platforms-Windows%20%7C%20Linux-4f46e5?style=flat-square)](#installation-single-file-zero-dependencies)
[![Dependencies](https://img.shields.io/badge/dependencies-zero-0ea5e9?style=flat-square)](install.cmd)
[![License: MIT](https://img.shields.io/badge/license-MIT-64748b?style=flat-square)](LICENSE)

<p align="center">
  <a href="README.md"><img src="docs/flags/en.svg" width="20" height="14" alt="EN" /> <b>English</b></a> &nbsp;·&nbsp;
  <a href="README.fr.md"><img src="docs/flags/fr.svg" width="20" height="14" alt="FR" /> Français</a> &nbsp;·&nbsp;
  <a href="README.es.md"><img src="docs/flags/es.svg" width="20" height="14" alt="ES" /> Español</a> &nbsp;·&nbsp;
  <a href="README.de.md"><img src="docs/flags/de.svg" width="20" height="14" alt="DE" /> Deutsch</a> &nbsp;·&nbsp;
  <a href="README.it.md"><img src="docs/flags/it.svg" width="20" height="14" alt="IT" /> Italiano</a> &nbsp;·&nbsp;
  <a href="README.pt.md"><img src="docs/flags/pt.svg" width="20" height="14" alt="PT" /> Português</a>
</p>

</div>

---

## 🎯 Why Google Photos Plus?

Triaging thousands of photos in the standard Google Photos web interface is slow and frustrating:
- Every deletion requires confirming a repetitive modal popup.
- Closing your browser makes you lose track of **where you stopped sorting**.
- There is no native way to mark photos as **reviewed ("Verified")**, un-verify one, or **filter out already-reviewed photos**.
- Viewing a photo's **capture date** requires opening the side info drawer again and again.
- Since Google removed full-library access from the Google Photos API in 2025 (and never allowed third-party apps to delete library photos), standalone desktop clients can no longer manage your online library directly.

**Google Photos Plus** solves this cleanly by launching Google Photos in its own dedicated desktop window (`--app`) powered by your own Chrome/Chromium browser and a razor-light, 100% local Manifest V3 extension.

---

## ✨ Key Advantages

| Advantage | Details |
|---|---|
| ⚡ **Minimalist & Lag-Free** | Ultra-compact bottom bar (`Date · Prev / Delete / Next · ⚙️ / Minimize`) with zero heavy GPU blur and zero DOM thrashing. |
| 🔒 **100% Local & Private** | Runs entirely on your computer — zero external servers, zero analytics, zero credentials handled. Uses your existing Google session directly. |
| 🛡️ **Safe Deletions** | Always moves photos to **Google Photos Trash** (60-day recovery). Any permanent-deletion dialog is detected and **never** auto-confirmed. |
| 💻 **Windows & Linux, Zero Dependencies** | One single installer file ([`install.cmd`](install.cmd)) works natively on Windows 10/11 and Linux — **no Python, no Node.js** required. |
| ☁️ **Cross-Device Sync & JSON Backup** | Syncs your last sorting checkpoint across Windows & Linux via Chrome Sync, plus 1-click JSON export/import with smart merge. |

---

## 🛠️ Features & Configurable Options

### Compact Triage Controls (Always Out of Your Way)
- **📅 Photo Date Badge**: Displays the active photo's date/time directly in the slim bottom bar (with full label on hover).
- **🗑️ One-Click / One-Key Delete (`Del`, `S`, or `X`)**: Moves the photo straight to Google Photos Trash and advances to the next photo without repetitive confirmation popups.
- **◀ / ▶ Smooth Keyboard Navigation (`←`, `→`, `Space`)**: Never traps keyboard focus on buttons; `Space` still pauses/plays videos automatically.
- **✅ Bottom-Right Green "Verified" Banner (`V`)**: Turns vibrant green (`✓ Vérifié`) when verified. Click it (or press **`V`**) anytime to **validate or un-validate** the photo you are viewing.

### Everything Else Neatly Organized in `⚙️ Options`
All secondary tools and preferences live inside the **`⚙️`** panel (and remain available via keyboard shortcuts):
- **🔍 Unverified Photos Only Filter (`F`)**:
  - In the **Grid**: gently dims verified photos so unverified photos stand out immediately, plus a **`✨ Non vérifiée`** quick-open button.
  - In the **Photo Viewer**: `→` / `←` automatically skips already-verified photos.
- **🔖 Independent Bookmarks (`B`)**: Save up to 200 bookmarks with optional custom notes (e.g., *"To edit"*, *"Album"*), completely separate from your sorting checkpoint.
- **📍 Automatic Resume & Manual Stop (`M`)**: Automatically remembers the exact photo where you stopped, highlights it in the grid, keeps recent history, and supports a manual sorting stop.
- **💾 JSON Data Backup & Restore**: Export all data (verified photos, bookmarks, checkpoints, history, stats, settings) to a `.json` file and re-import anytime with **smart non-destructive merge** (default) or full replace.
- **🔄 Automatic Updates**: Checks GitHub Releases every 24 hours (toggleable in `⚙️ Options`), notifies you right inside Google Photos Plus when a new version is out, includes a dedicated Start/Applications Menu **Update** shortcut (`install.cmd --update`), and provides a 1-click **`↻ Reload`** button inside the extension.
- **🎛️ Toggleable Preferences**:
  - *Direct 1-click delete (no popup)*
  - *Auto-mark "Verified" when advancing (`→` / `Space`)*
  - *Unverified photos only filter (`F`)*
  - *Show photo date in the bar*
  - *Show bottom-right green "✓ Verified" banner*
  - *Show extra buttons in the bar (`🔍` `🔖` `📌` session counter)* — OFF by default to keep the bar ultra-compact

---

## 🚀 Installation (Single File, Zero Dependencies)

Requires **zero system dependencies** (no Python, no Node.js) — only **Google Chrome** (or Chromium, Brave, or Microsoft Edge, including Flatpak on Linux).

### Step 1 — Run `install.cmd`
- **Windows**: Double-click **`install.cmd`**.
- **Linux**: Open a terminal in this folder and run:
  ```sh
  sh install.cmd
  ```

What `install.cmd` does automatically:
1. **Copies the extension permanently** into your local app data folder (`%LOCALAPPDATA%\GooglePhotosPlus\extension` on Windows, `~/.local/share/google-photos-plus/extension` on Linux) — you can even move or delete the downloaded folder afterward.
2. **Creates native `Google Photos Plus` shortcuts** on your Desktop and Start Menu / Linux Applications Menu (direct browser `--app` launch).
3. **Copies the installed extension path to your clipboard** and opens `chrome://extensions/`.

### Step 2 — Load Once in Chrome (10 seconds)
> *For security reasons, Chrome blocks scripts from silently injecting local extensions — this one-time click is required by Chrome:*
1. Enable **Developer mode** (top-right of `chrome://extensions/`).
2. Click **Load unpacked** (top-left).
3. Press **`Ctrl+V`** in the folder picker (the permanent path is already copied!) and confirm.

---

## ▶️ Daily Use, Updating & Uninstalling

- **Launch**: Click **`Google Photos Plus`** on your Desktop or Start / Applications Menu.
- **Update (Automatic / 1-Click)**:
  - Google Photos Plus notifies you automatically whenever a new GitHub Release is published.
  - Run the **`Google Photos Plus - Update`** shortcut in your Start / Applications Menu (or `install.cmd --update` / `sh install.cmd --update`) to download and install the latest version automatically, then click **`↻ Reload`** inside Google Photos Plus (or restart Chrome). On Linux, launching the app also checks silently in the background every 24h.
- **Uninstall**:
  - Windows: `install.cmd --uninstall`
  - Linux: `sh install.cmd --uninstall`
  - Then remove **Google Photos Plus** from `chrome://extensions/`.

---

## ⌨️ Keyboard Shortcuts

| Key | Action |
|---|---|
| `→` or `Space` | Next photo *(auto-validates if enabled; `Space` pauses/plays videos)* |
| `←` | Previous photo *(never auto-validates)* |
| `Del`, `S`, or `X` | Move to Trash in 1 click |
| `V` | Validate / Un-validate current photo (**✓ Vérifié**) |
| `F` | Toggle **Unverified photos only** filter |
| `B` | Add / remove an independent **Bookmark** 🔖 |
| `M` | Set / clear **Manual sorting stop** 📌 |
| `H` | Minimize / restore the floating bar |
| `Esc` | Close the Options panel |

---

## 📁 Project Structure

```text
├── install.cmd           # Unified zero-dependency installer (Windows & Linux)
├── app.ico               # Windows application icon
├── extension/            # Chrome Manifest V3 extension (100% local)
│   ├── manifest.json
│   ├── content.js
│   ├── content.css
│   ├── popup.html
│   ├── popup.css
│   ├── popup.js
│   └── icons/
├── CHANGELOG.md
├── LICENSE               # MIT License
└── README*.md            # Documentation in 6 languages (EN, FR, ES, DE, IT, PT)
```

---

## 📄 License

Released under the [MIT License](LICENSE).
