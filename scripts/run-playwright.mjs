import { spawn, spawnSync } from "node:child_process";
import { resolve } from "node:path";

process.env.PLAYWRIGHT_BROWSERS_PATH ||= resolve(".playwright-browsers");
const baseURL = process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:3001"; let server;
async function available() { try { const response = await fetch(baseURL, { signal: AbortSignal.timeout(1500) }); return response.status < 500; } catch { return false; } }
if (!await available()) { server = spawn(process.execPath, [resolve("node_modules/next/dist/bin/next"), "dev", "-p", "3001"], { stdio: "inherit", env: { ...process.env, NEXT_PUBLIC_APP_URL: baseURL, RESEND_API_KEY: "", EMAIL_FROM: "" } }); for (let attempt = 0; attempt < 80 && !await available(); attempt += 1) await new Promise((resolveWait) => setTimeout(resolveWait, 1000)); if (!await available()) { server.kill(); throw new Error("The E2E Next.js server did not become ready."); } }
process.env.PLAYWRIGHT_BASE_URL = baseURL;
const requestedArgs = process.argv.slice(2);
if (requestedArgs[0] === "--") requestedArgs.shift();
const result = spawnSync(process.execPath, [resolve("node_modules/@playwright/test/cli.js"), "test", ...requestedArgs], { stdio: "inherit", env: process.env });
if (server) server.kill(); process.exitCode = result.status ?? 1;
