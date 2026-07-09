function nowMs() {
  return Date.now();
}

function durationForPhase(settings, phase) {
  if (phase === "shortBreak") return settings.shortBreakSec;
  if (phase === "longBreak") return settings.longBreakSec;
  return settings.focusDurationSec;
}

export function createTimerState(taskId, settings, phase = "focus", completedFocusCount = 0) {
  const durationSec = durationForPhase(settings, phase);
  const startedAt = new Date().toISOString();
  const targetEndAt = new Date(nowMs() + durationSec * 1000).toISOString();

  return {
    taskId,
    phase,
    startedAt,
    targetEndAt,
    durationSec,
    isRunning: true,
    pausedRemainingSec: null,
    completedFocusCount,
  };
}

export function pauseTimer(timerState) {
  if (!timerState || !timerState.isRunning) return timerState;

  const remainingSec = getRemainingSeconds(timerState);
  return {
    ...timerState,
    isRunning: false,
    pausedRemainingSec: remainingSec,
  };
}

export function resumeTimer(timerState) {
  if (!timerState || timerState.isRunning || timerState.pausedRemainingSec == null) return timerState;

  return {
    ...timerState,
    isRunning: true,
    startedAt: new Date().toISOString(),
    targetEndAt: new Date(nowMs() + timerState.pausedRemainingSec * 1000).toISOString(),
    pausedRemainingSec: null,
  };
}

export function getRemainingSeconds(timerState) {
  if (!timerState) return 0;
  if (!timerState.isRunning && timerState.pausedRemainingSec != null) return timerState.pausedRemainingSec;
  return Math.max(0, Math.ceil((new Date(timerState.targetEndAt).getTime() - nowMs()) / 1000));
}

export function isTimerExpired(timerState) {
  return !!timerState && getRemainingSeconds(timerState) <= 0;
}

export function getPhaseLabel(phase) {
  if (phase === "shortBreak") return "짧은 휴식";
  if (phase === "longBreak") return "긴 휴식";
  return "집중 시간";
}

export function formatClock(totalSec) {
  const minutes = Math.floor(totalSec / 60);
  const seconds = totalSec % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function getNextPhase(activeTimer, settings) {
  if (!activeTimer || activeTimer.phase !== "focus") {
    return "focus";
  }

  const nextCount = (activeTimer.completedFocusCount || 0) + 1;
  return nextCount % settings.longBreakInterval === 0 ? "longBreak" : "shortBreak";
}

export function createNextPhaseTimer(activeTimer, settings) {
  const nextPhase = getNextPhase(activeTimer, settings);
  const completedFocusCount =
    activeTimer.phase === "focus"
      ? (activeTimer.completedFocusCount || 0) + 1
      : activeTimer.completedFocusCount || 0;

  return createTimerState(activeTimer.taskId, settings, nextPhase, completedFocusCount);
}
