# Changelog

All notable changes to **Google Photos Plus** are documented in this file.

## [2.0.0] - 2026-12-26
### Changed
- **Ultra-compact triage bar**: streamlined floating bottom controls (`Date · Prev / 1-Click Delete / Next · ⚙️ Options / Minimize`) for an unobstructed photo-viewing experience.
- **All secondary controls moved into `⚙️ Options`**: unverified filter, independent bookmarks, manual sorting stop, session stats, backup/restore, and layout toggles (including optional toggle to show extra buttons on the bar).
- **Focused verification workflow**: kept per-photo verification while viewing (auto-verify on Next + 1-click validate / un-validate via the bottom-right green `✓ Vérifié` banner or `V`).
- **Compact Grid card**: slimmer resume & filter card in the Google Photos grid.

### Removed
- Removed GPS detection & batch GPS scanner to keep the extension ultra-light and fast.
- Removed batch verification controls in favor of clean per-photo review.

## [1.4.0] - 2026-12-06
### Added
- **Zero-dependency unified installer (`install.cmd`)** for both Windows and Linux (no Python or Node.js required; direct `--app` shortcuts without VBScript).
- **JSON Data Backup & Restore** with smart non-destructive merge (or full replace) across photo panel, grid card, and extension popup.
- Multilingual README documentation in 6 languages (EN, FR, ES, DE, IT, PT).

## [1.2.0] - 2026-12-03
### Added
- Bottom-right green **`✓ Vérifié`** status banner and **Unverified photos only** filter (`F`).
- Keyboard shortcut **`S`** for 1-click deletion alongside `Del` and `X`.
- Cross-device checkpoint synchronization via `chrome.storage.sync`.

## [1.0.0] - 2026-12-03
### Added
- Initial release: dedicated app launcher, 1-click deletion to Google Photos Trash, smooth arrow-key navigation, photo capture date badge, and automatic resume checkpoint.
