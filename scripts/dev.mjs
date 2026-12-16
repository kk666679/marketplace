import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const apiDir = path.join(root, "apps", "api");
const isWin = process.platform === "win32";

function venvBin(name) {
  const exe = isWin ? `${name}.exe` : name;
  const p = path.join(root, ".venv", isWin ? "Scripts" : "bin", exe);
  return existsSync(p) ? p : null;
}

function resolveApi() {
  const uvicorn = venvBin("uvicorn");
  if (uvicorn) return { cmd: uvicorn, args: ["app.main:app", "--reload", "--port", "8000"] };
  const python = venvBin("python") ?? (isWin ? "python" : "python3");
  return { cmd: python, args: ["-m", "uvicorn", "app.main:app", "--reload", "--port", "8000"] };
}

const children = new Set();
let shuttingDown = false;

function killChild(child) {
  if (!child?.pid || child.exitCode !== null) return;
  if (isWin) {
    spawn("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
  } else {
    child.kill("SIGTERM");
  }
}

function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) killChild(child);
  process.exit(code);
}

function run(name, cmd, args, options = {}) {
  const child = spawn(cmd, args, { stdio: "inherit", ...options });
  children.add(child);
  child.on("error", (err) => {
    console.error(`[${name}] failed to start: ${err.message}`);
    if (name === "api") {
      console.error("[api] Web dev server will continue without the Python API backend.");
    } else {
      shutdown(1);
    }
  });
  child.on("exit", (code, signal) => {
    children.delete(child);
    if (shuttingDown) return;
    if (name === "web") {
      shutdown(code ?? 1);
      return;
    }
    console.error(
      `[api] exited (${signal ?? code ?? "unknown"}); continuing without Python API backend.`,
    );
  });
  return child;
}

process.on("SIGINT", () => shutdown(130));
process.on("SIGTERM", () => shutdown(143));

const api = resolveApi();
console.log("[dev] starting API backend (optional): http://localhost:8000");
run("api", api.cmd, api.args, {
  cwd: apiDir,
  env: { ...process.env, PYTHONUNBUFFERED: "1" },
});

console.log("[dev] starting Next.js web server");
const nextBin = path.join(root, "node_modules", "next", "dist", "bin", "next");
run("web", process.execPath, [nextBin, "dev"], { cwd: root });
