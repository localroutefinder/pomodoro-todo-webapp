import {
  getDefaultSettings,
  loadAppState,
  loadSessions,
  loadSettings,
  loadTasks,
  saveAppState,
  saveSessions,
  saveSettings,
  saveTasks,
} from "./storage.js";
import { addTask, createTask, deleteTask, getFocusTask, incrementTaskPomodoro, setFocusTask, toggleTaskDone } from "./tasks.js";
import { bindSettingsForm, readSettingsForm, renderAnalogMarkers, renderDashboard, renderTasks } from "./ui.js";
import { createNextPhaseTimer, createTimerState, formatClock, getRemainingSeconds, isTimerExpired, pauseTimer, resumeTimer } from "./timer.js";

const state = {
  tasks: loadTasks(),
  sessions: loadSessions(),
  settings: loadSettings(),
  appState: loadAppState(),
};

const elements = {
  taskForm: document.querySelector("#task-form"),
  taskList: document.querySelector("#task-list"),
  timerDisplay: document.querySelector("#timer-display"),
  timerPhaseLabel: document.querySelector("#timer-phase-label"),
  focusTaskName: document.querySelector("#focus-task-name"),
  summaryPhase: document.querySelector("#summary-phase"),
  summaryTask: document.querySelector("#summary-task"),
  summaryNextPhase: document.querySelector("#summary-next-phase"),
  summarySessionCount: document.querySelector("#summary-session-count"),
  startTimerButton: document.querySelector("#start-timer-button"),
  pauseTimerButton: document.querySelector("#pause-timer-button"),
  resetTimerButton: document.querySelector("#reset-timer-button"),
  analogProgress: document.querySelector("#analog-progress"),
  analogHand: document.querySelector("#analog-hand"),
  analogMarkers: document.querySelector("#analog-markers"),
  todayFocusTime: document.querySelector("#today-focus-time"),
  todayCompletedCount: document.querySelector("#today-completed-count"),
  weekPomodoroCount: document.querySelector("#week-pomodoro-count"),
  topProjectName: document.querySelector("#top-project-name"),
  todayTaskCount: document.querySelector("#today-task-count"),
  weeklyTrend: document.querySelector("#weekly-trend"),
  settingsModal: document.querySelector("#settings-modal"),
  settingsForm: document.querySelector("#settings-form"),
  sessionModal: document.querySelector("#session-modal"),
  sessionForm: document.querySelector("#session-form"),
  openSettingsButton: document.querySelector("#open-settings-button"),
  closeSettingsButton: document.querySelector("#close-settings-button"),
  focusModeToggle: document.querySelector("#focus-mode-toggle"),
};

let tickerId = null;

function persist() {
  saveTasks(state.tasks);
  saveSessions(state.sessions);
  saveSettings(state.settings);
  saveAppState(state.appState);
}

function rerender() {
  renderTasks(elements.taskList, state.tasks);
  renderDashboard(state, elements);
}

function ensureNotificationPermission() {
  if (!state.settings.enableNotification || !("Notification" in window)) return;
  if (Notification.permission === "default") {
    Notification.requestPermission().catch(() => {});
  }
}

function notifyTimerComplete(title, body) {
  if (!state.settings.enableNotification || !("Notification" in window)) return;
  if (Notification.permission === "granted") {
    new Notification(title, { body });
  }
}

function startTicking() {
  stopTicking();
  tickerId = window.setInterval(() => {
    const activeTimer = state.appState.activeTimer;
    if (!activeTimer) {
      stopTicking();
      rerender();
      return;
    }

    if (isTimerExpired(activeTimer)) {
      handleTimerFinished();
      return;
    }

    elements.timerDisplay.textContent = formatClock(getRemainingSeconds(activeTimer));
    renderDashboard(state, elements);
  }, 1000);
}

function stopTicking() {
  if (tickerId) {
    window.clearInterval(tickerId);
    tickerId = null;
  }
}

function openSettings() {
  bindSettingsForm(elements.settingsForm, state.settings);
  elements.settingsModal.classList.remove("hidden");
}

function closeSettings() {
  elements.settingsModal.classList.add("hidden");
}

function openSessionReview() {
  elements.sessionForm.reset();
  elements.sessionModal.classList.remove("hidden");
}

function closeSessionReview() {
  elements.sessionModal.classList.add("hidden");
}

function handleTimerFinished() {
  stopTicking();
  const activeTimer = state.appState.activeTimer;
  if (!activeTimer) return;

  if (activeTimer.phase === "focus") {
    notifyTimerComplete("집중 시간이 끝났습니다.", "세션 결과를 저장하고 휴식으로 전환하세요.");
    openSessionReview();
  } else {
    notifyTimerComplete("휴식 시간이 끝났습니다.", "다음 집중 세션을 시작할 수 있습니다.");
    if (activeTimer.phase === "shortBreak" && state.settings.autoStartFocus) {
      state.appState.activeTimer = createTimerState(activeTimer.taskId, state.settings, "focus", activeTimer.completedFocusCount || 0);
      persist();
      rerender();
      startTicking();
      return;
    }
    state.appState.activeTimer = null;
    persist();
    rerender();
  }
}

function startOrResumeTimer() {
  const activeTimer = state.appState.activeTimer;
  const focusTask = getFocusTask(state.tasks);

  if (!activeTimer && !focusTask) {
    window.alert("먼저 현재 집중 작업을 선택하세요.");
    return;
  }

  if (!activeTimer) {
    state.appState.activeTimer = createTimerState(focusTask.id, state.settings, "focus", state.appState.completedFocusCount || 0);
  } else if (!activeTimer.isRunning) {
    state.appState.activeTimer = resumeTimer(activeTimer);
  } else {
    return;
  }

  persist();
  rerender();
  startTicking();
}

