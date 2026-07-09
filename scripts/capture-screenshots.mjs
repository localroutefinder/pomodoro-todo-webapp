import { chromium, devices } from "playwright";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const outputDir = path.join(rootDir, "docs", "screenshots");
const baseUrl = "http://127.0.0.1:4173";

const sampleTasks = [
  {
    id: "task_demo_1",
    title: "알고리즘 문제 3개 풀기",
    project: "공부",
    priority: "high",
    estimatedPomodoros: 2,
    completedPomodoros: 1,
    status: "todo",
    isFocusTarget: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "task_demo_2",
    title: "이력서 항목 정리",
    project: "취업",
    priority: "medium",
    estimatedPomodoros: 1,
    completedPomodoros: 0,
    status: "todo",
    isFocusTarget: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "task_demo_3",
    title: "운동 30분",
    project: "개인",
    priority: "low",
    estimatedPomodoros: 1,
    completedPomodoros: 0,
    status: "done",
    completedAt: new Date().toISOString(),
    isFocusTarget: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

fs.mkdirSync(outputDir, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({
  ...devices["iPhone 13"],
  locale: "ko-KR",
});
const page = await context.newPage();

await page.goto(baseUrl, { waitUntil: "networkidle" });

await page.evaluate((tasks) => {
  localStorage.setItem("pomodoro.tasks", JSON.stringify(tasks));
  localStorage.setItem("pomodoro.sessions", JSON.stringify([]));
  localStorage.setItem(
    "pomodoro.settings",
    JSON.stringify({
      focusDurationSec: 1500,
      shortBreakSec: 300,
      longBreakSec: 900,
      longBreakInterval: 4,
      autoStartBreak: false,
      autoStartFocus: false,
      enableNotification: false,
    })
  );
  localStorage.setItem(
    "pomodoro.appState",
    JSON.stringify({
      activeTimer: null,
      completedFocusCount: 2,
    })
  );
}, sampleTasks);

await page.reload({ waitUntil: "networkidle" });
await page.waitForTimeout(600);

await page.click("#focus-mode-toggle");
await page.waitForTimeout(400);
await page.locator(".timer-panel").screenshot({
  path: path.join(outputDir, "mobile-pomodoro.png"),
});

await page.click("#focus-mode-toggle");
await page.waitForTimeout(400);
await page.locator(".todo-panel").scrollIntoViewIfNeeded();
await page.waitForTimeout(300);
await page.locator(".todo-panel").screenshot({
  path: path.join(outputDir, "mobile-todo.png"),
});

await browser.close();
console.log("Screenshots saved to docs/screenshots/");
