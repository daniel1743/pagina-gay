import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const app = path.join(root, "v2-integration", "approved");
const sourceOutput = path.join(app, ".vercel", "output");
const rootOutput = path.join(root, ".vercel", "output");
const npm = process.platform === "win32" ? "npm.cmd" : "npm";

const build = spawnSync(npm, ["run", "build"], {
  cwd: app,
  stdio: "inherit",
  shell: process.platform === "win32",
});

if (build.error) throw build.error;
if (build.status !== 0) process.exit(build.status ?? 1);

const config = path.join(sourceOutput, "config.json");
const server = path.join(sourceOutput, "functions", "__server.func", "index.mjs");
if (!fs.existsSync(config)) throw new Error(`Missing Nitro Build Output config: ${config}`);
if (!fs.existsSync(server)) throw new Error(`Missing Nitro SSR function: ${server}`);

fs.rmSync(rootOutput, { recursive: true, force: true });
fs.mkdirSync(path.dirname(rootOutput), { recursive: true });
fs.cpSync(sourceOutput, rootOutput, { recursive: true });

console.log(`[vercel-v2] validated Nitro config and SSR function; copied ${sourceOutput} to ${rootOutput}`);
