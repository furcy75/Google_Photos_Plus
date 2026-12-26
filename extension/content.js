(() => {
  'use strict';

  const STORAGE_KEY = 'tgp_state_v1';
  const VERIFIED_STORAGE_KEY = 'tgp_verified_v1';
  const UPDATE_STORAGE_KEY = 'tgp_update_v1';
  const SYNC_STORAGE_KEY = 'tgp_sync_v1';
  const RESUME_SESSION_KEY = 'tgp_resume_attempt';
  const SESSION_TIMEOUT_MS = 4 * 60 * 60 * 1000;
  const MAX_HISTORY = 15;
  const MAX_DELETED_IDS = 120;
  const MAX_VERIFIED_IDS = 25000;
  const MAX_BOOKMARKS = 200;
  const MAX_FILTER_SKIPS = 30;

  const DEFAULT_STATE = {
    autoCheckpoint: null,   // { url, photoId, label, savedAt }
    manualCheckpoint: null, // { url, photoId, label, savedAt }
    bookmarks: [],          // [{ url, photoId, label, note, savedAt }]
    history: [],            // [{ url, photoId, label, savedAt }]
    deletedIds: [],         // string[]
    stats: {
      totalReviewed: 0,
      totalDeleted: 0,
      sessionReviewed: 0,
      sessionDeleted: 0,
      lastActivityAt: 0
    },
    settings: {
      autoConfirmDelete: true,
      autoVerifyOnNext: true,
      filterUnverifiedOnly: false,
      showDateInBar: true,
      showVerifiedBanner: true,
      showExtraControlsInBar: false,
      autoCheckUpdates: true,
      hudMinimized: false
    }
  };

  let state = structuredClone(DEFAULT_STATE);
  let verifiedSet = new Set();
  let updateInfo = null;

  let lastUrl = location.href;
  let currentPhotoDateText = '';
  let isDeleting = false;
  let panelOpen = false;
  let resumeCardDismissed = false;
  let sessionVisitedIds = new Set();

  // État pour sauter les photos déjà vérifiées quand le filtre est actif
  let filterSkipState = {
    active: false,
    direction: 'next',
    remaining: 0,
    timer: null
  };

  let urlSettleTimer = null;
  let dateRetryTimer1 = null;
  let dateRetryTimer2 = null;
  let saveDebounceTimer = null;
  let verifiedSaveTimer = null;
  let toastTimer = null;
  let scrollDecorateTimer = null;
  let lastSelfSaveAt = 0;

  let ui = {};

  // --- Utilitaires URL & Dates ---

  function extractPhotoId(url) {
    if (!url) return null;
    const match = url.match(/\/photo\/([^/?#]+)/);
    return match ? match[1] : null;
  }

  function isTrashUrl(url) {
    return /\/(trash|bin)(\/|$)/i.test(url || '');
  }

  function isPhotoView(url) {
    return Boolean(extractPhotoId(url));
  }

  function formatRelativeDate(ts) {
    if (!ts) return 'jamais';
    const d = new Date(ts);
    const now = new Date();
    const sameDay =
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate();

    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const isYesterday =
      d.getFullYear() === yesterday.getFullYear() &&
      d.getMonth() === yesterday.getMonth() &&
      d.getDate() === yesterday.getDate();

    const timeStr = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    if (sameDay) return `aujourd'hui à ${timeStr}`;
    if (isYesterday) return `hier à ${timeStr}`;
    const dateStr = d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
    return `le ${dateStr} à ${timeStr}`;
  }

  function cleanPhotoDateLabel(raw) {
    if (!raw) return '';
    let s = raw.replace(/\s+/g, ' ').trim();
    if (!s || /^(google photos|photo|image|vidéo|video)$/i.test(s)) return '';

    s = s
      .replace(/^(date de prise de vue|date taken|prise le|taken on)\s*[:–-]?\s*/i, '')
      .replace(/^(photo|vidéo|video|image)\s*[-–:]\s*(paysage|portrait|landscape|panoramique|panorama|animation|collage|film|movie)?\s*[-–:]?\s*/i, '')
      .replace(/^(paysage|portrait|landscape)\s*[-–:]\s*/i, '')
      .trim();

    if (!s) return '';
    s = s.replace(/(\b\d{1,2}:\d{2}):\d{2}\b/, '$1');
    return s;
  }

  function extractPhotoDateLabel(photoId) {
    try {
      if (photoId) {
        const gridLink = document.querySelector(`a[href*="/photo/${CSS.escape(photoId)}"]`);
        if (gridLink) {
          const raw = gridLink.getAttribute('aria-label') || gridLink.getAttribute('title') || '';
          const cleaned = cleanPhotoDateLabel(raw);
          if (cleaned) return cleaned;
        }
      }

      const infoDateEl = document.querySelector(
        '[aria-label^="Date de prise de vue"], [aria-label^="Date taken"], [aria-label^="Date :"], [aria-label^="Date:"]'
      );
      if (infoDateEl && infoDateEl.offsetWidth > 0) {
        const raw = infoDateEl.getAttribute('aria-label') || infoDateEl.textContent || '';
        const cleaned = cleanPhotoDateLabel(raw);
        if (cleaned) return cleaned;
      }

      const vw = window.innerWidth;
      const midX = vw * 0.5;
      const mediaEls = document.querySelectorAll('img[aria-label], img[alt], video[aria-label]');
      let bestText = '';
      let bestScore = Infinity;

      for (let i = 0; i < mediaEls.length; i++) {
        const el = mediaEls[i];
        const raw = el.getAttribute('aria-label') || el.getAttribute('alt') || '';
        if (!raw || raw.length < 6) continue;
        if (/^(google photos|photo|image)$/i.test(raw.trim())) continue;

        const rect = el.getBoundingClientRect();
        if (rect.width < 120 || rect.height < 120) continue;
        const centerX = rect.left + rect.width * 0.5;
        if (centerX < 0 || centerX > vw) continue;

        const dist = Math.abs(centerX - midX);
        if (dist < bestScore) {
          const cleaned = cleanPhotoDateLabel(raw);
          if (cleaned) {
            bestScore = dist;
            bestText = cleaned;
          }
        }
      }

      if (bestText) return bestText;
    } catch (_) {
      // Ignore
    }
    return '';
  }

  // --- Persistance chrome.storage.local + synchro légère Windows/Linux ---

  function normalizeState(raw) {
    const merged = structuredClone(DEFAULT_STATE);
    if (!raw || typeof raw !== 'object') return merged;

    merged.autoCheckpoint = raw.autoCheckpoint || null;
    merged.manualCheckpoint = raw.manualCheckpoint || null;
    merged.bookmarks = Array.isArray(raw.bookmarks) ? raw.bookmarks.slice(0, MAX_BOOKMARKS) : [];
    merged.history = Array.isArray(raw.history) ? raw.history.slice(0, MAX_HISTORY) : [];
    merged.deletedIds = Array.isArray(raw.deletedIds) ? raw.deletedIds.slice(0, MAX_DELETED_IDS) : [];
    merged.stats = { ...DEFAULT_STATE.stats, ...(raw.stats || {}) };
    const rs = raw.settings || {};
    merged.settings = {
      autoConfirmDelete: typeof rs.autoConfirmDelete === 'boolean' ? rs.autoConfirmDelete : true,
      autoVerifyOnNext: typeof rs.autoVerifyOnNext === 'boolean' ? rs.autoVerifyOnNext : true,
      filterUnverifiedOnly: typeof rs.filterUnverifiedOnly === 'boolean' ? rs.filterUnverifiedOnly : false,
      showDateInBar: typeof rs.showDateInBar === 'boolean' ? rs.showDateInBar : true,
      showVerifiedBanner: typeof rs.showVerifiedBanner === 'boolean' ? rs.showVerifiedBanner : true,
      showExtraControlsInBar: typeof rs.showExtraControlsInBar === 'boolean' ? rs.showExtraControlsInBar : false,
      autoCheckUpdates: typeof rs.autoCheckUpdates === 'boolean' ? rs.autoCheckUpdates : true,
      hudMinimized: typeof rs.hudMinimized === 'boolean' ? rs.hudMinimized : false
    };

    if (merged.stats.lastActivityAt && Date.now() - merged.stats.lastActivityAt > SESSION_TIMEOUT_MS) {
      merged.stats.sessionReviewed = 0;
      merged.stats.sessionDeleted = 0;
    }

    return merged;
  }

  function loadState() {
    return new Promise((resolve) => {
      try {
        chrome.storage.local.get([STORAGE_KEY, VERIFIED_STORAGE_KEY, UPDATE_STORAGE_KEY], (localRes) => {
          state = normalizeState(localRes ? localRes[STORAGE_KEY] : null);
          const rawVerified = localRes && Array.isArray(localRes[VERIFIED_STORAGE_KEY])
            ? localRes[VERIFIED_STORAGE_KEY]
            : [];
          verifiedSet = new Set(rawVerified);
          updateInfo = localRes && localRes[UPDATE_STORAGE_KEY] ? localRes[UPDATE_STORAGE_KEY] : null;

          if (chrome.storage.sync) {
            chrome.storage.sync.get([SYNC_STORAGE_KEY], (syncRes) => {
              const synced = syncRes && syncRes[SYNC_STORAGE_KEY];
              if (synced && typeof synced === 'object') {
                if (
                  synced.autoCheckpoint &&
                  (!state.autoCheckpoint || (synced.autoCheckpoint.savedAt || 0) > (state.autoCheckpoint.savedAt || 0))
                ) {
                  state.autoCheckpoint = synced.autoCheckpoint;
                }
                if (
                  synced.manualCheckpoint &&
                  (!state.manualCheckpoint || (synced.manualCheckpoint.savedAt || 0) > (state.manualCheckpoint.savedAt || 0))
                ) {
                  state.manualCheckpoint = synced.manualCheckpoint;
                }
              }
              resolve(state);
            });
          } else {
            resolve(state);
          }
        });
      } catch (_) {
        resolve(state);
      }
    });
  }

  function flushSaveState() {
    clearTimeout(saveDebounceTimer);
    saveDebounceTimer = null;
    lastSelfSaveAt = Date.now();
    try {
      chrome.storage.local.set({ [STORAGE_KEY]: state });
      if (chrome.storage.sync) {
        chrome.storage.sync.set({
          [SYNC_STORAGE_KEY]: {
            autoCheckpoint: state.autoCheckpoint,
            manualCheckpoint: state.manualCheckpoint
          }
        });
      }
    } catch (_) {
      // Ignore
    }
  }

  function saveState(immediate = false) {
    if (immediate) {
      flushSaveState();
      return;
    }
    clearTimeout(saveDebounceTimer);
    saveDebounceTimer = setTimeout(flushSaveState, 350);
  }

  function flushSaveVerified() {
    clearTimeout(verifiedSaveTimer);
    verifiedSaveTimer = null;
    lastSelfSaveAt = Date.now();
    try {
      let arr = Array.from(verifiedSet);
      if (arr.length > MAX_VERIFIED_IDS) {
        arr = arr.slice(arr.length - MAX_VERIFIED_IDS);
        verifiedSet = new Set(arr);
      }
      chrome.storage.local.set({ [VERIFIED_STORAGE_KEY]: arr });
    } catch (_) {
      // Ignore
    }
  }

  function saveVerified(immediate = false) {
    if (immediate) {
      flushSaveVerified();
      return;
    }
    clearTimeout(verifiedSaveTimer);
    verifiedSaveTimer = setTimeout(flushSaveVerified, 450);
  }

  // --- Repères multiples (indépendants du tri) ---

  function isPhotoBookmarked(photoId) {
    return Boolean(photoId && state.bookmarks.some((b) => b.photoId === photoId));
  }

  function toggleBookmarkCurrentPhoto(customNote = '') {
    if (!isPhotoView(location.href) || isTrashUrl(location.href)) return;
    const photoId = extractPhotoId(location.href);
    if (!photoId) return;

    const existingIdx = state.bookmarks.findIndex((b) => b.photoId === photoId);
    if (existingIdx !== -1 && !customNote) {
      state.bookmarks.splice(existingIdx, 1);
      saveState(true);
      updateHudValues();
      if (panelOpen) renderPanel();
      showToast('🔖 Repère retiré', 'info', 1800);
      return;
    }

    const label = currentPhotoDateText || extractPhotoDateLabel(photoId) || 'Photo Google Photos';
    const entry = {
      url: location.href,
      photoId,
      label,
      note: customNote.trim(),
      savedAt: Date.now()
    };

    if (existingIdx !== -1) {
      state.bookmarks[existingIdx] = entry;
    } else {
      state.bookmarks.unshift(entry);
      if (state.bookmarks.length > MAX_BOOKMARKS) {
        state.bookmarks.length = MAX_BOOKMARKS;
      }
    }

    saveState(true);
    updateHudValues();
    if (panelOpen) renderPanel();
    showToast(
      customNote ? `🔖 Repère enregistré : "${customNote.trim()}"` : '🔖 Repère enregistré',
      'success',
      2000
    );
  }

  function removeBookmarkById(photoId) {
    state.bookmarks = state.bookmarks.filter((b) => b.photoId !== photoId);
    saveState(true);
    updateHudValues();
    if (panelOpen) renderPanel();
    if (!isPhotoView(location.href)) decorateGridItems();
  }

  // --- Validation en consultation (valider / dévalider) & Filtre non vérifiées ---

  function isPhotoVerified(photoId) {
    return Boolean(photoId && verifiedSet.has(photoId));
  }

  function setPhotoVerified(photoId, verified, silent = false) {
    if (!photoId || isTrashUrl(location.href)) return;
    const currently = verifiedSet.has(photoId);
    if (currently === verified) return;

    if (verified) {
      verifiedSet.add(photoId);
    } else {
      verifiedSet.delete(photoId);
    }

    saveVerified(false);
    updateVerifiedBanner();
    updateHudValues();
    if (!silent) {
      showToast(
        verified ? '✓ Photo validée (Vérifié)' : 'Photo dévalidée (Non vérifiée)',
        verified ? 'success' : 'info',
        1600
      );
    }
  }

  function toggleCurrentPhotoVerified() {
    if (!isPhotoView(location.href) || isTrashUrl(location.href)) return;
    const photoId = extractPhotoId(location.href);
    if (!photoId) return;
    setPhotoVerified(photoId, !verifiedSet.has(photoId), false);
  }

  function applyGridFilterClass() {
    document.documentElement.classList.toggle(
      'tgp-filter-unverified',
      Boolean(state.settings.filterUnverifiedOnly) && !isPhotoView(location.href)
    );
  }

  function setFilterUnverifiedOnly(enabled) {
    state.settings.filterUnverifiedOnly = Boolean(enabled);
    stopFilterSkip();
    saveState(true);
    applyGridFilterClass();
    updateHudValues();
    if (panelOpen) renderPanel();
    if (!isPhotoView(location.href)) {
      decorateGridItems();
      renderResumeCard();
    }
    showToast(
      enabled
        ? '🔍 Filtre actif : photos non vérifiées uniquement'
        : 'Filtre désactivé : toutes les photos affichées',
      enabled ? 'success' : 'info',
      2000
    );
  }

  function openFirstUnverifiedInGrid() {
    if (isPhotoView(location.href)) return;
    const links = document.querySelectorAll('a[href*="/photo/"]');
    for (let i = 0; i < links.length; i++) {
      const link = links[i];
      const href = link.getAttribute('href') || '';
      const pid = extractPhotoId(href);
      if (!pid || verifiedSet.has(pid) || state.deletedIds.includes(pid)) continue;
      if (link.offsetWidth > 0 && link.offsetHeight > 0) {
        link.click();
        return;
      }
    }
    showToast('Aucune photo non vérifiée visible — faites défiler un peu la grille', 'warn', 2800);
  }

  function stopFilterSkip() {
    filterSkipState.active = false;
    filterSkipState.remaining = 0;
    clearTimeout(filterSkipState.timer);
    filterSkipState.timer = null;
  }

  function startFilterSkipIfNeeded(direction) {
    if (!state.settings.filterUnverifiedOnly) return;
    filterSkipState.active = true;
    filterSkipState.direction = direction;
    filterSkipState.remaining = MAX_FILTER_SKIPS;
  }

  function processFilterSkipOnPhoto(photoId) {
    if (!filterSkipState.active || !state.settings.filterUnverifiedOnly) return;
    if (!photoId) {
      stopFilterSkip();
      return;
    }

    if (!verifiedSet.has(photoId)) {
      stopFilterSkip();
      return;
    }

    if (filterSkipState.remaining <= 0) {
      stopFilterSkip();
      showToast('Plusieurs photos déjà vérifiées à la suite — pause du filtre', 'warn', 2600);
      return;
    }

    filterSkipState.remaining -= 1;
    clearTimeout(filterSkipState.timer);
    filterSkipState.timer = setTimeout(() => {
      if (filterSkipState.active && isPhotoView(location.href)) {
        navigatePhotoRaw(filterSkipState.direction);
      }
    }, 110);
  }

  // --- Détection rapide d'éléments Google Photos ---

  function getFastLabel(el) {
    const a = el.getAttribute('aria-label');
    const t = el.getAttribute('title');
    const dt = el.getAttribute('data-tooltip');
    if (a || t || dt) {
      return `${a || ''} ${t || ''} ${dt || ''}`.trim().toLowerCase();
    }
    return '';
  }

  function getFullLabel(el) {
    const fast = getFastLabel(el);
    const txt = (el.textContent || '').trim().toLowerCase();
    return fast ? (txt ? `${fast} ${txt}` : fast) : txt;
  }

  function isElementVisibleFast(el, allowZeroOpacity = false) {
    if (!el || !el.isConnected) return false;
    if (el.offsetWidth <= 0 && el.offsetHeight <= 0) return false;
    if (el.closest('#tgp-root')) return false;
    if (!allowZeroOpacity) {
      const style = window.getComputedStyle(el);
      if (style.visibility === 'hidden' || parseFloat(style.opacity) === 0) return false;
    }
    return true;
  }

  function hasOpenDialogFast() {
    const dialogs = document.querySelectorAll('[role="dialog"], [role="alertdialog"], [aria-modal="true"]');
    for (let i = 0; i < dialogs.length; i++) {
      const d = dialogs[i];
      if (d.offsetWidth > 0 && d.offsetHeight > 0 && !d.closest('#tgp-root')) {
        return true;
      }
    }
    return false;
  }

  function hasTrashSvg(el) {
    const paths = el.querySelectorAll('svg path');
    for (let i = 0; i < paths.length; i++) {
      const d = (paths[i].getAttribute('d') || '').replace(/\s+/g, ' ');
      if (
        d.includes('15 4V3H9v1H4v2') ||
        d.includes('6 19c0 1.1') ||
        d.includes('16 9v10H8V9') ||
        d.includes('19 4h-3.5l-1-1h-5') ||
        d.includes('M7 21q-.825') ||
        d.includes('M5 21V6')
      ) {
        return true;
      }
    }
    return false;
  }

  function wakeGooglePhotosToolbar() {
    try {
      document.body.dispatchEvent(
        new MouseEvent('mousemove', {
          bubbles: true,
          cancelable: true,
          clientX: Math.floor(window.innerWidth / 2),
          clientY: 40
        })
      );
    } catch (_) {
      // Ignore
    }
  }

  function findDeleteButton(allowZeroOpacity = false) {
    const positiveRe = /\b(supprimer|corbeille|delete|move to trash|move to bin|trash|bin)\b/i;
    const excludeRe = /(album|retirer|remove from|définitivement|permanently|vider|empty|restaurer|restore|annuler|cancel)/i;

    const labeled = document.querySelectorAll('button[aria-label], [role="button"][aria-label], button[data-tooltip], [role="button"][data-tooltip], button[title]');
    let fallbackMatch = null;
    const maxTop = window.innerHeight * 0.35;

    for (let i = 0; i < labeled.length; i++) {
      const el = labeled[i];
      const label = getFastLabel(el);
      if (!label || !positiveRe.test(label) || excludeRe.test(label)) continue;
      if (!isElementVisibleFast(el, allowZeroOpacity)) continue;
      if (el.closest('[role="dialog"], [role="alertdialog"]')) continue;

      const rect = el.getBoundingClientRect();
      if (rect.top < maxTop) return el;
      if (!fallbackMatch) fallbackMatch = el;
    }

    if (fallbackMatch) return fallbackMatch;

    const allBtns = document.querySelectorAll('button, [role="button"]');
    for (let i = 0; i < allBtns.length; i++) {
      const el = allBtns[i];
      if (el.offsetWidth <= 0 || el.closest('#tgp-root') || el.closest('[role="dialog"], [role="alertdialog"]')) continue;
      if (!hasTrashSvg(el)) continue;
      const rect = el.getBoundingClientRect();
      if (rect.top < maxTop && isElementVisibleFast(el, allowZeroOpacity)) {
        return el;
      }
    }

    return null;
  }

  function findConfirmTrashButtonInDialogs() {
    const dialogs = document.querySelectorAll('[role="dialog"], [role="alertdialog"], [aria-modal="true"]');
    const confirmRe = /(mettre à la corbeille|déplacer vers la corbeille|placer dans la corbeille|move to trash|move to bin|supprimer|delete)/i;
    const permanentRe = /(supprimer définitivement|delete permanently|forever)/i;
    const cancelRe = /(annuler|cancel|fermer|close|en savoir plus|learn more|non|no\b)/i;

    for (let i = 0; i < dialogs.length; i++) {
      const dialog = dialogs[i];
      if (dialog.offsetWidth <= 0 || dialog.offsetHeight <= 0 || dialog.closest('#tgp-root')) continue;

      const dialogText = (dialog.textContent || '').toLowerCase();
      if (permanentRe.test(dialogText)) {
        return { permanentWarning: true, button: null };
      }

      const buttons = dialog.querySelectorAll('button, [role="button"]');
      for (let j = 0; j < buttons.length; j++) {
        const btn = buttons[j];
        if (btn.offsetWidth <= 0 || btn.offsetHeight <= 0) continue;
        const label = getFullLabel(btn);
        if (!label || cancelRe.test(label)) continue;
        if (confirmRe.test(label)) {
          return { permanentWarning: false, button: btn };
        }
      }
    }
    return { permanentWarning: false, button: null };
  }

  function waitForAndConfirmTrash(timeoutMs = 2200) {
    return new Promise((resolve) => {
      const started = Date.now();
      let settled = false;

      const finish = (result) => {
        if (settled) return;
        settled = true;
        clearInterval(intervalId);
        resolve(result);
      };

      const check = () => {
        const { permanentWarning, button } = findConfirmTrashButtonInDialogs();
        if (permanentWarning) {
          finish({ status: 'permanent_warning' });
          return;
        }
        if (button) {
          button.click();
          finish({ status: 'confirmed' });
          return;
        }
        if (Date.now() - started >= timeoutMs) {
          finish({ status: 'timeout' });
        }
      };

      const intervalId = setInterval(check, 70);
      check();
    });
  }

  function findNavButton(direction) {
    const nextRe = /(photo suivante|élément suivant|suivante|suivant|next photo|view next|next item|next\b)/i;
    const prevRe = /(photo précédente|élément précédent|précédente|précédent|previous photo|view previous|previous item|previous\b)/i;
    const targetRe = direction === 'next' ? nextRe : prevRe;

    const labeled = document.querySelectorAll('button[aria-label], [role="button"][aria-label], button[data-tooltip], [role="button"][data-tooltip]');
    let fallback = null;
    const halfW = window.innerWidth * 0.5;

    for (let i = 0; i < labeled.length; i++) {
      const el = labeled[i];
      const label = getFastLabel(el);
      if (!label || !targetRe.test(label)) continue;
      if (el.offsetWidth <= 0 || el.closest('#tgp-root') || el.closest('[role="dialog"], [role="alertdialog"]')) continue;

      const rect = el.getBoundingClientRect();
      const midX = rect.left + rect.width * 0.5;
      const matchesSide = direction === 'next' ? midX > halfW : midX <= halfW;
      if (matchesSide && rect.top > 50) return el;
      if (!fallback) fallback = el;
    }
    return fallback;
  }

  function isVideoVisible() {
    const videos = document.querySelectorAll('video');
    for (let i = 0; i < videos.length; i++) {
      const v = videos[i];
      if (v.offsetWidth > 120 && v.offsetHeight > 80) return true;
    }
    return false;
  }

  function isTypingInField(el) {
    if (!el) return false;
    const tag = el.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (el.isContentEditable) return true;
    return Boolean(el.closest && el.closest('[contenteditable="true"], [role="textbox"], [role="searchbox"]'));
  }

  // --- Actions principales ---

  function navigatePhotoRaw(direction) {
    const btn = findNavButton(direction);
    if (btn) {
      btn.click();
      return true;
    }
    const key = direction === 'next' ? 'ArrowRight' : 'ArrowLeft';
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key, code: key, bubbles: true, cancelable: true }));
    document.body.dispatchEvent(new KeyboardEvent('keyup', { key, code: key, bubbles: true, cancelable: true }));
    return false;
  }

  function navigatePhoto(direction) {
    if (direction === 'next' && state.settings.autoVerifyOnNext && isPhotoView(location.href) && !isTrashUrl(location.href)) {
      const currentId = extractPhotoId(location.href);
      if (currentId) setPhotoVerified(currentId, true, true);
    }
    startFilterSkipIfNeeded(direction);
    return navigatePhotoRaw(direction);
  }

  function markPhotoDeleted(photoId) {
    if (!photoId) return;
    if (!state.deletedIds.includes(photoId)) {
      state.deletedIds.unshift(photoId);
      if (state.deletedIds.length > MAX_DELETED_IDS) {
        state.deletedIds.length = MAX_DELETED_IDS;
      }
    }

    if (verifiedSet.delete(photoId)) {
      saveVerified(true);
    }

    state.history = state.history.filter((item) => item.photoId !== photoId);
    state.bookmarks = state.bookmarks.filter((item) => item.photoId !== photoId);

    if (state.manualCheckpoint && state.manualCheckpoint.photoId === photoId) {
      state.manualCheckpoint = null;
    }
    if (state.autoCheckpoint && state.autoCheckpoint.photoId === photoId) {
      state.autoCheckpoint = state.history[0] || null;
    }

    state.stats.sessionDeleted += 1;
    state.stats.totalDeleted += 1;
    state.stats.lastActivityAt = Date.now();
    saveState(true);
    updateHudValues();
    if (panelOpen) renderPanel();
  }

  async function triggerOneClickDelete() {
    if (isDeleting) return;
    if (!isPhotoView(location.href)) return;
    if (isTrashUrl(location.href)) {
      showToast('Cette photo est déjà dans la corbeille', 'warn');
      return;
    }
    if (hasOpenDialogFast()) return;

    const currentPhotoId = extractPhotoId(location.href);
    const urlBefore = location.href;
    isDeleting = true;
    stopFilterSkip();
    if (ui.btnDelete) ui.btnDelete.disabled = true;

    try {
      let delBtn = findDeleteButton(false);
      if (!delBtn) {
        wakeGooglePhotosToolbar();
        await new Promise((r) => setTimeout(r, 80));
        delBtn = findDeleteButton(true);
      }

      if (delBtn) {
        delBtn.click();
      } else {
        document.body.dispatchEvent(
          new KeyboardEvent('keydown', {
            key: '#',
            code: 'Digit3',
            shiftKey: true,
            bubbles: true,
            cancelable: true
          })
        );
      }

      if (!state.settings.autoConfirmDelete) {
        showToast('Confirmez dans la fenêtre Google Photos', 'info');
        return;
      }

      const result = await waitForAndConfirmTrash(2200);

      if (result.status === 'permanent_warning') {
        showToast('Suppression définitive détectée : confirmez manuellement', 'warn');
        return;
      }

      if (result.status === 'confirmed') {
        markPhotoDeleted(currentPhotoId);
        startFilterSkipIfNeeded('next');
        showToast('🗑️ Photo mise à la corbeille (récupérable 60 j)', 'danger');
        return;
      }

      if (location.href !== urlBefore) {
        markPhotoDeleted(currentPhotoId);
        startFilterSkipIfNeeded('next');
        showToast('🗑️ Photo mise à la corbeille', 'danger');
      } else {
        showToast('Bouton Supprimer introuvable — bougez la souris puis réessayez', 'warn');
      }
    } finally {
      setTimeout(() => {
        isDeleting = false;
        if (ui.btnDelete) ui.btnDelete.disabled = false;
      }, 240);
    }
  }

  function pinManualCheckpoint() {
    if (!isPhotoView(location.href) || isTrashUrl(location.href)) return;
    const photoId = extractPhotoId(location.href);
    const label = currentPhotoDateText || extractPhotoDateLabel(photoId) || 'Photo actuelle';

    if (state.manualCheckpoint && state.manualCheckpoint.photoId === photoId) {
      state.manualCheckpoint = null;
      saveState(true);
      updateHudValues();
      if (panelOpen) renderPanel();
      showToast('Point d\'arrêt manuel retiré', 'info');
      return;
    }

    state.manualCheckpoint = {
      url: location.href,
      photoId,
      label,
      savedAt: Date.now()
    };
    saveState(true);
    updateHudValues();
    if (panelOpen) renderPanel();
    showToast('📌 Point d\'arrêt manuel enregistré', 'success');
  }

  function jumpToCheckpoint(checkpoint) {
    if (!checkpoint || !checkpoint.url) return;
    try {
      sessionStorage.setItem(
        RESUME_SESSION_KEY,
        JSON.stringify({
          targetId: checkpoint.photoId,
          ts: Date.now()
        })
      );
    } catch (_) {
      // Ignore
    }
    panelOpen = false;
    window.location.href = checkpoint.url;
  }

  function resetSessionStats() {
    state.stats.sessionReviewed = 0;
    state.stats.sessionDeleted = 0;
    sessionVisitedIds.clear();
    saveState(true);
    updateHudValues();
    if (panelOpen) renderPanel();
    showToast('Compteur de session remis à zéro', 'info');
  }

  // --- Vérification & rechargement des mises à jour ---

  function requestUpdateCheck(force = false) {
    try {
      chrome.runtime.sendMessage({ type: 'TGP_CHECK_UPDATE', force }, (info) => {
        if (chrome.runtime.lastError || !info) {
          if (force) showToast('Impossible de joindre GitHub pour vérifier les mises à jour', 'warn', 2800);
          return;
        }
        updateInfo = info;
        updateHudValues();
        if (panelOpen) renderPanel();
        if (!isPhotoView(location.href)) renderResumeCard();

        if (force) {
          if (info.error) {
            showToast('Erreur réseau lors de la vérification GitHub', 'warn', 2800);
          } else if (info.hasUpdate) {
            showToast(`🚀 Mise à jour v${info.latestVersion} disponible !`, 'success', 3600);
          } else {
            showToast(`✅ Google Photos Plus est à jour (v${info.currentVersion})`, 'success', 2600);
          }
        }
      });
    } catch (_) {
      // Ignore
    }
  }

  function requestExtensionReload() {
    showToast('🔄 Rechargement de Google Photos Plus…', 'info', 1800);
    try {
      chrome.runtime.sendMessage({ type: 'TGP_RELOAD_EXTENSION' }, () => {
        setTimeout(() => window.location.reload(), 450);
      });
    } catch (_) {
      window.location.reload();
    }
  }

  // --- Sauvegarde (Export JSON) & Restauration (Import JSON) ---

  function buildBackupPayload() {
    return {
      app: 'Google Photos Plus',
      formatVersion: 2,
      exportedAt: new Date().toISOString(),
      state,
      verifiedIds: Array.from(verifiedSet)
    };
  }

  function exportBackupToFile() {
    try {
      const payload = buildBackupPayload();
      const json = JSON.stringify(payload, null, 2);
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const stamp = new Date().toISOString().slice(0, 10);
      const a = document.createElement('a');
      a.href = url;
      a.download = `google-photos-plus-backup-${stamp}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);

      showToast(
        `💾 Sauvegarde exportée (${verifiedSet.size} vérifiées · ${state.bookmarks.length} repères)`,
        'success',
        3200
      );
    } catch (_) {
      showToast('Erreur lors de la création du fichier de sauvegarde', 'danger', 3200);
    }
  }

  function pickNewerCheckpoint(a, b) {
    if (!a) return b || null;
    if (!b) return a || null;
    return (b.savedAt || 0) > (a.savedAt || 0) ? b : a;
  }

  function importBackupFromJsonText(jsonText, mergeMode = true) {
    let parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch (_) {
      showToast('Fichier JSON invalide — impossible de lire la sauvegarde', 'danger', 3400);
      return false;
    }

    if (!parsed || typeof parsed !== 'object' || (!parsed.state && !Array.isArray(parsed.verifiedIds))) {
      showToast('Ce fichier ne semble pas être une sauvegarde Google Photos Plus', 'warn', 3400);
      return false;
    }

    const incomingState = normalizeState(parsed.state || {});
    const incomingVerified = Array.isArray(parsed.verifiedIds)
      ? parsed.verifiedIds.filter((id) => typeof id === 'string' && id.length > 0)
      : [];

    if (mergeMode) {
      const mergedDeleted = Array.from(new Set([...state.deletedIds, ...incomingState.deletedIds])).slice(
        0,
        MAX_DELETED_IDS
      );
      const deletedLookup = new Set(mergedDeleted);

      const mergedVerified = new Set(verifiedSet);
      for (const id of incomingVerified) {
        if (!deletedLookup.has(id)) mergedVerified.add(id);
      }
      for (const id of deletedLookup) mergedVerified.delete(id);
      const verifiedArr = Array.from(mergedVerified);
      verifiedSet = new Set(
        verifiedArr.length > MAX_VERIFIED_IDS ? verifiedArr.slice(verifiedArr.length - MAX_VERIFIED_IDS) : verifiedArr
      );

      const bmById = new Map();
      for (const bm of [...incomingState.bookmarks, ...state.bookmarks]) {
        if (!bm || !bm.photoId || deletedLookup.has(bm.photoId)) continue;
        const prev = bmById.get(bm.photoId);
        if (!prev || (bm.savedAt || 0) >= (prev.savedAt || 0)) {
          bmById.set(bm.photoId, { ...bm, note: bm.note || (prev && prev.note) || '' });
        }
      }
      const mergedBookmarks = Array.from(bmById.values())
        .sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0))
        .slice(0, MAX_BOOKMARKS);

      const histById = new Map();
      for (const item of [...incomingState.history, ...state.history]) {
        if (!item || !item.photoId || deletedLookup.has(item.photoId)) continue;
        const prev = histById.get(item.photoId);
        if (!prev || (item.savedAt || 0) >= (prev.savedAt || 0)) {
          histById.set(item.photoId, item);
        }
      }
      const mergedHistory = Array.from(histById.values())
        .sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0))
        .slice(0, MAX_HISTORY);

      state.autoCheckpoint = pickNewerCheckpoint(state.autoCheckpoint, incomingState.autoCheckpoint);
      state.manualCheckpoint = pickNewerCheckpoint(state.manualCheckpoint, incomingState.manualCheckpoint);
      state.bookmarks = mergedBookmarks;
      state.history = mergedHistory;
      state.deletedIds = mergedDeleted;
      state.stats.totalReviewed = Math.max(state.stats.totalReviewed || 0, incomingState.stats.totalReviewed || 0);
      state.stats.totalDeleted = Math.max(state.stats.totalDeleted || 0, incomingState.stats.totalDeleted || 0);
    } else {
      state = incomingState;
      verifiedSet = new Set(
        incomingVerified.length > MAX_VERIFIED_IDS
          ? incomingVerified.slice(incomingVerified.length - MAX_VERIFIED_IDS)
          : incomingVerified
      );
    }

    flushSaveState();
    flushSaveVerified();

    renderViewMode();
    if (panelOpen) renderPanel();
    if (!isPhotoView(location.href)) decorateGridItems();

    showToast(
      `✅ Données réimportées (${verifiedSet.size} vérifiées · ${state.bookmarks.length} repères)`,
      'success',
      3400
    );
    return true;
  }

  function promptImportBackupFile(mergeMode = true) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.style.display = 'none';
    input.addEventListener('change', () => {
      const file = input.files && input.files[0];
      input.remove();
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        importBackupFromJsonText(String(reader.result || ''), mergeMode);
      };
      reader.onerror = () => {
        showToast('Impossible de lire le fichier sélectionné', 'danger', 3000);
      };
      reader.readAsText(file, 'utf-8');
    });
    document.body.appendChild(input);
    input.click();
  }

  // --- Suivi automatique de la photo & de sa date ---

  function refreshCurrentPhotoDate(photoId) {
    if (!photoId || extractPhotoId(location.href) !== photoId) return;
    const detected = extractPhotoDateLabel(photoId);
    if (detected && detected !== currentPhotoDateText) {
      currentPhotoDateText = detected;
      updateDateBadge();

      if (state.autoCheckpoint && state.autoCheckpoint.photoId === photoId && state.autoCheckpoint.label !== detected) {
        state.autoCheckpoint.label = detected;
        const hItem = state.history.find((h) => h.photoId === photoId);
        if (hItem) hItem.label = detected;
        saveState(false);
      }
    }
  }

  function recordCurrentPhoto() {
    const url = location.href;
    if (!isPhotoView(url) || isTrashUrl(url)) return;

    const photoId = extractPhotoId(url);
    if (!photoId || state.deletedIds.includes(photoId)) return;

    const detected = extractPhotoDateLabel(photoId);
    if (detected) {
      currentPhotoDateText = detected;
    }

    const label = currentPhotoDateText || 'Photo Google Photos';
    const entry = {
      url,
      photoId,
      label,
      savedAt: Date.now()
    };

    state.autoCheckpoint = entry;
    state.history = [entry, ...state.history.filter((h) => h.photoId !== photoId)].slice(0, MAX_HISTORY);

    if (!sessionVisitedIds.has(photoId)) {
      sessionVisitedIds.add(photoId);
      state.stats.sessionReviewed += 1;
      state.stats.totalReviewed += 1;
    }

    state.stats.lastActivityAt = Date.now();
    saveState(false);
    updateHudValues();
    if (panelOpen) renderPanel();
  }

  function checkResumeFallback() {
    try {
      const raw = sessionStorage.getItem(RESUME_SESSION_KEY);
      if (!raw) return;
      const attempt = JSON.parse(raw);
      if (!attempt || Date.now() - attempt.ts > 6000) {
        sessionStorage.removeItem(RESUME_SESSION_KEY);
        return;
      }

      if (isPhotoView(location.href)) {
        sessionStorage.removeItem(RESUME_SESSION_KEY);
        showToast('✅ Reprise exactement là où vous vous êtes arrêté', 'success');
        return;
      }

      if (Date.now() - attempt.ts > 1500 && !isPhotoView(location.href)) {
        sessionStorage.removeItem(RESUME_SESSION_KEY);
        const fallback = state.history.find((h) => h.photoId !== attempt.targetId);
        if (fallback) {
          showToast('La dernière photo n\'existe plus — essayez un point précédent dans l\'historique', 'warn', 4500);
        }
      }
    } catch (_) {
      // Ignore
    }
  }

  // --- Décoration légère dans la grille (Dernier arrêt + Repères + Pastilles Vérifié) ---

  function decorateGridItems() {
    if (isPhotoView(location.href)) return;

    applyGridFilterClass();

    const autoId = state.autoCheckpoint && state.autoCheckpoint.photoId;
    const pinId = state.manualCheckpoint && state.manualCheckpoint.photoId;
    const bookmarkIds = new Set(state.bookmarks.map((b) => b.photoId));

    const existingBadges = document.querySelectorAll('.tgp-grid-badge');
    for (let i = 0; i < existingBadges.length; i++) {
      const badge = existingBadges[i];
      const bid = badge.getAttribute('data-tgp-id');
      if (bid !== autoId && bid !== pinId) {
        const parent = badge.parentElement;
        badge.remove();
        if (parent) parent.classList.remove('tgp-grid-highlighted');
      }
    }

    const links = document.querySelectorAll('a[href*="/photo/"]');
    for (let i = 0; i < links.length; i++) {
      const link = links[i];
      const pid = extractPhotoId(link.getAttribute('href') || '');
      if (!pid) continue;

      const ensurePositioned = () => {
        if (!link.dataset.tgpPosChecked) {
          link.dataset.tgpPosChecked = '1';
          if (window.getComputedStyle(link).position === 'static') {
            link.style.position = 'relative';
          }
        }
      };

      // 1. Badge "Dernier arrêt" / "Arrêt manuel" (haut gauche)
      if (pid === autoId || pid === pinId) {
        const existing = link.querySelector('.tgp-grid-badge');
        if (!existing || existing.getAttribute('data-tgp-id') !== pid) {
          if (existing) existing.remove();
          ensurePositioned();
          link.classList.add('tgp-grid-highlighted');
          const isPin = pid === pinId && pid !== autoId;
          const badge = document.createElement('div');
          badge.className = 'tgp-grid-badge' + (isPin ? ' tgp-grid-badge-pin' : '');
          badge.setAttribute('data-tgp-id', pid);
          badge.textContent = isPin ? '📌 Arrêt' : '📍 Dernier arrêt';
          link.appendChild(badge);
        }
      }

      // 2. Pastille Repère (haut droite)
      const isBookmarked = bookmarkIds.has(pid);
      let topRightBox = link.querySelector('.tgp-grid-top-right');
      if (!isBookmarked) {
        if (topRightBox) topRightBox.remove();
      } else if (!topRightBox) {
        ensurePositioned();
        topRightBox = document.createElement('div');
        topRightBox.className = 'tgp-grid-top-right';
        const bChip = document.createElement('div');
        bChip.className = 'tgp-grid-mini-chip tgp-chip-bookmark';
        bChip.textContent = '🔖';
        topRightBox.appendChild(bChip);
        link.appendChild(topRightBox);
      }

      // 3. Pastille "✓ Vérifié" (bas droite)
      const verified = verifiedSet.has(pid);
      const hasClass = link.classList.contains('tgp-grid-verified');
      if (verified && !hasClass) {
        ensurePositioned();
        link.classList.add('tgp-grid-verified');
        if (!link.querySelector('.tgp-grid-verified-chip')) {
          const chip = document.createElement('div');
          chip.className = 'tgp-grid-verified-chip';
          chip.textContent = '✓ Vérifié';
          link.appendChild(chip);
        }
      } else if (!verified && hasClass) {
        link.classList.remove('tgp-grid-verified');
        const chip = link.querySelector('.tgp-grid-verified-chip');
        if (chip) chip.remove();
      }
    }
  }

  // --- Interface utilisateur compacte ---

  function showToast(message, type = 'info', durationMs = 2000) {
    if (!ui.toast) return;
    ui.toast.textContent = message;
    ui.toast.className = 'tgp-toast tgp-toast-show';
    if (type === 'danger') ui.toast.classList.add('tgp-toast-danger');
    if (type === 'warn') ui.toast.classList.add('tgp-toast-warn');
    if (type === 'success') ui.toast.classList.add('tgp-toast-success');

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      if (ui.toast) ui.toast.classList.remove('tgp-toast-show');
    }, durationMs);
  }

  function keepFocusOnCanvas(btn) {
    btn.addEventListener('mousedown', (e) => e.preventDefault());
  }

  function updateDateBadge() {
    if (!ui.datePill || !ui.dateText) return;
    if (currentPhotoDateText) {
      ui.dateText.textContent = currentPhotoDateText;
      ui.datePill.title = `Date de la photo : ${currentPhotoDateText}`;
      ui.datePill.classList.remove('tgp-date-empty');
    } else {
      ui.dateText.textContent = 'Date ?';
      ui.datePill.title = 'Date de la photo non détectée';
      ui.datePill.classList.add('tgp-date-empty');
    }
  }

  function updateVerifiedBanner() {
    if (!ui.verifiedBanner) return;
    const inPhoto = isPhotoView(location.href);
    const inTrash = isTrashUrl(location.href);

    if (!inPhoto || inTrash || !state.settings.showVerifiedBanner) {
      ui.verifiedBanner.classList.add('tgp-hidden');
      return;
    }

    const currentId = extractPhotoId(location.href);
    const verified = isPhotoVerified(currentId);

    ui.verifiedBanner.classList.remove('tgp-hidden');
    ui.verifiedBanner.classList.toggle('tgp-is-verified', verified);
    ui.verifiedText.textContent = verified ? '✓ Vérifié' : 'Non vérifiée';
    ui.verifiedBanner.title = verified
      ? 'Photo validée — cliquez (ou touche V) pour dévalider'
      : 'Cliquez (ou touche V) pour valider cette photo';
  }

  function updateHudValues() {
    if (!ui.root) return;
    const currentId = extractPhotoId(location.href);
    const inTrash = isTrashUrl(location.href);

    const showDate = Boolean(state.settings.showDateInBar);
    ui.datePill.style.display = showDate ? '' : 'none';
    ui.sepDate.style.display = showDate ? '' : 'none';

    const showExtras = Boolean(state.settings.showExtraControlsInBar);
    ui.btnFilter.style.display = (!inTrash && showExtras) ? '' : 'none';
    ui.btnBookmark.style.display = (!inTrash && showExtras) ? '' : 'none';
    ui.btnPin.style.display = (!inTrash && showExtras) ? '' : 'none';
    ui.sep2.style.display = showExtras ? '' : 'none';
    ui.statsBox.style.display = showExtras ? '' : 'none';

    const isPinned = Boolean(state.manualCheckpoint && state.manualCheckpoint.photoId === currentId);
    ui.btnPin.classList.toggle('tgp-btn-pin-active', isPinned);
    ui.btnPin.title = isPinned
      ? 'Arrêt manuel actif sur cette photo — cliquer pour retirer (M)'
      : 'Poser un arrêt manuel de tri ici (M)';

    const isBm = isPhotoBookmarked(currentId);
    ui.btnBookmark.classList.toggle('tgp-btn-bookmark-active', isBm);
    ui.btnBookmark.title = isBm
      ? 'Photo dans vos repères — cliquer pour retirer (B)'
      : 'Ajouter aux repères indépendants (B)';

    const filterOn = Boolean(state.settings.filterUnverifiedOnly);
    ui.btnFilter.classList.toggle('tgp-btn-filter-active', filterOn);
    ui.btnFilter.title = filterOn
      ? 'Filtre actif : photos non vérifiées uniquement (F pour désactiver)'
      : 'Filtrer uniquement les photos non vérifiées (F)';

    // Signale discrètement sur le bouton ⚙️ si le filtre ou une mise à jour est disponible
    const hasUpdate = Boolean(updateInfo && updateInfo.hasUpdate);
    ui.btnPanel.classList.toggle('tgp-btn-filter-active', filterOn && !showExtras);
    ui.btnPanel.classList.toggle('tgp-btn-update-dot', hasUpdate);
    ui.btnPanel.title = hasUpdate
      ? `Mise à jour v${updateInfo.latestVersion} disponible ! Ouvrir Options`
      : (filterOn ? 'Options & Reprise (filtre Non vérifiées actif)' : 'Options, Repères, Reprise & Sauvegarde');

    ui.statReviewed.textContent = String(state.stats.sessionReviewed);
    ui.statDeleted.textContent = String(state.stats.sessionDeleted);
    updateDateBadge();
    updateVerifiedBanner();
  }

  function buildUI() {
    if (document.getElementById('tgp-root')) return;

    const root = document.createElement('div');
    root.id = 'tgp-root';

    const toast = document.createElement('div');
    toast.className = 'tgp-toast';
    root.appendChild(toast);

    // Barre HUD compacte (vue Photo)
    const hud = document.createElement('div');
    hud.className = 'tgp-hud tgp-hidden';

    const datePill = document.createElement('div');
    datePill.className = 'tgp-date-pill tgp-date-empty';
    const dateIcon = document.createElement('span');
    dateIcon.textContent = '📅';
    const dateText = document.createElement('span');
    dateText.className = 'tgp-date-text';
    dateText.textContent = '…';
    datePill.append(dateIcon, dateText);

    const sepDate = document.createElement('div');
    sepDate.className = 'tgp-sep';

    const btnPrev = document.createElement('button');
    btnPrev.className = 'tgp-btn tgp-btn-icon';
    btnPrev.type = 'button';
    btnPrev.title = 'Photo précédente (←)';
    btnPrev.textContent = '◀';
    keepFocusOnCanvas(btnPrev);
    btnPrev.addEventListener('click', () => navigatePhoto('prev'));

    const btnDelete = document.createElement('button');
    btnDelete.className = 'tgp-btn tgp-btn-delete';
    btnDelete.type = 'button';
    btnDelete.title = 'Mettre à la corbeille en 1 clic (Suppr, S ou X)';
    btnDelete.textContent = '🗑️ Suppr';
    keepFocusOnCanvas(btnDelete);
    btnDelete.addEventListener('click', () => triggerOneClickDelete());

    const btnNext = document.createElement('button');
    btnNext.className = 'tgp-btn tgp-btn-icon';
    btnNext.type = 'button';
    btnNext.title = 'Photo suivante (→ ou Espace)';
    btnNext.textContent = '▶';
    keepFocusOnCanvas(btnNext);
    btnNext.addEventListener('click', () => navigatePhoto('next'));

    const sep1 = document.createElement('div');
    sep1.className = 'tgp-sep';

    const btnFilter = document.createElement('button');
    btnFilter.className = 'tgp-btn tgp-btn-icon';
    btnFilter.type = 'button';
    btnFilter.title = 'Filtrer uniquement les photos non vérifiées (F)';
    btnFilter.textContent = '🔍';
    keepFocusOnCanvas(btnFilter);
    btnFilter.addEventListener('click', () => setFilterUnverifiedOnly(!state.settings.filterUnverifiedOnly));

    const btnBookmark = document.createElement('button');
    btnBookmark.className = 'tgp-btn tgp-btn-icon';
    btnBookmark.type = 'button';
    btnBookmark.title = 'Poser / retirer un repère indépendant (B)';
    btnBookmark.textContent = '🔖';
    keepFocusOnCanvas(btnBookmark);
    btnBookmark.addEventListener('click', () => toggleBookmarkCurrentPhoto());

    const btnPin = document.createElement('button');
    btnPin.className = 'tgp-btn tgp-btn-icon';
    btnPin.type = 'button';
    btnPin.title = 'Arrêt manuel de tri (M)';
    btnPin.textContent = '📌';
    keepFocusOnCanvas(btnPin);
    btnPin.addEventListener('click', () => pinManualCheckpoint());

    const btnPanel = document.createElement('button');
    btnPanel.className = 'tgp-btn';
    btnPanel.type = 'button';
    btnPanel.title = 'Options, Repères, Reprise & Sauvegarde';
    btnPanel.textContent = '⚙️ Options';
    keepFocusOnCanvas(btnPanel);
    btnPanel.addEventListener('click', () => {
      panelOpen = !panelOpen;
      renderPanel();
    });

    const sep2 = document.createElement('div');
    sep2.className = 'tgp-sep tgp-sep-stats';

    const statsBox = document.createElement('div');
    statsBox.className = 'tgp-stats';
    statsBox.title = 'Compteur de session (photos vues · supprimées)';
    const statReviewed = document.createElement('strong');
    statReviewed.textContent = '0';
    const statDeleted = document.createElement('strong');
    statDeleted.textContent = '0';
    statsBox.append(statReviewed, ' · ', statDeleted, '🗑️');

    const btnMin = document.createElement('button');
    btnMin.className = 'tgp-btn tgp-btn-icon';
    btnMin.type = 'button';
    btnMin.title = 'Réduire la barre (H)';
    btnMin.textContent = '─';
    keepFocusOnCanvas(btnMin);
    btnMin.addEventListener('click', () => {
      state.settings.hudMinimized = true;
      panelOpen = false;
      saveState(true);
      renderViewMode();
    });

    hud.append(
      datePill,
      sepDate,
      btnPrev,
      btnDelete,
      btnNext,
      sep1,
      btnFilter,
      btnBookmark,
      btnPin,
      btnPanel,
      sep2,
      statsBox,
      btnMin
    );
    root.appendChild(hud);

    // Bandeau Vérifié en bas à droite de l'écran (valider / dévalider)
    const verifiedBanner = document.createElement('button');
    verifiedBanner.className = 'tgp-verified-banner tgp-hidden';
    verifiedBanner.type = 'button';
    const verifiedDot = document.createElement('span');
    verifiedDot.className = 'tgp-verified-dot';
    const verifiedText = document.createElement('span');
    verifiedText.textContent = 'Non vérifiée';
    const verifiedKbd = document.createElement('span');
    verifiedKbd.className = 'tgp-kbd';
    verifiedKbd.textContent = 'V';
    verifiedBanner.append(verifiedDot, verifiedText, verifiedKbd);
    keepFocusOnCanvas(verifiedBanner);
    verifiedBanner.addEventListener('click', () => toggleCurrentPhotoVerified());
    root.appendChild(verifiedBanner);

    const hudMin = document.createElement('button');
    hudMin.className = 'tgp-hud-minimized tgp-hidden';
    hudMin.type = 'button';
    hudMin.title = 'Afficher la barre Google Photos Plus (H)';
    hudMin.textContent = '📸 Plus';
    keepFocusOnCanvas(hudMin);
    hudMin.addEventListener('click', () => {
      state.settings.hudMinimized = false;
      saveState(true);
      renderViewMode();
    });
    root.appendChild(hudMin);

    const panel = document.createElement('div');
    panel.className = 'tgp-panel tgp-hidden';
    root.appendChild(panel);

    const resumeCard = document.createElement('div');
    resumeCard.className = 'tgp-resume-card tgp-hidden';
    root.appendChild(resumeCard);

    const gridPill = document.createElement('button');
    gridPill.className = 'tgp-grid-pill tgp-hidden';
    gridPill.type = 'button';
    gridPill.textContent = '📸 Photos Plus';
    gridPill.addEventListener('click', () => {
      resumeCardDismissed = false;
      renderResumeCard();
    });
    root.appendChild(gridPill);

    document.body.appendChild(root);

    ui = {
      root,
      toast,
      hud,
      hudMin,
      panel,
      resumeCard,
      gridPill,
      verifiedBanner,
      verifiedText,
      datePill,
      dateText,
      sepDate,
      btnPrev,
      btnDelete,
      btnNext,
      btnFilter,
      btnBookmark,
      btnPin,
      btnPanel,
      sep2,
      statsBox,
      statReviewed,
      statDeleted
    };
  }

  function createCheckpointRow(title, subtitle, checkpoint, extraButton, extraClass = '') {
    const row = document.createElement('div');
    row.className = 'tgp-checkpoint-row' + (extraClass ? ` ${extraClass}` : '');

    const info = document.createElement('div');
    info.className = 'tgp-checkpoint-info';

    const lbl = document.createElement('div');
    lbl.className = 'tgp-checkpoint-label';
    lbl.textContent = title;

    const sub = document.createElement('div');
    sub.className = 'tgp-checkpoint-sub';
    sub.textContent = subtitle;

    info.append(lbl, sub);
    row.appendChild(info);

    if (extraButton) row.appendChild(extraButton);

    const goBtn = document.createElement('button');
    goBtn.className = 'tgp-btn';
    goBtn.type = 'button';
    goBtn.textContent = 'Y aller';
    keepFocusOnCanvas(goBtn);
    goBtn.addEventListener('click', () => jumpToCheckpoint(checkpoint));
    row.appendChild(goBtn);

    return row;
  }

  function renderPanel() {
    if (!ui.panel) return;
    if (!panelOpen) {
      ui.panel.classList.add('tgp-hidden');
      return;
    }

    const inPhoto = isPhotoView(location.href);
    ui.panel.classList.remove('tgp-hidden');
    ui.panel.classList.toggle('tgp-panel-grid', !inPhoto);
    ui.panel.textContent = '';

    // En-tête du panneau Options avec bouton fermer
    const panelHeader = document.createElement('div');
    panelHeader.className = 'tgp-resume-header';
    panelHeader.style.marginBottom = '10px';
    const panelTitle = document.createElement('div');
    panelTitle.className = 'tgp-resume-title';
    panelTitle.textContent = '⚙️ Options — Google Photos Plus';
    const panelClose = document.createElement('button');
    panelClose.className = 'tgp-close-btn';
    panelClose.type = 'button';
    panelClose.title = 'Fermer (Échap)';
    panelClose.textContent = '×';
    keepFocusOnCanvas(panelClose);
    panelClose.addEventListener('click', () => {
      panelOpen = false;
      renderPanel();
    });
    panelHeader.append(panelTitle, panelClose);
    ui.panel.appendChild(panelHeader);

    // Section 0 : Actions rapides sur la photo actuelle (uniquement en vue Photo)
    if (inPhoto && !isTrashUrl(location.href)) {
      const currentId = extractPhotoId(location.href);
      const isBm = isPhotoBookmarked(currentId);
      const isPinned = Boolean(state.manualCheckpoint && state.manualCheckpoint.photoId === currentId);
      const filterOn = Boolean(state.settings.filterUnverifiedOnly);

      const secQuick = document.createElement('div');
      secQuick.className = 'tgp-panel-section';

      const hQuick = document.createElement('h4');
      hQuick.className = 'tgp-panel-heading';
      hQuick.textContent = 'Actions rapides';
      secQuick.appendChild(hQuick);

      const quickRow = document.createElement('div');
      quickRow.className = 'tgp-backup-row';
      quickRow.style.marginTop = '0';

      const qFilter = document.createElement('button');
      qFilter.className = 'tgp-btn' + (filterOn ? ' tgp-btn-filter-active' : '');
      qFilter.type = 'button';
      qFilter.textContent = filterOn ? '🔍 Non vérifiées ✓' : '🔍 Non vérifiées';
      keepFocusOnCanvas(qFilter);
      qFilter.addEventListener('click', () => setFilterUnverifiedOnly(!state.settings.filterUnverifiedOnly));

      const qBm = document.createElement('button');
      qBm.className = 'tgp-btn' + (isBm ? ' tgp-btn-bookmark-active' : '');
      qBm.type = 'button';
      qBm.textContent = isBm ? '🔖 Repère actif' : '🔖 Repère';
      keepFocusOnCanvas(qBm);
      qBm.addEventListener('click', () => toggleBookmarkCurrentPhoto());

      const qPin = document.createElement('button');
      qPin.className = 'tgp-btn' + (isPinned ? ' tgp-btn-pin-active' : '');
      qPin.type = 'button';
      qPin.textContent = isPinned ? '📌 Arrêt actif' : '📌 Arrêt tri';
      keepFocusOnCanvas(qPin);
      qPin.addEventListener('click', () => pinManualCheckpoint());

      quickRow.append(qFilter, qBm, qPin);
      secQuick.appendChild(quickRow);
      ui.panel.appendChild(secQuick);
    }

    // Section 1 : Repères indépendants
    const secBookmarks = document.createElement('div');
    secBookmarks.className = 'tgp-panel-section';

    const hBm = document.createElement('h4');
    hBm.className = 'tgp-panel-heading';
    const bmTitle = document.createElement('span');
    bmTitle.textContent = `🔖 Mes repères (${state.bookmarks.length})`;
    hBm.appendChild(bmTitle);
    secBookmarks.appendChild(hBm);

    if (state.bookmarks.length > 0) {
      for (const bm of state.bookmarks) {
        const delBmBtn = document.createElement('button');
        delBmBtn.className = 'tgp-btn';
        delBmBtn.type = 'button';
        delBmBtn.textContent = '✕';
        delBmBtn.title = 'Supprimer ce repère';
        keepFocusOnCanvas(delBmBtn);
        delBmBtn.addEventListener('click', () => removeBookmarkById(bm.photoId));

        const title = bm.note ? `🔖 ${bm.note}` : `🔖 ${bm.label || 'Photo repérée'}`;
        const sub = bm.note
          ? `${bm.label || 'Photo'} · ${formatRelativeDate(bm.savedAt)}`
          : `Posé ${formatRelativeDate(bm.savedAt)}`;

        secBookmarks.appendChild(
          createCheckpointRow(title, sub, bm, delBmBtn, 'tgp-bookmark-row')
        );
      }
    } else {
      const emptyBm = document.createElement('div');
      emptyBm.className = 'tgp-checkpoint-sub';
      emptyBm.textContent = 'Aucun repère posé (touche B ou note ci-dessous).';
      secBookmarks.appendChild(emptyBm);
    }

    if (inPhoto) {
      const bmInputRow = document.createElement('div');
      bmInputRow.className = 'tgp-bookmark-input-row';
      const bmInput = document.createElement('input');
      bmInput.className = 'tgp-bookmark-input';
      bmInput.type = 'text';
      bmInput.placeholder = 'Note de repère (ex: À retoucher, Album…)';
      const bmAddBtn = document.createElement('button');
      bmAddBtn.className = 'tgp-btn tgp-btn-primary';
      bmAddBtn.type = 'button';
      bmAddBtn.textContent = '+ Repère';
      keepFocusOnCanvas(bmAddBtn);
      bmAddBtn.addEventListener('click', () => {
        toggleBookmarkCurrentPhoto(bmInput.value);
        bmInput.value = '';
      });
      bmInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          toggleBookmarkCurrentPhoto(bmInput.value);
          bmInput.value = '';
        }
      });
      bmInputRow.append(bmInput, bmAddBtn);
      secBookmarks.appendChild(bmInputRow);
    }
    ui.panel.appendChild(secBookmarks);

    // Section 2 : Points de reprise du tri
    const secPoints = document.createElement('div');
    secPoints.className = 'tgp-panel-section';

    const h1 = document.createElement('h4');
    h1.className = 'tgp-panel-heading';
    h1.textContent = 'Points de reprise du tri';
    secPoints.appendChild(h1);

    if (state.autoCheckpoint) {
      secPoints.appendChild(
        createCheckpointRow(
          `📍 Dernier arrêt : ${state.autoCheckpoint.label}`,
          `Enregistré ${formatRelativeDate(state.autoCheckpoint.savedAt)}`,
          state.autoCheckpoint
        )
      );
    }

    if (state.manualCheckpoint) {
      const clearPinBtn = document.createElement('button');
      clearPinBtn.className = 'tgp-btn';
      clearPinBtn.type = 'button';
      clearPinBtn.textContent = '✕';
      clearPinBtn.title = 'Retirer l\'arrêt manuel';
      keepFocusOnCanvas(clearPinBtn);
      clearPinBtn.addEventListener('click', () => {
        state.manualCheckpoint = null;
        saveState(true);
        updateHudValues();
        renderPanel();
      });

      secPoints.appendChild(
        createCheckpointRow(
          `📌 Arrêt manuel : ${state.manualCheckpoint.label}`,
          `Posé ${formatRelativeDate(state.manualCheckpoint.savedAt)}`,
          state.manualCheckpoint,
          clearPinBtn
        )
      );
    }

    if (!state.autoCheckpoint && !state.manualCheckpoint) {
      const empty = document.createElement('div');
      empty.className = 'tgp-checkpoint-sub';
      empty.textContent = 'Aucun point de reprise enregistré pour le moment.';
      secPoints.appendChild(empty);
    }

    ui.panel.appendChild(secPoints);

    // Section 3 : Dernières photos parcourues
    if (state.history.length > 1) {
      const secHist = document.createElement('div');
      secHist.className = 'tgp-panel-section';

      const h2 = document.createElement('h4');
      h2.className = 'tgp-panel-heading';
      h2.textContent = 'Dernières photos parcourues';
      secHist.appendChild(h2);

      const recent = state.history.slice(0, 4);
      for (const item of recent) {
        const badge = verifiedSet.has(item.photoId) ? '✓ ' : '';
        secHist.appendChild(
          createCheckpointRow(`${badge}${item.label || 'Photo'}`, formatRelativeDate(item.savedAt), item)
        );
      }
      ui.panel.appendChild(secHist);
    }

    // Section 4 : Options
    const secOpt = document.createElement('div');
    secOpt.className = 'tgp-panel-section';

    const h3 = document.createElement('h4');
    h3.className = 'tgp-panel-heading';
    h3.textContent = 'Options de tri';
    secOpt.appendChild(h3);

    const makeToggle = (labelText, checked, onChange) => {
      const lbl = document.createElement('label');
      lbl.className = 'tgp-toggle-row';
      const txt = document.createElement('span');
      txt.textContent = labelText;
      const inp = document.createElement('input');
      inp.type = 'checkbox';
      inp.checked = Boolean(checked);
      inp.addEventListener('change', () => onChange(inp.checked));
      lbl.append(txt, inp);
      return lbl;
    };

    secOpt.appendChild(
      makeToggle(
        'Filtre : photos non vérifiées uniquement',
        state.settings.filterUnverifiedOnly,
        (v) => setFilterUnverifiedOnly(v)
      )
    );

    secOpt.appendChild(
      makeToggle(
        'Valider « Vérifié » automatiquement en passant à la suivante',
        state.settings.autoVerifyOnNext,
        (v) => {
          state.settings.autoVerifyOnNext = v;
          saveState(true);
          showToast(
            v ? 'Validation auto au passage activée' : 'Validation uniquement manuelle (touche V)',
            'info'
          );
        }
      )
    );

    secOpt.appendChild(
      makeToggle(
        'Suppression directe en 1 clic (sans popup)',
        state.settings.autoConfirmDelete,
        (v) => {
          state.settings.autoConfirmDelete = v;
          saveState(true);
          showToast(
            v ? 'Suppression directe en 1 clic activée' : 'Confirmation Google Photos réactivée',
            'info'
          );
        }
      )
    );

    secOpt.appendChild(
      makeToggle(
        'Afficher la date de la photo dans la barre',
        state.settings.showDateInBar,
        (v) => {
          state.settings.showDateInBar = v;
          saveState(true);
          updateHudValues();
        }
      )
    );

    secOpt.appendChild(
      makeToggle(
        'Afficher le bandeau vert « ✓ Vérifié » en bas à droite',
        state.settings.showVerifiedBanner,
        (v) => {
          state.settings.showVerifiedBanner = v;
          saveState(true);
          updateHudValues();
        }
      )
    );

    secOpt.appendChild(
      makeToggle(
        'Afficher les boutons avancés dans la barre (🔍 🔖 📌 compteur)',
        state.settings.showExtraControlsInBar,
        (v) => {
          state.settings.showExtraControlsInBar = v;
          saveState(true);
          updateHudValues();
        }
      )
    );

    secOpt.appendChild(
      makeToggle(
        'Vérifier automatiquement les mises à jour sur GitHub',
        state.settings.autoCheckUpdates,
        (v) => {
          state.settings.autoCheckUpdates = v;
          saveState(true);
          if (v) requestUpdateCheck(false);
        }
      )
    );

    const resetRow = document.createElement('div');
    resetRow.style.marginTop = '8px';
    resetRow.style.display = 'flex';
    resetRow.style.justifyContent = 'space-between';
    resetRow.style.alignItems = 'center';
    resetRow.style.gap = '8px';

    const totalInfo = document.createElement('span');
    totalInfo.className = 'tgp-checkpoint-sub';
    totalInfo.textContent = `${verifiedSet.size} vérifiées · ${state.stats.totalDeleted} supprimées · ${state.bookmarks.length} repères`;

    const resetBtn = document.createElement('button');
    resetBtn.className = 'tgp-btn';
    resetBtn.type = 'button';
    resetBtn.textContent = 'RAZ session';
    keepFocusOnCanvas(resetBtn);
    resetBtn.addEventListener('click', resetSessionStats);

    resetRow.append(totalInfo, resetBtn);
    secOpt.appendChild(resetRow);
    ui.panel.appendChild(secOpt);

    // Section 5 : Sauvegarde & Restauration
    const secBackup = document.createElement('div');
    secBackup.className = 'tgp-panel-section';

    const hBackup = document.createElement('h4');
    hBackup.className = 'tgp-panel-heading';
    hBackup.textContent = '💾 Sauvegarde & Restauration';
    secBackup.appendChild(hBackup);

    let importMergeMode = true;
    secBackup.appendChild(
      makeToggle('Fusionner à l\'import (ne rien écraser)', importMergeMode, (v) => {
        importMergeMode = v;
      })
    );

    const backupRow = document.createElement('div');
    backupRow.className = 'tgp-backup-row';

    const exportBtn = document.createElement('button');
    exportBtn.className = 'tgp-btn tgp-btn-primary';
    exportBtn.type = 'button';
    exportBtn.textContent = '⬇ Sauvegarder (.json)';
    keepFocusOnCanvas(exportBtn);
    exportBtn.addEventListener('click', () => exportBackupToFile());

    const importBtn = document.createElement('button');
    importBtn.className = 'tgp-btn';
    importBtn.type = 'button';
    importBtn.textContent = '⬆ Réimporter (.json)';
    keepFocusOnCanvas(importBtn);
    importBtn.addEventListener('click', () => promptImportBackupFile(importMergeMode));

    backupRow.append(exportBtn, importBtn);
    secBackup.appendChild(backupRow);
    ui.panel.appendChild(secBackup);

    // Section 5b : Mises à jour automatiques
    const secUpdate = document.createElement('div');
    secUpdate.className = 'tgp-panel-section';

    const curVer = (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getManifest)
      ? chrome.runtime.getManifest().version
      : '2.1.0';
    const hUpd = document.createElement('h4');
    hUpd.className = 'tgp-panel-heading';
    const updTitle = document.createElement('span');
    updTitle.textContent = '🔄 Mises à jour';
    const updVer = document.createElement('span');
    updVer.textContent = `v${curVer}`;
    hUpd.append(updTitle, updVer);
    secUpdate.appendChild(hUpd);

    if (updateInfo && updateInfo.hasUpdate) {
      const updBox = document.createElement('div');
      updBox.className = 'tgp-update-alert';
      const updMsg = document.createElement('div');
      updMsg.textContent = `🚀 Nouvelle version v${updateInfo.latestVersion} disponible !`;
      const updHint = document.createElement('div');
      updHint.className = 'tgp-checkpoint-sub';
      updHint.style.marginTop = '3px';
      updHint.textContent = 'Elle s\'appliquera automatiquement au prochain lancement de Google Photos Plus (ou cliquez Recharger si déjà téléchargée).';
      updBox.append(updMsg, updHint);
      secUpdate.appendChild(updBox);
    }

    const updRow = document.createElement('div');
    updRow.className = 'tgp-backup-row';

    const checkUpdBtn = document.createElement('button');
    checkUpdBtn.className = 'tgp-btn';
    checkUpdBtn.type = 'button';
    checkUpdBtn.textContent = '🔎 Vérifier';
    keepFocusOnCanvas(checkUpdBtn);
    checkUpdBtn.addEventListener('click', () => requestUpdateCheck(true));
    updRow.appendChild(checkUpdBtn);

    if (updateInfo && updateInfo.hasUpdate && updateInfo.releaseUrl) {
      const dlBtn = document.createElement('button');
      dlBtn.className = 'tgp-btn tgp-btn-primary';
      dlBtn.type = 'button';
      dlBtn.textContent = `⬇ v${updateInfo.latestVersion}`;
      keepFocusOnCanvas(dlBtn);
      dlBtn.addEventListener('click', () => window.open(updateInfo.releaseUrl, '_blank', 'noopener'));
      updRow.appendChild(dlBtn);
    }

    const reloadBtn = document.createElement('button');
    reloadBtn.className = 'tgp-btn';
    reloadBtn.type = 'button';
    reloadBtn.title = 'Recharger l\'extension après une mise à jour sur disque';
    reloadBtn.textContent = '↻ Recharger';
    keepFocusOnCanvas(reloadBtn);
    reloadBtn.addEventListener('click', () => requestExtensionReload());
    updRow.appendChild(reloadBtn);

    secUpdate.appendChild(updRow);
    ui.panel.appendChild(secUpdate);

    // Section 6 : Raccourcis clavier
    const secKeys = document.createElement('div');
    secKeys.className = 'tgp-panel-section';

    const h4 = document.createElement('h4');
    h4.className = 'tgp-panel-heading';
    h4.textContent = 'Raccourcis clavier';
    secKeys.appendChild(h4);

    const grid = document.createElement('div');
    grid.className = 'tgp-shortcuts';
    const shortcuts = [
      ['Suivante', '→ / Espace'],
      ['Précédente', '←'],
      ['Supprimer', 'Suppr / S / X'],
      ['Valider / Dévalider', 'V'],
      ['Filtre non vérifiées', 'F'],
      ['Repère', 'B'],
      ['Arrêt manuel', 'M'],
      ['Masquer la barre', 'H']
    ];
    for (const [desc, key] of shortcuts) {
      const item = document.createElement('div');
      item.className = 'tgp-shortcut-item';
      const spanDesc = document.createElement('span');
      spanDesc.textContent = desc;
      const spanKey = document.createElement('span');
      spanKey.className = 'tgp-kbd';
      spanKey.textContent = key;
      item.append(spanDesc, spanKey);
      grid.appendChild(item);
    }
    secKeys.appendChild(grid);
    ui.panel.appendChild(secKeys);
  }

  function renderResumeCard() {
    if (!ui.resumeCard || !ui.gridPill) return;

    if (isPhotoView(location.href)) {
      ui.resumeCard.classList.add('tgp-hidden');
      ui.gridPill.classList.add('tgp-hidden');
      return;
    }

    if (resumeCardDismissed) {
      ui.resumeCard.classList.add('tgp-hidden');
      ui.gridPill.classList.remove('tgp-hidden');
      ui.gridPill.textContent = state.settings.filterUnverifiedOnly
        ? `🔍 Non vérifiées (${verifiedSet.size} ✓)`
        : '📸 Photos Plus';
      return;
    }

    ui.gridPill.classList.add('tgp-hidden');
    ui.resumeCard.classList.remove('tgp-hidden');
    ui.resumeCard.textContent = '';

    const cp = state.autoCheckpoint;
    const pin = state.manualCheckpoint;
    const latestBookmark = state.bookmarks[0] || null;
    const filterOn = Boolean(state.settings.filterUnverifiedOnly);

    const header = document.createElement('div');
    header.className = 'tgp-resume-header';

    const title = document.createElement('div');
    title.className = 'tgp-resume-title';
    title.textContent = '📸 Google Photos Plus';

    const closeBtn = document.createElement('button');
    closeBtn.className = 'tgp-close-btn';
    closeBtn.type = 'button';
    closeBtn.title = 'Réduire';
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', () => {
      resumeCardDismissed = true;
      renderResumeCard();
    });

    header.append(title, closeBtn);
    ui.resumeCard.appendChild(header);

    if (updateInfo && updateInfo.hasUpdate) {
      const updNotice = document.createElement('div');
      updNotice.className = 'tgp-update-alert';
      updNotice.style.marginBottom = '8px';
      const uLine = document.createElement('div');
      uLine.textContent = `🚀 Mise à jour v${updateInfo.latestVersion} disponible`;
      const uBtns = document.createElement('div');
      uBtns.className = 'tgp-backup-row';
      uBtns.style.marginTop = '5px';

      const uOpen = document.createElement('button');
      uOpen.className = 'tgp-btn tgp-btn-primary';
      uOpen.type = 'button';
      uOpen.textContent = 'Voir sur GitHub';
      uOpen.addEventListener('click', () => {
        window.open(updateInfo.releaseUrl || 'https://github.com/furcy75/Google_Photos_Plus/releases/latest', '_blank', 'noopener');
      });

      const uReload = document.createElement('button');
      uReload.className = 'tgp-btn';
      uReload.type = 'button';
      uReload.textContent = '↻ Recharger';
      uReload.addEventListener('click', () => requestExtensionReload());

      uBtns.append(uOpen, uReload);
      updNotice.append(uLine, uBtns);
      ui.resumeCard.appendChild(updNotice);
    }

    const meta = document.createElement('div');
    meta.className = 'tgp-resume-meta';

    if (cp) {
      meta.append('Arrêt : ');
      const b1 = document.createElement('strong');
      b1.textContent = formatRelativeDate(cp.savedAt);
      meta.appendChild(b1);
      if (cp.label) {
        meta.appendChild(document.createElement('br'));
        meta.append(cp.label);
      }
      meta.appendChild(document.createElement('br'));
      meta.append(`${verifiedSet.size} ✓ · ${state.stats.totalDeleted} 🗑️` + (state.bookmarks.length ? ` · ${state.bookmarks.length} 🔖` : ''));
    } else {
      meta.textContent = 'Ouvrez une photo pour démarrer le tri rapide.';
    }

    ui.resumeCard.appendChild(meta);

    const filterBar = document.createElement('label');
    filterBar.className = 'tgp-filter-bar' + (filterOn ? ' tgp-filter-bar-on' : '');
    const filterTxt = document.createElement('span');
    filterTxt.textContent = `🔍 Masquer les vérifiées (${verifiedSet.size} ✓)`;
    const filterCb = document.createElement('input');
    filterCb.type = 'checkbox';
    filterCb.checked = filterOn;
    filterCb.addEventListener('change', () => setFilterUnverifiedOnly(filterCb.checked));
    filterBar.append(filterTxt, filterCb);
    ui.resumeCard.appendChild(filterBar);

    const actions = document.createElement('div');
    actions.className = 'tgp-resume-actions';

    if (cp) {
      const resumeBtn = document.createElement('button');
      resumeBtn.className = 'tgp-btn tgp-btn-primary';
      resumeBtn.type = 'button';
      resumeBtn.textContent = '▶ Reprendre';
      resumeBtn.addEventListener('click', () => jumpToCheckpoint(cp));
      actions.appendChild(resumeBtn);
    }

    const nextUnvBtn = document.createElement('button');
    nextUnvBtn.className = 'tgp-btn';
    nextUnvBtn.type = 'button';
    nextUnvBtn.title = 'Ouvrir la première photo non vérifiée visible';
    nextUnvBtn.textContent = '✨ Non vérifiée';
    nextUnvBtn.addEventListener('click', () => openFirstUnverifiedInGrid());
    actions.appendChild(nextUnvBtn);

    if (latestBookmark) {
      const bmBtn = document.createElement('button');
      bmBtn.className = 'tgp-btn';
      bmBtn.type = 'button';
      bmBtn.title = `Dernier repère : ${latestBookmark.note || latestBookmark.label}`;
      bmBtn.textContent = `🔖 (${state.bookmarks.length})`;
      bmBtn.addEventListener('click', () => jumpToCheckpoint(latestBookmark));
      actions.appendChild(bmBtn);
    }

    if (pin && (!cp || pin.photoId !== cp.photoId)) {
      const pinBtn = document.createElement('button');
      pinBtn.className = 'tgp-btn';
      pinBtn.type = 'button';
      pinBtn.title = 'Aller à l\'arrêt manuel du tri';
      pinBtn.textContent = '📌';
      pinBtn.addEventListener('click', () => jumpToCheckpoint(pin));
      actions.appendChild(pinBtn);
    }

    const gridOptionsBtn = document.createElement('button');
    gridOptionsBtn.className = 'tgp-btn' + (updateInfo && updateInfo.hasUpdate ? ' tgp-btn-update-dot' : '');
    gridOptionsBtn.type = 'button';
    gridOptionsBtn.title = 'Ouvrir les options, repères, sauvegardes et mises à jour';
    gridOptionsBtn.textContent = '⚙️ Options';
    gridOptionsBtn.addEventListener('click', () => {
      panelOpen = !panelOpen;
      renderPanel();
    });
    actions.appendChild(gridOptionsBtn);

    ui.resumeCard.appendChild(actions);

    const backupRow = document.createElement('div');
    backupRow.className = 'tgp-resume-backup-row';

    const gridExportBtn = document.createElement('button');
    gridExportBtn.className = 'tgp-btn';
    gridExportBtn.type = 'button';
    gridExportBtn.title = 'Télécharger une sauvegarde JSON';
    gridExportBtn.textContent = '⬇ Sauvegarder';
    gridExportBtn.addEventListener('click', () => exportBackupToFile());

    const gridImportBtn = document.createElement('button');
    gridImportBtn.className = 'tgp-btn';
    gridImportBtn.type = 'button';
    gridImportBtn.title = 'Réimporter un fichier de sauvegarde JSON';
    gridImportBtn.textContent = '⬆ Réimporter';
    gridImportBtn.addEventListener('click', () => promptImportBackupFile(true));

    backupRow.append(gridExportBtn, gridImportBtn);
    ui.resumeCard.appendChild(backupRow);
  }

  function renderViewMode() {
    if (!ui.root) return;

    const inPhoto = isPhotoView(location.href);
    const inTrash = isTrashUrl(location.href);

    applyGridFilterClass();

    if (inPhoto) {
      resumeCardDismissed = false;
      ui.resumeCard.classList.add('tgp-hidden');
      ui.gridPill.classList.add('tgp-hidden');

      if (state.settings.hudMinimized) {
        ui.hud.classList.add('tgp-hidden');
        ui.hudMin.classList.remove('tgp-hidden');
      } else {
        ui.hud.classList.remove('tgp-hidden');
        ui.hudMin.classList.add('tgp-hidden');
      }

      ui.btnDelete.style.display = inTrash ? 'none' : '';
      updateHudValues();
      if (panelOpen) renderPanel();
    } else {
      stopFilterSkip();
      ui.hud.classList.add('tgp-hidden');
      ui.hudMin.classList.add('tgp-hidden');
      ui.verifiedBanner.classList.add('tgp-hidden');
      renderResumeCard();
      renderPanel();
    }
  }

  // --- Raccourcis clavier ---

  function onKeyDown(e) {
    if (e.ctrlKey || e.altKey || e.metaKey) return;

    const key = e.key;
    if (
      key !== 'Delete' &&
      key !== 's' &&
      key !== 'S' &&
      key !== 'x' &&
      key !== 'X' &&
      key !== ' ' &&
      key !== 'v' &&
      key !== 'V' &&
      key !== 'b' &&
      key !== 'B' &&
      key !== 'f' &&
      key !== 'F' &&
      key !== 'm' &&
      key !== 'M' &&
      key !== 'h' &&
      key !== 'H' &&
      key !== 'Escape' &&
      key !== 'ArrowRight' &&
      key !== 'ArrowLeft'
    ) {
      return;
    }

    if (isTypingInField(e.target) || isTypingInField(document.activeElement)) {
      return;
    }

    if (key === 'Escape' && panelOpen) {
      panelOpen = false;
      renderPanel();
      return;
    }

    if (!isPhotoView(location.href)) return;
    if (hasOpenDialogFast()) return;

    if (key === 'Delete' || key === 's' || key === 'S' || key === 'x' || key === 'X') {
      e.preventDefault();
      e.stopPropagation();
      triggerOneClickDelete();
      return;
    }

    if (key === 'v' || key === 'V') {
      e.preventDefault();
      e.stopPropagation();
      toggleCurrentPhotoVerified();
      return;
    }

    if (key === 'b' || key === 'B') {
      e.preventDefault();
      e.stopPropagation();
      toggleBookmarkCurrentPhoto();
      return;
    }

    if (key === 'f' || key === 'F') {
      e.preventDefault();
      e.stopPropagation();
      setFilterUnverifiedOnly(!state.settings.filterUnverifiedOnly);
      return;
    }

    if (key === ' ' && !isVideoVisible()) {
      e.preventDefault();
      e.stopPropagation();
      navigatePhoto('next');
      return;
    }

    if (key === 'm' || key === 'M') {
      e.preventDefault();
      e.stopPropagation();
      pinManualCheckpoint();
      return;
    }

    if (key === 'h' || key === 'H') {
      e.preventDefault();
      e.stopPropagation();
      state.settings.hudMinimized = !state.settings.hudMinimized;
      if (state.settings.hudMinimized) panelOpen = false;
      saveState(true);
      renderViewMode();
      return;
    }

    if (key === 'ArrowRight' || key === 'ArrowLeft') {
      const urlBefore = location.href;
      const dir = key === 'ArrowRight' ? 'next' : 'prev';

      if (dir === 'next' && state.settings.autoVerifyOnNext && !isTrashUrl(urlBefore)) {
        const currentId = extractPhotoId(urlBefore);
        if (currentId) setPhotoVerified(currentId, true, true);
      }

      startFilterSkipIfNeeded(dir);

      setTimeout(() => {
        if (location.href === urlBefore && isPhotoView(location.href) && !hasOpenDialogFast()) {
          const btn = findNavButton(dir);
          if (btn) btn.click();
        }
      }, 280);
    }
  }

  // --- Détection des changements d'URL ---

  function handleRouteChange() {
    clearTimeout(urlSettleTimer);
    clearTimeout(dateRetryTimer1);
    clearTimeout(dateRetryTimer2);

    const url = location.href;
    if (isPhotoView(url)) {
      const photoId = extractPhotoId(url);
      currentPhotoDateText = extractPhotoDateLabel(photoId);
      renderViewMode();

      if (filterSkipState.active && state.settings.filterUnverifiedOnly && isPhotoVerified(photoId)) {
        processFilterSkipOnPhoto(photoId);
        return;
      }
      stopFilterSkip();

      urlSettleTimer = setTimeout(() => {
        recordCurrentPhoto();
        checkResumeFallback();
      }, 280);

      if (!currentPhotoDateText) {
        dateRetryTimer1 = setTimeout(() => refreshCurrentPhotoDate(photoId), 320);
        dateRetryTimer2 = setTimeout(() => refreshCurrentPhotoDate(photoId), 900);
      }
    } else {
      currentPhotoDateText = '';
      renderViewMode();
      setTimeout(() => {
        checkResumeFallback();
        decorateGridItems();
      }, 350);
    }
  }

  function startUrlWatcher() {
    setInterval(() => {
      if (location.href !== lastUrl) {
        lastUrl = location.href;
        handleRouteChange();
      }
    }, 180);

    window.addEventListener('popstate', () => {
      if (location.href !== lastUrl) {
        lastUrl = location.href;
        handleRouteChange();
      }
    });

    window.addEventListener(
      'scroll',
      () => {
        if (isPhotoView(location.href)) return;
        clearTimeout(scrollDecorateTimer);
        scrollDecorateTimer = setTimeout(decorateGridItems, 380);
      },
      { passive: true, capture: true }
    );
  }

  try {
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (Date.now() - lastSelfSaveAt < 550) return;
      if (areaName === 'local') {
        if (changes[STORAGE_KEY]) {
          state = normalizeState(changes[STORAGE_KEY].newValue);
        }
        if (changes[VERIFIED_STORAGE_KEY] && Array.isArray(changes[VERIFIED_STORAGE_KEY].newValue)) {
          verifiedSet = new Set(changes[VERIFIED_STORAGE_KEY].newValue);
        }
        renderViewMode();
        if (!isPhotoView(location.href)) decorateGridItems();
      }
    });
  } catch (_) {
    // Ignore
  }

  window.addEventListener('pagehide', () => {
    if (saveDebounceTimer) flushSaveState();
    if (verifiedSaveTimer) flushSaveVerified();
  });

  // --- Initialisation ---

  async function init() {
    await loadState();
    buildUI();
    document.addEventListener('keydown', onKeyDown, true);
    startUrlWatcher();
    handleRouteChange();
    if (state.settings.autoCheckUpdates) {
      setTimeout(() => requestUpdateCheck(false), 1800);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
