import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { release } from "node:os";
import { chromium } from "@playwright/test";

const folder = "docs/evidence/tests/v0.2/";
mkdirSync(folder, { recursive: true });
const stamp = () => new Date().toISOString();
const digest = (file) =>
  createHash("sha256").update(readFileSync(file)).digest("hex");
const py = process.env.FT_PYTHON || "python";
const npm = process.env.npm_execpath;
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "chrome",
});
const result = {
  version: "0.2.0-preview.1",
  started: stamp(),
  environment: [
    process.platform,
    release(),
    process.version,
    browser.version(),
  ],
  issue: null,
  feedback: null,
  simulatedDesignCases: "M01-M10",
  runs: [],
};
await browser.close();
function record() {
  writeFileSync(
    folder + "verification.json",
    JSON.stringify(result, null, 2) + "\n",
  );
}
function run(label, exe, args, env = {}) {
  const started = stamp();
  const r = spawnSync(exe, args, {
    encoding: "utf8",
    env: { ...process.env, VITE_NAVER_FORM_URL: "", CAPTURE: "0", ...env },
  });
  const out = (r.stdout || "")
    .replace(/\x1b\[[\d;]*m/g, "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) =>
      /^(Tests +\d|\d+ passed|ok \d+ tests|found \d+ vulnerabilities|Python \d|✓ built in)/.test(
        l,
      ),
    );
  result.runs.push({
    label,
    started,
    ended: stamp(),
    success: r.status === 0,
    exit: r.status,
    summary: out,
  });
  record();
  console.log(label, r.status, out.join(" | "));
  if (r.status !== 0) {
    console.error(r.error?.message || r.stdout, r.stderr);
    process.exit(1);
  }
}
const task = (name, args, env) =>
  run(name, process.execPath, [npm, ...args], env);
run("Python", py, ["--version"]);
task("unit and integration", ["test"]);
task("mock form build", ["run", "build"], {
  VITE_NAVER_FORM_URL: "https://form.naver.com/response/test-only-intercept",
});
task(
  "survey navigation intercepted locally",
  ["run", "e2e", "--", "-g", "consent"],
  { EXPECT_SURVEY: "1" },
);
task("offline build without survey", ["run", "build"]);
if (readFileSync("dist/index.html", "utf8").includes("test-only-intercept"))
  throw Error("test URL remained");
task("offline browser and download", ["run", "e2e"], { CAPTURE: "1" });
run("independent download verification", py, [
  "-m",
  "pytest",
  "-q",
  "tests/verify_downloads.py",
]);
const path = "docs/evidence/screenshots/v0.2/";
result.screenshots = readdirSync(path)
  .filter((s) => s.endsWith(".png"))
  .map((s) => ({ path: path + s, sha256: digest(path + s) }));
result.buildSha256 = digest("dist/index.html");
result.finished = stamp();
record();
