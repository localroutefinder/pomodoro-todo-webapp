function nowIso() {
  return new Date().toISOString();
}

function makeId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`;
}

export function createTask({ title, project, priority, estimate }) {
  return {
    id: makeId("task"),
    title: title.trim(),
    project: project.trim() || "기본",
    priority,
    estimatedPomodoros: Number(estimate) || 1,
    completedPomodoros: 0,
    status: "todo",
    isFocusTarget: false,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
}

export function addTask(tasks, task) {
  return [task, ...tasks];
}

export function toggleTaskDone(tasks, taskId) {
  return tasks.map((task) => {
    if (task.id !== taskId) return task;
    const done = task.status !== "done";
    return {
      ...task,
      status: done ? "done" : "todo",
      completedAt: done ? nowIso() : null,
      updatedAt: nowIso(),
    };
  });
}

export function deleteTask(tasks, taskId) {
  return tasks.filter((task) => task.id !== taskId);
}

export function setFocusTask(tasks, taskId) {
  return tasks.map((task) => ({
    ...task,
    isFocusTarget: task.id === taskId,
    updatedAt: task.id === taskId || task.isFocusTarget ? nowIso() : task.updatedAt,
  }));
}

export function incrementTaskPomodoro(tasks, taskId) {
  return tasks.map((task) =>
    task.id === taskId
      ? {
          ...task,
          completedPomodoros: (task.completedPomodoros || 0) + 1,
          updatedAt: nowIso(),
        }
      : task
  );
}

export function getFocusTask(tasks) {
  return tasks.find((task) => task.isFocusTarget) || null;
}
