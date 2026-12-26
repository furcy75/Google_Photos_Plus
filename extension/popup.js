(() => {
  'use strict';

  const STORAGE_KEY = 'tgp_state_v1';
  const VERIFIED_STORAGE_KEY = 'tgp_verified_v1';
  const SYNC_STORAGE_KEY = 'tgp_sync_v1';
  const MAX_HISTORY = 15;
  const MAX_DELETED_IDS = 120;
  const MAX_VERIFIED_IDS = 25000;
  const MAX_BOOKMARKS = 200;

  const cpLabel = document.getElementById('cp-label');
  const cpDate = document.getElementById('cp-date');
  const btnResume = document.getElementById('btn-resume');
  const btnBookmark = document.getElementById('btn-bookmark');
  const btnPin = document.getElementById('btn-pin');
  const btnOpen = document.getElementById('btn-open');
  const statVerified = document.getElementById('stat-verified');
  const statDeleted = document.getElementById('stat-deleted');
  const chkMerge = document.getElementById('chk-merge');
  const btnExport = document.getElementById('btn-export');
  const btnImport = document.getElementById('btn-import');
  const btnCheckUpdate = document.getElementById('btn-check-update');
  const fileImport = document.getElementById('file-import');
  const backupStatus = document.getElementById('backup-status');
  const appVersionEl = document.getElementById('app-version');
  const updateBanner = document.getElementById('update-banner');
  const updateText = document.getElementById('update-text');
  const btnUpdateOpen = document.getElementById('btn-update-open');
  const btnUpdateReload = document.getElementById('btn-update-reload');

  let currentAutoUrl = '';
  let currentBookmarkUrl = '';
  let currentPinUrl = '';
  let latestReleaseUrl = 'https://github.com/furcy75/Google_Photos_Plus/releases/latest';

  if (appVersionEl && chrome.runtime && chrome.runtime.getManifest) {
    appVersionEl.textContent = `v${chrome.runtime.getManifest().version}`;
  }

  function renderUpdateInfo(info) {
    if (!info || !info.hasUpdate) {
      updateBanner.classList.add('hidden');
      return;
    }
    latestReleaseUrl = info.releaseUrl || latestReleaseUrl;
    updateText.textContent = `🚀 Nouvelle version v${info.latestVersion} disponible !`;
    updateBanner.classList.remove('hidden');
  }

  function checkUpdate(force = false) {
    chrome.runtime.sendMessage({ type: 'TGP_CHECK_UPDATE', force }, (info) => {
      if (chrome.runtime.lastError || !info) {
        if (force) showStatus('Impossible de vérifier sur GitHub.', true);
        return;
      }
      renderUpdateInfo(info);
      if (force) {
        if (info.error) {
          showStatus('Erreur réseau lors de la vérification GitHub.', true);
        } else if (info.hasUpdate) {
          showStatus(`🚀 Version v${info.latestVersion} disponible ! Elle sera installée automatiquement au prochain lancement de l'application.`);
        } else {
          showStatus(`✅ Déjà à jour (v${info.currentVersion}).`);
        }
      }
    });
  }

  function formatDate(ts) {
    if (!ts) return '';
    const d = new Date(ts);
    return (
      d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
      ' à ' +
      d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    );
  }

  function openUrl(url) {
    if (!url) return;
    chrome.tabs.create({ url });
    window.close();
  }

  function showStatus(text, isError = false) {
    backupStatus.textContent = text;
    backupStatus.classList.remove('hidden', 'is-error');
    if (isError) backupStatus.classList.add('is-error');
  }

  function pickNewer(a, b) {
    if (!a) return b || null;
    if (!b) return a || null;
    return (b.savedAt || 0) > (a.savedAt || 0) ? b : a;
  }

  function defaultState() {
    return {
      autoCheckpoint: null,
      manualCheckpoint: null,
      bookmarks: [],
      history: [],
      deletedIds: [],
      stats: { totalReviewed: 0, totalDeleted: 0, sessionReviewed: 0, sessionDeleted: 0, lastActivityAt: 0 },
      settings: {
        autoConfirmDelete: true,
        autoVerifyOnNext: true,
        filterUnverifiedOnly: false,
        showDateInBar: true,
        showVerifiedBanner: true,
        showExtraControlsInBar: false,
        hudMinimized: false
      }
    };
  }

  function normalizeState(raw) {
    const base = defaultState();
    if (!raw || typeof raw !== 'object') return base;
    base.autoCheckpoint = raw.autoCheckpoint || null;
    base.manualCheckpoint = raw.manualCheckpoint || null;
    base.bookmarks = Array.isArray(raw.bookmarks) ? raw.bookmarks.slice(0, MAX_BOOKMARKS) : [];
    base.history = Array.isArray(raw.history) ? raw.history.slice(0, MAX_HISTORY) : [];
    base.deletedIds = Array.isArray(raw.deletedIds) ? raw.deletedIds.slice(0, MAX_DELETED_IDS) : [];
    base.stats = { ...base.stats, ...(raw.stats || {}) };
    const rs = raw.settings || {};
    base.settings = {
      autoConfirmDelete: typeof rs.autoConfirmDelete === 'boolean' ? rs.autoConfirmDelete : true,
      autoVerifyOnNext: typeof rs.autoVerifyOnNext === 'boolean' ? rs.autoVerifyOnNext : true,
      filterUnverifiedOnly: typeof rs.filterUnverifiedOnly === 'boolean' ? rs.filterUnverifiedOnly : false,
      showDateInBar: typeof rs.showDateInBar === 'boolean' ? rs.showDateInBar : true,
      showVerifiedBanner: typeof rs.showVerifiedBanner === 'boolean' ? rs.showVerifiedBanner : true,
      showExtraControlsInBar: typeof rs.showExtraControlsInBar === 'boolean' ? rs.showExtraControlsInBar : false,
      hudMinimized: typeof rs.hudMinimized === 'boolean' ? rs.hudMinimized : false
    };
    return base;
  }

  function renderPopup() {
    chrome.storage.local.get([STORAGE_KEY, VERIFIED_STORAGE_KEY], (result) => {
      const state = result ? result[STORAGE_KEY] : null;
      const verifiedArr = result && Array.isArray(result[VERIFIED_STORAGE_KEY]) ? result[VERIFIED_STORAGE_KEY] : [];
      const autoCp = state && state.autoCheckpoint;
      const pinCp = state && state.manualCheckpoint;
      const bookmarks = (state && Array.isArray(state.bookmarks)) ? state.bookmarks : [];
      const stats = (state && state.stats) || { totalReviewed: 0, totalDeleted: 0 };

      statVerified.textContent = String(verifiedArr.length);
      statDeleted.textContent = String(stats.totalDeleted || 0);

      if (autoCp && autoCp.url) {
        currentAutoUrl = autoCp.url;
        cpLabel.textContent = autoCp.label || 'Dernière photo triée';
        cpDate.textContent = `Arrêté le ${formatDate(autoCp.savedAt)}`;
        btnResume.disabled = false;
      } else {
        currentAutoUrl = '';
        cpLabel.textContent = 'Aucun arrêt enregistré';
        cpDate.textContent = 'Ouvrez une photo sur Google Photos pour commencer.';
        btnResume.disabled = true;
      }

      if (bookmarks.length > 0 && bookmarks[0].url) {
        currentBookmarkUrl = bookmarks[0].url;
        btnBookmark.classList.remove('hidden');
        btnBookmark.textContent = `🔖 Repères (${bookmarks.length})`;
      } else {
        currentBookmarkUrl = '';
        btnBookmark.classList.add('hidden');
      }

      if (pinCp && pinCp.url) {
        currentPinUrl = pinCp.url;
        btnPin.classList.remove('hidden');
      } else {
        currentPinUrl = '';
        btnPin.classList.add('hidden');
      }
    });
  }

  btnResume.addEventListener('click', () => openUrl(currentAutoUrl));
  btnBookmark.addEventListener('click', () => openUrl(currentBookmarkUrl));
  btnPin.addEventListener('click', () => openUrl(currentPinUrl));
  btnOpen.addEventListener('click', () => openUrl('https://photos.google.com/'));

  btnExport.addEventListener('click', () => {
    chrome.storage.local.get([STORAGE_KEY, VERIFIED_STORAGE_KEY], (res) => {
      const state = normalizeState(res && res[STORAGE_KEY]);
      const verifiedIds = res && Array.isArray(res[VERIFIED_STORAGE_KEY]) ? res[VERIFIED_STORAGE_KEY] : [];

      const payload = {
        app: 'Google Photos Plus',
        formatVersion: 2,
        exportedAt: new Date().toISOString(),
        state,
        verifiedIds
      };

      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const stamp = new Date().toISOString().slice(0, 10);
      const a = document.createElement('a');
      a.href = url;
      a.download = `google-photos-plus-backup-${stamp}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);

      showStatus(`💾 Sauvegarde téléchargée (${verifiedIds.length} vérifiées · ${state.bookmarks.length} repères)`);
    });
  });

  btnImport.addEventListener('click', () => {
    fileImport.value = '';
    fileImport.click();
  });

  fileImport.addEventListener('change', () => {
    const file = fileImport.files && fileImport.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      let parsed;
      try {
        parsed = JSON.parse(String(reader.result || ''));
      } catch (_) {
        showStatus('Fichier JSON invalide.', true);
        return;
      }

      if (!parsed || typeof parsed !== 'object' || (!parsed.state && !Array.isArray(parsed.verifiedIds))) {
        showStatus('Ce fichier n\'est pas une sauvegarde Google Photos Plus.', true);
        return;
      }

      const mergeMode = Boolean(chkMerge.checked);
      const incomingState = normalizeState(parsed.state || {});
      const incomingVerified = Array.isArray(parsed.verifiedIds)
        ? parsed.verifiedIds.filter((id) => typeof id === 'string' && id.length > 0)
        : [];

      chrome.storage.local.get([STORAGE_KEY, VERIFIED_STORAGE_KEY], (cur) => {
        let nextState = incomingState;
        let nextVerified = incomingVerified.slice(-MAX_VERIFIED_IDS);

        if (mergeMode) {
          const curState = normalizeState(cur && cur[STORAGE_KEY]);
          const curVerified = cur && Array.isArray(cur[VERIFIED_STORAGE_KEY]) ? cur[VERIFIED_STORAGE_KEY] : [];

          const mergedDeleted = Array.from(new Set([...curState.deletedIds, ...incomingState.deletedIds])).slice(
            0,
            MAX_DELETED_IDS
          );
          const delSet = new Set(mergedDeleted);

          const vSet = new Set(curVerified);
          for (const id of incomingVerified) {
            if (!delSet.has(id)) vSet.add(id);
          }
          for (const id of delSet) vSet.delete(id);
          nextVerified = Array.from(vSet).slice(-MAX_VERIFIED_IDS);

          const bmMap = new Map();
          for (const bm of [...incomingState.bookmarks, ...curState.bookmarks]) {
            if (!bm || !bm.photoId || delSet.has(bm.photoId)) continue;
            const prev = bmMap.get(bm.photoId);
            if (!prev || (bm.savedAt || 0) >= (prev.savedAt || 0)) {
              bmMap.set(bm.photoId, { ...bm, note: bm.note || (prev && prev.note) || '' });
            }
          }

          const histMap = new Map();
          for (const h of [...incomingState.history, ...curState.history]) {
            if (!h || !h.photoId || delSet.has(h.photoId)) continue;
            const prev = histMap.get(h.photoId);
            if (!prev || (h.savedAt || 0) >= (prev.savedAt || 0)) histMap.set(h.photoId, h);
          }

          nextState = {
            ...curState,
            autoCheckpoint: pickNewer(curState.autoCheckpoint, incomingState.autoCheckpoint),
            manualCheckpoint: pickNewer(curState.manualCheckpoint, incomingState.manualCheckpoint),
            bookmarks: Array.from(bmMap.values()).sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0)).slice(0, MAX_BOOKMARKS),
            history: Array.from(histMap.values()).sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0)).slice(0, MAX_HISTORY),
            deletedIds: mergedDeleted,
            stats: {
              ...curState.stats,
              totalReviewed: Math.max(curState.stats.totalReviewed || 0, incomingState.stats.totalReviewed || 0),
              totalDeleted: Math.max(curState.stats.totalDeleted || 0, incomingState.stats.totalDeleted || 0)
            }
          };
        }

        chrome.storage.local.set(
          {
            [STORAGE_KEY]: nextState,
            [VERIFIED_STORAGE_KEY]: nextVerified
          },
          () => {
            if (chrome.storage.sync) {
              chrome.storage.sync.set({
                [SYNC_STORAGE_KEY]: {
                  autoCheckpoint: nextState.autoCheckpoint,
                  manualCheckpoint: nextState.manualCheckpoint
                }
              });
            }
            renderPopup();
            showStatus(
              `✅ Import réussi (${nextVerified.length} vérifiées · ${nextState.bookmarks.length} repères)`
            );
          }
        );
      });
    };
    reader.onerror = () => showStatus('Impossible de lire le fichier.', true);
    reader.readAsText(file, 'utf-8');
  });

  btnCheckUpdate.addEventListener('click', () => checkUpdate(true));
  btnUpdateOpen.addEventListener('click', () => openUrl(latestReleaseUrl));
  btnUpdateReload.addEventListener('click', () => {
    chrome.runtime.sendMessage({ type: 'TGP_RELOAD_EXTENSION' }, () => window.close());
  });

  renderPopup();
  checkUpdate(false);
})();
