<div align="center">

<img src="extension/icons/icon128.png" alt="Google Photos Plus" width="88" height="88" />

# Google Photos Plus

**Strumento minimalista e ultraveloce per riordinare Google Foto su Windows e Linux.**

[![Version](https://img.shields.io/badge/version-2.1.0-2563eb?style=flat-square)](CHANGELOG.md)
[![Manifest V3](https://img.shields.io/badge/Chrome%20Extension-Manifest%20V3-16a34a?style=flat-square)](extension/manifest.json)
[![Platforms](https://img.shields.io/badge/platforms-Windows%20%7C%20Linux-4f46e5?style=flat-square)](#installazione-un-solo-file-zero-dipendenze)
[![License: MIT](https://img.shields.io/badge/license-MIT-64748b?style=flat-square)](LICENSE)

<p align="center">
  <a href="README.md"><img src="docs/flags/en.svg" width="20" height="14" alt="EN" /> English</a> &nbsp;·&nbsp;
  <a href="README.fr.md"><img src="docs/flags/fr.svg" width="20" height="14" alt="FR" /> Français</a> &nbsp;·&nbsp;
  <a href="README.es.md"><img src="docs/flags/es.svg" width="20" height="14" alt="ES" /> Español</a> &nbsp;·&nbsp;
  <a href="README.de.md"><img src="docs/flags/de.svg" width="20" height="14" alt="DE" /> Deutsch</a> &nbsp;·&nbsp;
  <a href="README.it.md"><img src="docs/flags/it.svg" width="20" height="14" alt="IT" /> <b>Italiano</b></a> &nbsp;·&nbsp;
  <a href="README.pt.md"><img src="docs/flags/pt.svg" width="20" height="14" alt="PT" /> Português</a>
</p>

</div>

---

## 🎯 Perché Google Photos Plus?

Riordinare migliaia di foto su Google Foto dal browser è lento: ogni eliminazione chiede conferma, chiudendo la finestra perdi il punto in cui ti eri fermato, non puoi segnare/rimuovere le foto verificate né filtrare solo quelle da controllare, e dal 2025 Google ha chiuso l'accesso completo alla libreria via API.

**Google Photos Plus** avvia Google Foto in una finestra dedicata (`--app`) con un'estensione Manifest V3 al 100 % locale, leggera e senza lag.

---

## ✨ Vantaggi principali

- **⚡ Minimalista e fluida**: barra ultracompatta (`Data · Prec. / Elimina / Succ. · ⚙️ / Riduci`), senza pesanti sfocature GPU.
- **🔒 100 % locale e privata**: nessun server esterno, nessun tracciamento, usa direttamente la tua normale sessione Google.
- **🛡️ Eliminazione sicura**: sposta sempre nel **Cestino di Google Foto** (60 giorni) e non conferma mai in automatico eliminazioni definitive.
- **💻 Windows e Linux, 0 dipendenze**: un solo file di installazione ([`install.cmd`](install.cmd)) senza Python né Node.js.
- **☁️ Sync e Backup JSON**: sincronizza il punto di arresto tramite Chrome Sync + esportazione/importazione JSON in 1 clic con unione intelligente.

---

## 🛠️ Funzionalità e opzioni configurabili

### Controlli compatti sempre discreti
- **📅 Data della foto** visibile direttamente nella barra inferiore.
- **🗑️ Eliminazione in 1 clic (`Canc`, `S` o `X`)** nel cestino con passaggio automatico alla foto successiva.
- **✅ Banner verde «✓ Vérifié» in basso a destra (`V`)**: clicca o premi **`V`** in ogni momento per **validare o rimuovere la validazione** durante la visualizzazione.

### Tutte le altre funzioni in `⚙️ Opzioni`
- **🔍 Filtro «Solo non verificate» (`F`)**: attenua le foto verificate nella griglia e le salta automaticamente con `→` / `←`.
- **🔖 Segnalibri indipendenti (`B`)**: fino a 200 segnalibri con note personalizzate.
- **📍 Ripresa automatica, stop manuale (`M`) e cronologia**.
- **💾 Backup e ripristino JSON** (unione senza perdite o sostituzione completa).
- **🔄 Aggiornamenti automatici**: controlla le release GitHub ogni 24 ore, include il collegamento di aggiornamento (`install.cmd --update`) e il pulsante integrato **`↻ Recharger`**.
- **🎛️ Preferenze attivabili**: eliminazione diretta in 1 clic, validazione automatica avanzando (`→` / `Spazio`), mostra data, mostra banner verde, o mostra pulsanti extra nella barra (disattivo di default).

---

## 🚀 Installazione (un solo file, zero dipendenze)

- **Windows**: doppio clic su **`install.cmd`**.
- **Linux**: esegui `sh install.cmd` nel terminale.

`install.cmd` copia permanentemente l'estensione, crea i collegamenti **`Google Photos Plus`**, copia il percorso negli appunti e apre `chrome://extensions/`. Attiva una volta **Modalità sviluppatore → Carica estensione non pacchettizzata → `Ctrl+V` → Conferma**.

- **Disinstallare**: `install.cmd --uninstall` (Windows) / `sh install.cmd --uninstall` (Linux).

---

## ⌨️ Scorciatoie da tastiera

| Tasto | Azione |
|---|---|
| `→` o `Spazio` | Foto successiva *(valida se attivo; `Spazio` mette in pausa i video)* |
| `←` | Foto precedente |
| `Canc`, `S` o `X` | Sposta nel cestino in 1 clic |
| `V` | Valida / Rimuovi validazione sulla foto corrente |
| `F` | Attiva / disattiva filtro **Solo non verificate** |
| `B` | Aggiungi / rimuovi **Segnalibro** 🔖 |
| `M` | Imposta / rimuovi **Stop manuale** 📌 |
| `H` | Riduci / mostra la barra |
| `Esc` | Chiudi il pannello Opzioni |

Licenza [MIT](LICENSE).