function pauseCurrentTimer() {
  if (!state.appState.activeTimer) return;
  state.appState.activeTimer = pauseTimer(state.appState.activeTimer);
  persist();
  rerender();
  stopTicking();
}

function resetCurrentTimer() {
  state.appState.activeTimer = null;
  persist();
  rerender();
  stopTicking();
}

function saveSessionReview(formData) {
  const activeTimer = state.appState.activeTimer;
  if (!activeTimer) return;

  const task = state.tasks.find((item) => item.id === activeTimer.taskId);
  const durationSec = activeTimer.durationSec;

  state.sessions = [
    {
      id: `session_${Date.now()}`,
      taskId: activeTimer.taskId,
      taskTitle: task?.title || "알 수 없는 작업",
      project: task?.project || "기본",
      phase: activeTimer.phase,
      durationSec,
      startedAt: activeTimer.startedAt,
      endedAt: new Date().toISOString(),
      result: formData.get("result"),
      memo: String(formData.get("memo") || "").trim(),
    },
    ...state.sessions,
  ];

  state.tasks = incrementTaskPomodoro(state.tasks, activeTimer.taskId);
  state.appState.completedFocusCount = (activeTimer.completedFocusCount || 0) + 1;

  const nextTimer = createNextPhaseTimer(activeTimer, state.settings);
  if (state.settings.autoStartBreak) {
    state.appState.activeTimer = nextTimer;
  } else {
    state.appState.activeTimer = {
      ...nextTimer,
      isRunning: false,
      pausedRemainingSec: nextTimer.durationSec,
      targetEndAt: new Date().toISOString(),
    };
  }

  persist();
  closeSessionReview();
  rerender();

  if (state.appState.activeTimer?.isRunning) {
    startTicking();
  } else {
    stopTicking();
  }
}

function hydrateRecoveredTimer() {
  const activeTimer = state.appState.activeTimer;
  if (!activeTimer) return;

  if (activeTimer.isRunning && isTimerExpired(activeTimer)) {
    handleTimerFinished();
    return;
  }

  if (activeTimer.isRunning) {
    startTicking();
  }
}

function handleTaskListClick(event) {
  const card = event.target.closest(".task-card");
  if (!card) return;

  const { taskId } = card.dataset;
  if (!taskId) return;

  if (event.target.closest(".task-done-toggle")) {
    state.tasks = toggleTaskDone(state.tasks, taskId);
  } else if (event.target.closest(".focus-task-button")) {
    state.tasks = setFocusTask(state.tasks, taskId);
  } else if (event.target.closest(".delete-task-button")) {
    const isCurrentTask = state.appState.activeTimer?.taskId === taskId;
    state.tasks = deleteTask(state.tasks, taskId);
    if (isCurrentTask) {
      state.appState.activeTimer = null;
      stopTicking();
    }
  } else {
    return;
  }

  persist();
  rerender();
}

function handleTaskSubmit(event) {
  event.preventDefault();
  const formData = new FormData(elements.taskForm);
  const title = String(formData.get("title") || "").trim();

  if (!title) return;

  const task = createTask({
    title,
    project: String(formData.get("project") || ""),
    priority: String(formData.get("priority") || "medium"),
    estimate: Number(formData.get("estimate") || 1),
  });

  state.tasks = addTask(state.tasks, task);
  if (!getFocusTask(state.tasks)) {
    state.tasks = setFocusTask(state.tasks, task.id);
  }

  persist();
  rerender();
  elements.taskForm.reset();
  document.querySelector("#task-priority-input").value = "medium";
  document.querySelector("#task-estimate-input").value = "1";
}

function handleSettingsSubmit(event) {
  event.preventDefault();
  state.settings = { ...getDefaultSettings(), ...readSettingsForm(elements.settingsForm) };
  persist();
  ensureNotificationPermission();
  closeSettings();

  if (state.appState.activeTimer && !state.appState.activeTimer.isRunning) {
    const currentPhase = state.appState.activeTimer.phase;
    const durationSec =
      currentPhase === "focus"
        ? state.settings.focusDurationSec
        : currentPhase === "shortBreak"
          ? state.settings.shortBreakSec
          : state.settings.longBreakSec;

    state.appState.activeTimer = {
      ...state.appState.activeTimer,
      durationSec,
      pausedRemainingSec: durationSec,
    };
    persist();
  }

  rerender();
}

function handleSessionSubmit(event) {
  event.preventDefault();
  saveSessionReview(new FormData(elements.sessionForm));
}

function toggleFocusMode() {
  document.body.classList.toggle("focus-mode");
  elements.focusModeToggle.textContent = document.body.classList.contains("focus-mode") ? "기본 모드" : "집중 모드";
}

function initEvents() {
  elements.taskForm.addEventListener("submit", handleTaskSubmit);
  elements.taskList.addEventListener("click", handleTaskListClick);
  elements.startTimerButton.addEventListener("click", startOrResumeTimer);
  elements.pauseTimerButton.addEventListener("click", pauseCurrentTimer);
  elements.resetTimerButton.addEventListener("click", resetCurrentTimer);
  elements.openSettingsButton.addEventListener("click", openSettings);
  elements.closeSettingsButton.addEventListener("click", closeSettings);
  elements.settingsForm.addEventListener("submit", handleSettingsSubmit);
  elements.sessionForm.addEventListener("submit", handleSessionSubmit);
  elements.focusModeToggle.addEventListener("click", toggleFocusMode);
}

function init() {
  ensureNotificationPermission();
  renderAnalogMarkers(elements.analogMarkers);
  initEvents();
  rerender();
  hydrateRecoveredTimer();
}

init();
