function isSameDay(left, right) {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}

function startOfDay(date) {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function formatDayLabel(date) {
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

export function calculateStats(tasks, sessions) {
  const now = new Date();
  const weekStart = startOfDay(new Date(now));
  weekStart.setDate(weekStart.getDate() - 6);

  let todayFocusSec = 0;
  let weekPomodoroCount = 0;
  let todayCompletedCount = 0;
  const projectTotals = new Map();

  tasks.forEach((task) => {
    if (task.status === "done" && task.completedAt && isSameDay(new Date(task.completedAt), now)) {
      todayCompletedCount += 1;
    }
  });

  sessions.forEach((session) => {
    const endedAt = new Date(session.endedAt);
    if (isSameDay(endedAt, now)) {
      todayFocusSec += session.durationSec;
    }
    if (endedAt >= weekStart) {
      weekPomodoroCount += 1;
    }
    const projectName = session.project || "기본";
    projectTotals.set(projectName, (projectTotals.get(projectName) || 0) + session.durationSec);
  });

  const topProject = [...projectTotals.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || "없음";

  return {
    todayFocusSec,
    todayCompletedCount,
    weekPomodoroCount,
    topProject,
  };
}

export function buildWeeklyTrend(sessions) {
  const today = startOfDay(new Date());
  const trend = [];

  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = new Date(today);
    date.setDate(date.getDate() - offset);
    let totalSec = 0;

    sessions.forEach((session) => {
      const endedAt = new Date(session.endedAt);
      if (isSameDay(endedAt, date)) {
        totalSec += session.durationSec;
      }
    });

    trend.push({
      label: formatDayLabel(date),
      minutes: Math.round(totalSec / 60),
    });
  }

  return trend;
}

export function formatMinutes(totalSec) {
  const totalMinutes = Math.round(totalSec / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours <= 0) {
    return `${minutes}분`;
  }

  return `${hours}시간 ${minutes}분`;
}
