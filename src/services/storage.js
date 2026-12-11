import { DEFAULT_SETTINGS } from '../constants/schema.js';
import { SAMPLE_ACTIVITIES, SAMPLE_LEAVES } from '../data/sampleData.js';

const STORAGE_KEYS = {
  ACTIVITIES: 'tswwa_activities_v2',
  LEAVES: 'tswwa_leaves_v2',
  SETTINGS: 'tswwa_settings_v2',
  UNLOCKED: 'tswwa_pin_unlocked_v1',
};

export function loadLocalSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveLocalSettings(settings) {
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
}

export function loadLocalData() {
  try {
    const actRaw = localStorage.getItem(STORAGE_KEYS.ACTIVITIES);
    const lvRaw = localStorage.getItem(STORAGE_KEYS.LEAVES);
    const activities = actRaw ? JSON.parse(actRaw) : SAMPLE_ACTIVITIES;
    const leaves = lvRaw ? JSON.parse(lvRaw) : SAMPLE_LEAVES;

    if (!actRaw) localStorage.setItem(STORAGE_KEYS.ACTIVITIES, JSON.stringify(activities));
    if (!lvRaw) localStorage.setItem(STORAGE_KEYS.LEAVES, JSON.stringify(leaves));
    return { activities, leaves };
  } catch {
    return { activities: SAMPLE_ACTIVITIES, leaves: SAMPLE_LEAVES };
  }
}

export function saveLocalActivities(activities) {
  localStorage.setItem(STORAGE_KEYS.ACTIVITIES, JSON.stringify(activities));
}

export function saveLocalLeaves(leaves) {
  localStorage.setItem(STORAGE_KEYS.LEAVES, JSON.stringify(leaves));
}

export function isSessionUnlocked() {
  return sessionStorage.getItem(STORAGE_KEYS.UNLOCKED) === '1';
}

export function setSessionUnlocked(val) {
  if (val) {
    sessionStorage.setItem(STORAGE_KEYS.UNLOCKED, '1');
  } else {
    sessionStorage.removeItem(STORAGE_KEYS.UNLOCKED);
  }
}

/**
 * Google Apps Script (GAS) 同步通訊工具
 * 當 settings.gasUrl 有填寫時，自動與 Google Sheet 雙向同步
 */
export async function gasRequest(gasUrl, action, payload = {}, pin = '') {
  if (!gasUrl) {
    return { ok: false, offline: true, error: '未設定 Google Sheet 連線網址' };
  }
  try {
    const res = await fetch(gasUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, pin, payload }),
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();
    return data;
  } catch (err) {
    return { ok: false, error: err.message || '連線失敗' };
  }
}
