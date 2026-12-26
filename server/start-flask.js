const { spawn } = require("node:child_process");
const { existsSync } = require("node:fs");
const path = require("node:path");

const venvPython = path.join(
  __dirname,
  "..",
  ".venv",
  process.platform === "win32" ? "Scripts" : "bin",
  process.platform === "win32" ? "python.exe" : "python"
);
const python = process.env.PYTHON || (existsSync(venvPython) ? venvPython : "python");
const child = spawn(python, [path.join("services", "flask", "app.py")], {
  stdio: "inherit",
  env: process.env,
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => child.kill(signal));
}

child.on("error", (error) => {
  console.error(`Unable to start Flask with "${python}". Set PYTHON to your Python executable.`, error);
  process.exitCode = 1;
});

child.on("exit", (code, signal) => {
  process.exitCode = signal ? 1 : code || 0;
});
