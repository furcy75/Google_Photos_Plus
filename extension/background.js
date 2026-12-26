(() => {
  'use strict';

  const REPO = 'furcy75/google-photos-plus';
  const LATEST_RELEASE_API = `https://api.github.com/repos/${REPO}/releases/latest`;
  const FALLBACK_RELEASES_URL = `https://github.com/${REPO}/releases/latest`;
  const STORAGE_KEY = 'tgp_state_v1';
  const UPDATE_STORAGE_KEY = 'tgp_update_v1';
  const CHECK_INTERVAL_MS = 24 * 60 * 60 * 1000; // 24 heures

  function compareSemver(a, b) {
    const pa = String(a || '').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
    const pb = String(b || '').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
    for (let i = 0; i < 3; i++) {
      const diff = (pa[i] || 0) - (pb[i] || 0);
      if (diff !== 0) return diff;
    }
    return 0;
  }

  function getLocalData(keys) {
    return new Promise((resolve) => {
      chrome.storage.local.get(keys, (res) => resolve(res || {}));
    });
  }

  function setLocalData(obj) {
    return new Promise((resolve) => {
      chrome.storage.local.set(obj, () => resolve());
    });
  }

  async function checkForUpdates(force = false) {
    const currentVersion = chrome.runtime.getManifest().version || '0.0.0';
    const data = await getLocalData([STORAGE_KEY, UPDATE_STORAGE_KEY]);
    const state = data[STORAGE_KEY];
    const cached = data[UPDATE_STORAGE_KEY];

    const autoEnabled = !(state && state.settings && state.settings.autoCheckUpdates === false);
    if (!force && !autoEnabled) {
      return cached || {
        currentVersion,
        latestVersion: currentVersion,
        hasUpdate: false,
        releaseUrl: FALLBACK_RELEASES_URL,
        checkedAt: 0
      };
    }

    if (
      !force &&
      cached &&
      cached.checkedAt &&
      Date.now() - cached.checkedAt < CHECK_INTERVAL_MS &&
      cached.currentVersion === currentVersion
    ) {
      return cached;
    }

    try {
      const resp = await fetch(LATEST_RELEASE_API, {
        headers: { Accept: 'application/vnd.github+json' },
        cache: 'no-store'
      });

      if (!resp.ok) {
        return {
          ...(cached || {}),
          currentVersion,
          hasUpdate: cached && cached.latestVersion ? compareSemver(cached.latestVersion, currentVersion) > 0 : false,
          error: `HTTP ${resp.status}`
        };
      }

      const release = await resp.json();
      const latestVersion = String(release.tag_name || '').replace(/^v/i, '').trim() || currentVersion;
      const hasUpdate = compareSemver(latestVersion, currentVersion) > 0;
      const info = {
        currentVersion,
        latestVersion,
        hasUpdate,
        releaseUrl: release.html_url || FALLBACK_RELEASES_URL,
        releaseName: release.name || `v${latestVersion}`,
        checkedAt: Date.now(),
        error: ''
      };

      await setLocalData({ [UPDATE_STORAGE_KEY]: info });
      return info;
    } catch (_) {
      return {
        ...(cached || {}),
        currentVersion,
        hasUpdate: cached && cached.latestVersion ? compareSemver(cached.latestVersion, currentVersion) > 0 : false,
        error: 'network'
      };
    }
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!message || typeof message !== 'object') return false;

    if (message.type === 'TGP_CHECK_UPDATE') {
      checkForUpdates(Boolean(message.force)).then((info) => sendResponse(info));
      return true;
    }

    if (message.type === 'TGP_RELOAD_EXTENSION') {
      sendResponse({ ok: true });
      setTimeout(() => chrome.runtime.reload(), 120);
      return false;
    }

    return false;
  });

  chrome.runtime.onInstalled.addListener(() => {
    checkForUpdates(false);
  });

  chrome.runtime.onStartup.addListener(() => {
    checkForUpdates(false);
  });
})();
