import { buildWeeklyTrend, calculateStats, formatMinutes } from "./stats.js";
import { formatClock, getNextPhase, getPhaseLabel, getRemainingSeconds } from "./timer.js";

function priorityClass(priority) {
  if (priority === "high") return "priority-high";
  if (priority === "low") return "priority-low";
  return "priority-medium";
}

function priorityLabel(priority) {
  if (priority === "high") return "높음";
  if (priority === "low") return "낮음";
  return "중간";
}

export function renderTasks(taskListEl, tasks) {
  if (!tasks.length) {
    taskListEl.innerHTML = '<div class="empty-state">할 일을 추가해서 첫 집중 세션을 시작해보세요.</div>';
    return;
  }

  taskListEl.innerHTML = tasks
    .map((task) => {
      const doneClass = task.status === "done" ? "done" : "";
      const focusClass = task.isFocusTarget ? "focused" : "";
      return `
        <article class="task-card ${doneClass} ${focusClass}" data-task-id="${task.id}">
          <div class="task-card-head">
            <div class="task-topline">
              <input class="task-done-toggle" type="checkbox" ${task.status === "done" ? "checked" : ""} aria-label="완료 토글" />
              <strong class="task-title ${doneClass}">${escapeHtml(task.title)}</strong>
            </div>
            ${task.isFocusTarget ? '<span class="focus-badge">In Focus</span>' : '<span class="status-badge">Today</span>'}
          </div>
          <div class="task-meta">
            <span class="priority-badge ${priorityClass(task.priority)}">${priorityLabel(task.priority)}</span>
            <span class="project-badge">${escapeHtml(task.project || "기본")}</span>
            <span class="estimate-badge">${task.completedPomodoros || 0}/${task.estimatedPomodoros} 뽀모</span>
          </div>
          <div class="task-actions">
            <button class="task-chip-button focus-task-button ${task.isFocusTarget ? "is-active" : ""}" type="button">${task.isFocusTarget ? "집중 중" : "집중 작업 지정"}</button>
            <button class="task-chip-button delete-task-button" type="button">삭제</button>
          </div>
        </article>
      `;
    })
    .join("");
}

export function renderDashboard(state, elements) {
  const { tasks, sessions, settings, appState } = state;
  const activeTimer = appState.activeTimer;
  const focusTask = tasks.find((task) => task.id === activeTimer?.taskId) || tasks.find((task) => task.isFocusTarget) || null;
  const stats = calculateStats(tasks, sessions);

  elements.todayFocusTime.textContent = formatMinutes(stats.todayFocusSec);
  elements.todayCompletedCount.textContent = `${stats.todayCompletedCount}개`;
  elements.weekPomodoroCount.textContent = `${stats.weekPomodoroCount}회`;
  elements.topProjectName.textContent = stats.topProject;

  elements.summaryTask.textContent = focusTask?.title || "미선택";
  elements.summarySessionCount.textContent = `${sessions.filter((session) => sameDay(new Date(session.endedAt), new Date())).length}회`;
  if (elements.todayTaskCount) {
    elements.todayTaskCount.textContent = String(tasks.filter((task) => task.status !== "done").length);
  }

  const phase = activeTimer?.phase || "focus";
  const totalSec = activeTimer ? getRemainingSeconds(activeTimer) : settings.focusDurationSec;
  const phaseDurationSec = activeTimer?.durationSec || settings.focusDurationSec;
  const elapsedSec = Math.max(0, phaseDurationSec - totalSec);
  const progress = phaseDurationSec > 0 ? Math.min(1, elapsedSec / phaseDurationSec) : 0;
  const progressDeg = `${Math.round(progress * 360)}deg`;
  const handDeg = `${-90 + Math.round(progress * 360)}deg`;

  elements.timerPhaseLabel.textContent = getPhaseLabel(phase);
  elements.summaryPhase.textContent = phase === "focus" ? "집중" : phase === "shortBreak" ? "짧은 휴식" : "긴 휴식";
  if (elements.summaryNextPhase) {
    elements.summaryNextPhase.textContent = getPhaseLabel(getNextPhase(activeTimer || { phase: "focus", completedFocusCount: appState.completedFocusCount || 0 }, settings));
  }
  elements.timerDisplay.textContent = formatClock(totalSec);
  elements.focusTaskName.textContent =
    focusTask?.title || "현재 집중 작업을 선택하면 타이머와 자동 연결됩니다.";
  if (elements.analogProgress) {
    elements.analogProgress.style.setProperty("--progress-deg", progressDeg);
  }
  if (elements.analogHand) {
    elements.analogHand.style.setProperty("--hand-rotation", handDeg);
  }

  const running = !!activeTimer?.isRunning;
  elements.startTimerButton.textContent = running ? "진행 중" : activeTimer ? "재개" : "시작";
  elements.startTimerButton.disabled = running;
  elements.pauseTimerButton.disabled = !activeTimer || !activeTimer.isRunning;
  elements.resetTimerButton.disabled = !activeTimer;

  renderWeeklyTrend(elements.weeklyTrend, buildWeeklyTrend(sessions));
}

export function renderWeeklyTrend(container, trend) {
  const maxMinutes = Math.max(...trend.map((item) => item.minutes), 1);
  container.innerHTML = trend
    .map((item) => {
      const height = Math.max(12, Math.round((item.minutes / maxMinutes) * 160));
      return `
        <div class="trend-bar-column">
          <span class="trend-value">${item.minutes}분</span>
          <div class="trend-bar" style="height:${height}px"></div>
          <span class="trend-caption">${item.label}</span>
        </div>
      `;
    })
    .join("");
}

export function bindSettingsForm(form, settings) {
  form.focusDuration.value = Math.round(settings.focusDurationSec / 60);
  form.shortBreak.value = Math.round(settings.shortBreakSec / 60);
  form.longBreak.value = Math.round(settings.longBreakSec / 60);
  form.longBreakInterval.value = settings.longBreakInterval;
  form.autoStartBreak.checked = !!settings.autoStartBreak;
  form.autoStartFocus.checked = !!settings.autoStartFocus;
  form.enableNotification.checked = !!settings.enableNotification;
}

export function readSettingsForm(form) {
  return {
    focusDurationSec: Number(form.focusDuration.value) * 60,
    shortBreakSec: Number(form.shortBreak.value) * 60,
    longBreakSec: Number(form.longBreak.value) * 60,
    longBreakInterval: Number(form.longBreakInterval.value),
    autoStartBreak: form.autoStartBreak.checked,
    autoStartFocus: form.autoStartFocus.checked,
    enableNotification: form.enableNotification.checked,
  };
}

export function renderAnalogMarkers(container) {
  if (!container || container.dataset.ready === "true") return;

  const markers = [];
  for (let minute = 0; minute < 60; minute += 1) {
    const angle = minute * 6;
    const major = minute % 5 === 0 ? "major" : "minor";
    markers.push(`<span class="dial-marker ${major}" style="transform: rotate(${angle}deg)"></span>`);
  }

  container.innerHTML = markers.join("");
  container.dataset.ready = "true";
}

function sameDay(left, right) {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
