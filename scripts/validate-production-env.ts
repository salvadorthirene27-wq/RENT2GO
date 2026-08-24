const required = ["DATABASE_URL", "DATABASE_URL_UNPOOLED", "SESSION_SECRET", "NEXT_PUBLIC_APP_URL", "S3_BUCKET", "OCR_SPACE_API_KEY", "TRACCAR_BASE_URL", "TRACCAR_API_TOKEN", "RESEND_API_KEY", "EMAIL_FROM", "RESEND_WEBHOOK_SECRET"] as const;
const storageGroups = [["S3_ENDPOINT", "AWS_ENDPOINT_URL_S3"], ["S3_REGION", "AWS_REGION"], ["S3_ACCESS_KEY_ID", "AWS_ACCESS_KEY_ID"], ["S3_SECRET_ACCESS_KEY", "AWS_SECRET_ACCESS_KEY"]] as const;
const errors: string[] = [];

for (const name of required) if (!process.env[name]?.trim()) errors.push(`${name} is missing.`);
for (const group of storageGroups) if (!group.some((name) => process.env[name]?.trim())) errors.push(`One of ${group.join(" or ")} is required.`);
if ((process.env.SESSION_SECRET || "").length < 43) errors.push("SESSION_SECRET must contain at least 32 random bytes (43+ base64url characters recommended).");
try { const appUrl = new URL(process.env.NEXT_PUBLIC_APP_URL || ""); if (appUrl.protocol !== "https:") errors.push("NEXT_PUBLIC_APP_URL must use HTTPS in production."); } catch { errors.push("NEXT_PUBLIC_APP_URL is invalid."); }
for (const name of ["DATABASE_URL", "DATABASE_URL_UNPOOLED"] as const) { const value = process.env[name]; if (value && !/sslmode=(require|verify-full)/.test(value)) errors.push(`${name} must require TLS.`); }
if (process.env.EMAIL_FROM?.includes("example.com")) errors.push("EMAIL_FROM still uses the example domain.");
if (process.env.TRACCAR_ENGINE_DISABLE_COMMAND) errors.push("TRACCAR_ENGINE_DISABLE_COMMAND must remain empty unless a separately approved safety/legal control change is documented.");
if (process.env.ENABLE_DEMO_ACCOUNTS === "true" || process.env.NEXT_PUBLIC_DEMO_MODE === "true") errors.push("Demo accounts and demo UI must be disabled.");
if (process.env.APP_ENV !== "production") errors.push("APP_ENV must equal production for this validation.");

if (errors.length) { console.error(`Production environment validation failed (${errors.length}):\n- ${errors.join("\n- ")}`); process.exitCode = 1; } else console.log("Production environment validation passed. Secret values were not printed.");
