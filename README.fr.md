<div align="center">

<img src="extension/icons/icon128.png" alt="Google Photos Plus" width="88" height="88" />

# Google Photos Plus

**L'outil minimaliste et ultra-rapide pour trier Google Photos sur Windows & Linux.**

[![Version](https://img.shields.io/badge/version-2.1.0-2563eb?style=flat-square)](CHANGELOG.md)
[![Manifest V3](https://img.shields.io/badge/Extension%20Chrome-Manifest%20V3-16a34a?style=flat-square)](extension/manifest.json)
[![Plateformes](https://img.shields.io/badge/plateformes-Windows%20%7C%20Linux-4f46e5?style=flat-square)](#installation-un-seul-fichier-zéro-dépendance)
[![Dépendances](https://img.shields.io/badge/dépendances-zéro-0ea5e9?style=flat-square)](install.cmd)
[![Licence MIT](https://img.shields.io/badge/licence-MIT-64748b?style=flat-square)](LICENSE)

<p align="center">
  <a href="README.md"><img src="docs/flags/en.svg" width="20" height="14" alt="EN" /> English</a> &nbsp;·&nbsp;
  <a href="README.fr.md"><img src="docs/flags/fr.svg" width="20" height="14" alt="FR" /> <b>Français</b></a> &nbsp;·&nbsp;
  <a href="README.es.md"><img src="docs/flags/es.svg" width="20" height="14" alt="ES" /> Español</a> &nbsp;·&nbsp;
  <a href="README.de.md"><img src="docs/flags/de.svg" width="20" height="14" alt="DE" /> Deutsch</a> &nbsp;·&nbsp;
  <a href="README.it.md"><img src="docs/flags/it.svg" width="20" height="14" alt="IT" /> Italiano</a> &nbsp;·&nbsp;
  <a href="README.pt.md"><img src="docs/flags/pt.svg" width="20" height="14" alt="PT" /> Português</a>
</p>

</div>

---

## 🎯 Utilité : pourquoi Google Photos Plus ?

Trier des milliers de photos sur l'interface web de Google Photos est vite fastidieux :
- Chaque suppression impose de confirmer une boîte de dialogue.
- Si vous fermez la fenêtre, impossible de savoir **où vous vous êtes arrêté** la fois précédente.
- Aucun moyen natif de marquer une photo comme **vérifiée**, de la **dévalider** ou de **filtrer uniquement les photos non vérifiées**.
- Connaître la **date de prise de vue** oblige à ouvrir sans cesse le panneau d'informations.
- Depuis que Google a fermé l'accès complet à la bibliothèque dans son API en 2025 (et n'a jamais autorisé la suppression via API), les logiciels tiers classiques ne peuvent plus trier directement votre photothèque en ligne.

**Google Photos Plus** résout cela proprement en ouvrant Google Photos dans sa propre fenêtre d'application (`--app`) adossée à votre navigateur Chrome/Chromium et une extension Manifest V3 ultra-légère 100 % locale.

---

## ✨ Avantages clés

| Avantage | Détails |
|---|---|
| ⚡ **Minimaliste et sans lag** | Barre de tri ultra-compacte (`Date · Préc. / Suppr / Suiv. · ⚙️ / Réduire`), zéro flou GPU coûteux, zéro saccade. |
| 🔒 **100 % local et privé** | Aucun serveur externe, aucune collecte de données, aucun mot de passe manipulé — utilise directement votre session Google habituelle. |
| 🛡️ **Suppressions sécurisées** | Envoie toujours dans la **corbeille Google Photos** (récupérable 60 jours). Toute suppression définitive est détectée et **jamais** confirmée automatiquement. |
| 💻 **Windows & Linux, 0 dépendance** | **Un seul fichier d'installation** ([`install.cmd`](install.cmd)) fonctionne nativement sur Windows 10/11 et Linux — **sans Python ni Node.js**. |
| ☁️ **Synchro & Sauvegarde JSON** | Synchronise votre point d'arrêt entre Windows et Linux via Chrome Sync + export/import JSON en 1 clic avec fusion sans perte. |

---

## 🛠️ Fonctionnalités et options réglables

### Barre de tri compacte (discrète et efficace)
- **📅 Date de la photo** : affiche directement la date et l'heure de la photo en cours dans la barre flottante (avec le libellé complet au survol).
- **🗑️ Suppression en 1 clic (`Suppr`, `S` ou `X`)** : met directement la photo à la corbeille Google Photos et passe à la suivante sans popup répétitive.
- **◀ / ▶ Défilement fluide au clavier (`←`, `→`, `Espace`)** : les boutons ne volent jamais le focus clavier ; `Espace` continue de mettre en pause les vidéos.
- **✅ Bandeau vert « ✓ Vérifié » en bas à droite (`V`)** : passe en vert franc lorsque la photo est validée. Cliquez dessus (ou appuyez sur **`V`**) à tout moment pour **valider ou dévalider** la photo en cours de consultation.

### Toutes les autres fonctions rangées dans `⚙️ Options`
Tous les outils avancés et préférences sont regroupés dans le panneau **`⚙️`** (et restent accessibles au clavier) :
- **🔍 Filtre « Photos non vérifiées uniquement » (`F`)** :
  - Dans la **Grille** : estompe les photos vérifiées pour faire ressortir immédiatement les photos à trier + bouton **`✨ Non vérifiée`**.
  - En **Vue Photo** : `→` / `←` saute automatiquement les photos déjà vérifiées.
- **🔖 Repères indépendants (`B`)** : posez jusqu'à 200 repères avec note optionnelle (ex. *« À retoucher »*, *« Album »*), totalement distincts du tri.
- **📍 Reprise automatique & Arrêt manuel (`M`)** : mémorise automatiquement la dernière photo consultée, la met en évidence dans la grille, conserve l'historique récent et permet un arrêt manuel.
- **💾 Sauvegarde & Restauration JSON** : exportez toutes vos données (vérifiées, repères, arrêts, historique, statistiques, réglages) dans un fichier `.json` et réimportez-les à tout moment en **fusion sans perte** (par défaut) ou en remplacement complet.
- **🔄 Mises à jour automatiques** : vérifie automatiquement les nouvelles releases GitHub toutes les 24 h (désactivable dans `⚙️ Options`), vous prévient directement dans l'interface avec un point bleu sur `⚙️`, installe la nouvelle version en 1 clic via le raccourci **`Google Photos Plus - Mettre à jour`** (`install.cmd --update`) et propose un bouton **`↻ Recharger`** intégré.
- **🎛️ Options activables / désactivables** :
  - *Suppression directe en 1 clic (sans popup)*
  - *Valider « Vérifié » automatiquement en passant à la suivante (`→` / `Espace`)*
  - *Filtre : photos non vérifiées uniquement (`F`)*
  - *Afficher la date de la photo dans la barre*
  - *Afficher le bandeau vert « ✓ Vérifié » en bas à droite*
  - *Afficher les boutons avancés dans la barre (`🔍` `🔖` `📌` compteur)* — désactivé par défaut pour garder la barre ultra-compacte

---

## 🚀 Installation (un seul fichier, zéro dépendance)

**Aucune dépendance système requise** (pas de Python, pas de Node.js) — uniquement **Google Chrome** (ou Chromium, Brave ou Microsoft Edge, y compris Flatpak sur Linux).

### Étape 1 — Lancer `install.cmd`
- **Sous Windows** : double-cliquez simplement sur **`install.cmd`**.
- **Sous Linux** : ouvrez un terminal dans ce dossier et lancez :
  ```sh
  sh install.cmd
  ```

Ce que fait `install.cmd` automatiquement :
1. **Copie durablement l'extension** dans votre dossier applicatif local (`%LOCALAPPDATA%\GooglePhotosPlus\extension` sous Windows, `~/.local/share/google-photos-plus/extension` sous Linux) — vous pourrez même supprimer le dossier téléchargé ensuite.
2. **Crée les raccourcis `Google Photos Plus`** sur votre Bureau et dans le Menu Démarrer / menu Applications Linux.
3. **Copie le chemin installé dans le presse-papiers** et ouvre `chrome://extensions/`.

### Étape 2 — Activer une fois dans Chrome (10 secondes)
> *Par sécurité, Chrome interdit aux scripts externes d'injecter silencieusement une extension locale — cette validation rapide est donc obligatoire une seule fois :*
1. Activez **Mode développeur** (en haut à droite de `chrome://extensions/`).
2. Cliquez sur **Charger l'extension non empaquetée** (en haut à gauche).
3. Faites **`Ctrl+V`** dans le sélecteur de dossier (le chemin permanent est déjà copié !) puis validez.

---

## ▶️ Utilisation quotidienne, mise à jour et désinstallation

- **Lancer** : cliquez sur **`Google Photos Plus`** sur votre Bureau ou Menu Démarrer / Applications.
- **Mettre à jour (automatique / 1 clic)** :
  - L'extension vous avertit automatiquement dès qu'une nouvelle version est publiée sur GitHub.
  - Lancez le raccourci **`Google Photos Plus - Mettre à jour`** depuis le Menu Démarrer / Applications (ou `install.cmd --update` / `sh install.cmd --update`) pour télécharger et installer la dernière version automatiquement, puis cliquez sur **`↻ Recharger`** dans Google Photos Plus (ou redémarrez Chrome). Sous Linux, le lancement de l'appli vérifie aussi silencieusement en arrière-plan toutes les 24 h.
- **Désinstaller** :
  - Windows : `install.cmd --uninstall`
  - Linux : `sh install.cmd --uninstall`
  - Puis retirez **Google Photos Plus** dans `chrome://extensions/`.

---

## ⌨️ Raccourcis clavier

| Touche | Action |
|---|---|
| `→` ou `Espace` | Photo suivante *(valide auto si activé ; `Espace` met en pause les vidéos)* |
| `←` | Photo précédente *(ne valide jamais automatiquement)* |
| `Suppr`, `S` ou `X` | Mettre à la corbeille en 1 clic |
| `V` | Valider / Dévalider la photo en cours (**✓ Vérifié**) |
| `F` | Activer / désactiver le filtre **Non vérifiées uniquement** |
| `B` | Poser / retirer un **Repère** indépendant 🔖 |
| `M` | Poser / retirer un **Arrêt manuel de tri** 📌 |
| `H` | Réduire / réafficher la barre flottante |
| `Échap` | Fermer le panneau Options |

---

## 📄 Licence

Distribué sous [Licence MIT](LICENSE).
