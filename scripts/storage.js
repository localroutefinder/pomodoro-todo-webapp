const STORAGE_KEYS = {
  tasks: "pomodoro.tasks",
  sessions: "pomodoro.sessions",
  settings: "pomodoro.settings",
  appState: "pomodoro.appState",
};

const DEFAULT_SETTINGS = {
  focusDurationSec: 25 * 60,
  shortBreakSec: 5 * 60,
  longBreakSec: 15 * 60,
  longBreakInterval: 4,
  autoStartBreak: false,
  autoStartFocus: false,
  enableNotification: false,
};

const DEFAULT_APP_STATE = {
  activeTimer: null,
  completedFocusCount: 0,
};

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function loadTasks() {
  return readJson(STORAGE_KEYS.tasks, []);
}

export function saveTasks(tasks) {
  writeJson(STORAGE_KEYS.tasks, tasks);
}

export function loadSessions() {
  return readJson(STORAGE_KEYS.sessions, []);
}

export function saveSessions(sessions) {
  writeJson(STORAGE_KEYS.sessions, sessions);
}

export function loadSettings() {
  return { ...DEFAULT_SETTINGS, ...readJson(STORAGE_KEYS.settings, DEFAULT_SETTINGS) };
}

export function saveSettings(settings) {
  writeJson(STORAGE_KEYS.settings, settings);
}

export function loadAppState() {
  return { ...DEFAULT_APP_STATE, ...readJson(STORAGE_KEYS.appState, DEFAULT_APP_STATE) };
}

export function saveAppState(appState) {
  writeJson(STORAGE_KEYS.appState, appState);
}

export function getDefaultSettings() {
  return { ...DEFAULT_SETTINGS };
}
