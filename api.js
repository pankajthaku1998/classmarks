/**
 * ClassMark API Bridge (api.js)
 * Connects the static HTML/JS app (local or hosted on GitHub Pages)
 * to Google Apps Script (Code.gs) and the Master Config Google Sheet.
 */
(function (global) {
  'use strict';

  // You can set your deployed Google Apps Script Web App URL here
  // OR in index.html (window.CLASSMARK_CONFIG.GOOGLE_SCRIPT_URL)
  // OR inside the Admin Dashboard -> Google Sheets & Admin Account.
  const DEFAULT_GOOGLE_SCRIPT_URL =
    'https://script.google.com/macros/s/AKfycbw00Qzj7xOR9oRtDr2fbkEMnYkPn-fxt3f6H4A9o7Gh4WoDUrnKpyP-IAFNgRET5ex8iA/exec';

  const CONFIG_STORAGE_KEY = 'classmark_config_v2';

  function loadStoredConfig() {
    try {
      const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
      return raw ? JSON.parse(raw) : { gasUrl: '', autoSync: true };
    } catch (e) {
      return { gasUrl: '', autoSync: true };
    }
  }

  function saveStoredConfig(cfg) {
    try {
      localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(cfg));
    } catch (e) {
      // Ignore storage quota errors
    }
  }

  function isHostedInAppsScript() {
    return typeof global.google !== 'undefined' &&
      global.google.script &&
      global.google.script.run;
  }

  function getScriptUrl(overrideUrl) {
    if (overrideUrl && String(overrideUrl).trim()) {
      return String(overrideUrl).trim();
    }
    const stored = loadStoredConfig();
    if (stored.gasUrl && String(stored.gasUrl).trim()) {
      return String(stored.gasUrl).trim();
    }
    const htmlCfg = global.CLASSMARK_CONFIG || {};
    if (htmlCfg.GOOGLE_SCRIPT_URL && String(htmlCfg.GOOGLE_SCRIPT_URL).trim()) {
      return String(htmlCfg.GOOGLE_SCRIPT_URL).trim();
    }
    return DEFAULT_GOOGLE_SCRIPT_URL;
  }

  function parseGasResponse(text) {
    const trimmed = String(text || '').trim();
    if (!trimmed) {
      throw new Error('Empty response received from Google Apps Script.');
    }
    if (/^(<!doctype|<html)/i.test(trimmed)) {
      throw new Error(
        'Google Apps Script returned a login/HTML page instead of JSON. ' +
        'In Apps Script Deploy settings, set "Execute as: Me" and "Who has access: Anyone", then deploy a New version.'
      );
    }
    try {
      return JSON.parse(trimmed);
    } catch (err) {
      throw new Error('Invalid JSON response from Google Apps Script.');
    }
  }

  async function requestGet(action, overrideUrl) {
    const baseUrl = getScriptUrl(overrideUrl);
    if (!baseUrl) {
      throw new Error('Google Apps Script Web App URL is not configured.');
    }

    const sep = baseUrl.includes('?') ? '&' : '?';
    const fullUrl = `${baseUrl}${sep}action=${encodeURIComponent(action)}&_t=${Date.now()}`;

    const response = await fetch(fullUrl, {
      method: 'GET',
      mode: 'cors',
      credentials: 'omit',
      redirect: 'follow',
      cache: 'no-store'
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} from Google Apps Script.`);
    }

    const text = await response.text();
    return parseGasResponse(text);
  }

  async function requestPost(action, payloadObj, overrideUrl) {
    const baseUrl = getScriptUrl(overrideUrl);
    if (!baseUrl) {
      throw new Error('Google Apps Script Web App URL is not configured.');
    }

    const response = await fetch(baseUrl, {
      method: 'POST',
      mode: 'cors',
      credentials: 'omit',
      redirect: 'follow',
      cache: 'no-store',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, ...(payloadObj || {}) })
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} from Google Apps Script.`);
    }

    const text = await response.text();
    return parseGasResponse(text);
  }

  function runAppsScriptFn(fnName, args) {
    return new Promise((resolve, reject) => {
      const runner = global.google.script.run
        .withSuccessHandler(resolve)
        .withFailureHandler(reject);
      runner[fnName].apply(runner, args || []);
    });
  }

  async function call(action, payloadObj, overrideUrl) {
    if (isHostedInAppsScript()) {
      switch (action) {
        case 'ping':
          return { ok: true, message: 'Connected via Google Apps Script.' };
        case 'getConfig':
          return runAppsScriptFn('getPortalConfig', []);
        case 'saveConfig':
          return runAppsScriptFn('savePortalConfig', [payloadObj.config, payloadObj.token]);
        case 'listAllRecords':
          return runAppsScriptFn('listAllRecords', []);
        case 'listSessions':
          return runAppsScriptFn('listSessionWorkbooks', []);
        case 'saveMarks':
          return runAppsScriptFn('saveClassMarks', [payloadObj]);
        case 'loadMarks':
          return runAppsScriptFn('loadClassMarks', [payloadObj]);
        case 'verifyAdmin':
          return runAppsScriptFn('verifyAdminLogin', [payloadObj.adminId, payloadObj.password]);
        case 'verifyToken': {
          const valid = await runAppsScriptFn('isAdminTokenValid', [payloadObj.token]);
          return { ok: true, valid };
        }
        case 'updateAdminCredentials':
          return runAppsScriptFn('updateAdminCredentials', [payloadObj]);
        default:
          throw new Error('Unsupported Apps Script action: ' + action);
      }
    }

    // Use cache-busted GET for read-only bootstrap endpoints (ideal for GitHub Pages)
    if (action === 'ping' || action === 'getConfig' || action === 'listAllRecords' || action === 'listSessions') {
      try {
        return await requestGet(action, overrideUrl);
      } catch (getErr) {
        // Fallback to POST if GET fails on a proxy/environment
        return await requestPost(action, payloadObj, overrideUrl);
      }
    }

    return requestPost(action, payloadObj, overrideUrl);
  }

  global.ClassMarkAPI = {
    getDefaultUrl: () => DEFAULT_GOOGLE_SCRIPT_URL,
    getScriptUrl,
    isHostedInAppsScript,
    loadStoredConfig,
    saveStoredConfig,
    call,
    ping: (overrideUrl) => call('ping', {}, overrideUrl),
    getMasterConfig: (overrideUrl) => call('getConfig', {}, overrideUrl),
    saveMasterConfig: (config, token, overrideUrl) => call('saveConfig', { config, token }, overrideUrl),
    listAllRecords: (overrideUrl) => call('listAllRecords', {}, overrideUrl),
    saveClassMarks: (payload, overrideUrl) => call('saveMarks', payload, overrideUrl),
    loadClassMarks: (query, overrideUrl) => call('loadMarks', query, overrideUrl),
    verifyAdmin: (adminId, password, overrideUrl) => call('verifyAdmin', { adminId, password }, overrideUrl),
    verifyToken: (token, overrideUrl) => call('verifyToken', { token }, overrideUrl),
    updateAdminCredentials: (payload, overrideUrl) => call('updateAdminCredentials', payload, overrideUrl)
  };
})(window);
