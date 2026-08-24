import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

process.env.PLAYWRIGHT_BROWSERS_PATH ||= resolve(".playwright-browsers");
const result = spawnSync(process.execPath, [resolve("node_modules/@playwright/test/cli.js"), "install", "chromium"], { stdio: "inherit", env: process.env });
process.exitCode = result.status ?? 1;

\n