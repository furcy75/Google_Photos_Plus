<div align="center">

<img src="extension/icons/icon128.png" alt="Google Photos Plus" width="88" height="88" />

# Google Photos Plus

**Minimalistisches, ultraschnelles Sortier-Tool für Google Fotos unter Windows & Linux.**

[![Version](https://img.shields.io/badge/version-2.2.0-2563eb?style=flat-square)](CHANGELOG.md)
[![Manifest V3](https://img.shields.io/badge/Chrome%20Extension-Manifest%20V3-16a34a?style=flat-square)](extension/manifest.json)
[![Platforms](https://img.shields.io/badge/platforms-Windows%20%7C%20Linux-4f46e5?style=flat-square)](#installation-eine-datei-ohne-abhängigkeiten)
[![License: MIT](https://img.shields.io/badge/license-MIT-64748b?style=flat-square)](LICENSE)

<p align="center">
  <a href="README.md"><img src="docs/flags/en.svg" width="20" height="14" alt="EN" /> English</a> &nbsp;·&nbsp;
  <a href="README.fr.md"><img src="docs/flags/fr.svg" width="20" height="14" alt="FR" /> Français</a> &nbsp;·&nbsp;
  <a href="README.es.md"><img src="docs/flags/es.svg" width="20" height="14" alt="ES" /> Español</a> &nbsp;·&nbsp;
  <a href="README.de.md"><img src="docs/flags/de.svg" width="20" height="14" alt="DE" /> <b>Deutsch</b></a> &nbsp;·&nbsp;
  <a href="README.it.md"><img src="docs/flags/it.svg" width="20" height="14" alt="IT" /> Italiano</a> &nbsp;·&nbsp;
  <a href="README.pt.md"><img src="docs/flags/pt.svg" width="20" height="14" alt="PT" /> Português</a>
</p>

</div>

---

## 🎯 Warum Google Photos Plus?

Tausende Fotos in Google Fotos zu sortieren ist im Browser mühsam: jeder Löschvorgang fragt nach Bestätigung, beim Schließen geht der letzte Stand verloren, es gibt keine Markierung für geprüfte Fotos und keinen Filter für ungeprüfte Bilder — und seit 2025 erlaubt die Google-Fotos-API keinen vollständigen Bibliothekszugriff mehr.

**Google Photos Plus** startet Google Fotos in einem dedizierten App-Fenster (`--app`) mit einer federleichten, 100 % lokalen Manifest-V3-Erweiterung.

---

## ✨ Wichtige Vorteile

- **⚡ Minimalistisch & ruckelfrei**: ultrakompakte Leiste (`Datum · Zurück / Löschen / Weiter · ⚙️ / Minimieren`), ohne schwere GPU-Effekte.
- **🔒 100 % lokal & privat**: keine externen Server, kein Tracking, nutzt direkt deine bestehende Google-Sitzung.
- **🛡️ Sicher löschen**: verschiebt immer in den **Google-Fotos-Papierkorb** (60 Tage) und bestätigt endgültiges Löschen niemals automatisch.
- **💻 Windows & Linux, 0 Abhängigkeiten**: ein einziger Installer ([`install.cmd`](install.cmd)) ohne Python oder Node.js.
- **☁️ Sync & JSON-Backup**: synchronisiert Haltepunkte per Chrome Sync + 1-Klick-JSON-Export/-Import mit verlustfreier Zusammenführung.

---

## 🛠️ Funktionen & einstellbare Optionen

### Kompakte Hauptsteuerung
- **📅 Aufnahmedatum** direkt in der schmalen unteren Leiste.
- **🗑️ 1-Klick-Löschen (`Entf`, `S` oder `X`)** direkt in den Papierkorb mit automatischem Weiterblättern.
- **✅ Grünes „✓ Vérifié“-Banner unten rechts (`V`)**: Klick oder **`V`** zum **Prüfen oder Aufheben** beim Betrachten eines Fotos.

### Alle weiteren Funktionen in `⚙️ Optionen`
- **🔍 Filter „Nur ungeprüfte Fotos“ (`F`)**: dimmt geprüfte Fotos im Raster und überspringt sie beim Blättern mit `→` / `←`.
- **🔖 Unabhängige Lesezeichen (`B`)**: bis zu 200 Lesezeichen mit eigenen Notizen.
- **📍 Automatisches Fortsetzen, manueller Stopp (`M`) & Verlauf**.
- **💾 JSON-Datensicherung & Wiederherstellung** (Zusammenführen oder Ersetzen).
- **🔄 Automatisches Update beim Start**: prüft beim Öffnen der App automatisch auf neue GitHub-Releases und aktualisiert direkt im Hintergrund, mit **`↻ Recharger`**-Button in **`⚙️ Options`**.
- **🎛️ Umschaltbare Optionen**: direktes 1-Klick-Löschen, automatisches Prüfen beim Weiterblättern (`→` / `Leertaste`), Datum anzeigen, grünes Banner anzeigen, oder zusätzliche Buttons in der Leiste einblenden (standardmäßig aus).

---

## 🚀 Installation (eine Datei, ohne Abhängigkeiten)

- **Windows**: Doppelklick auf **`install.cmd`**.
- **Linux**: `sh install.cmd` im Terminal ausführen.

`install.cmd` kopiert die Erweiterung dauerhaft, erstellt die **`Google Photos Plus`**-Verknüpfungen, kopiert den Pfad in die Zwischenablage und öffnet `chrome://extensions/`. Einmalig **Entwicklermodus → Entpackte Erweiterung laden → `Strg+V` → Bestätigen** klicken.

- **Deinstallieren**: `install.cmd --uninstall` (Windows) / `sh install.cmd --uninstall` (Linux).

---

## ⌨️ Tastenkürzel

| Taste | Aktion |
|---|---|
| `→` oder `Leertaste` | Nächstes Foto *(prüft automatisch falls aktiv; `Leertaste` pausiert Videos)* |
| `←` | Vorheriges Foto |
| `Entf`, `S` oder `X` | Mit 1 Klick in den Papierkorb |
| `V` | Aktuelles Foto prüfen / Prüfung aufheben |
| `F` | Filter **Nur ungeprüfte Fotos** umschalten |
| `B` | Unabhängiges **Lesezeichen** 🔖 |
| `M` | **Manueller Sortier-Stopp** 📌 |
| `H` | Leiste minimieren / einblenden |
| `Esc` | Optionen-Panel schließen |

Lizenz: [MIT](LICENSE).
