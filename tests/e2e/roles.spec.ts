import { expect, test } from "@playwright/test";

import { cleanup, demoUser, login, sql } from "./helpers";

const roles = [
  ["superadmin@rent2go.demo", "/dashboard/super-admin"],
  ["agency@rent2go.demo", "/dashboard/admin"],
  ["cosigner@rent2go.demo", "/dashboard/cosigner"],
  ["renter@rent2go.demo", "/dashboard/renter"],
] as const;

test.describe("role workspaces and ownership", () => {
  test.afterAll(async () => { await cleanup(); });
  for (const [email, expectedPath] of roles) test(`${email} reaches only its role workspace`, async ({ page }) => { await login(page.request, email); await page.goto("/dashboard"); await expect(page).toHaveURL(new RegExp(`${expectedPath.replaceAll("/", "\\/")}$`)); await expect(page.locator("h1")).toBeVisible(); });

  test("cosigner can view an owned unit but cannot mutate agency access or another unit", async ({ request }) => {
    const cosigner = await demoUser("cosigner@rent2go.demo"); const renter = await demoUser("renter@rent2go.demo"); const [owned] = await sql`select id from vehicles where owner_id = ${cosigner.id} limit 1`; const [other] = await sql`select id from vehicles where owner_id is null limit 1`; await login(request, cosigner.email);
    const ownedPage = await request.get(`/dashboard/cosigner/vehicles/${owned.id}`); expect(ownedPage.ok()).toBeTruthy();
    const accessMutation = await request.patch(`/api/users/${renter.id}`, { data: { status: "suspended" } }); expect(accessMutation.status()).toBe(403);
    if (other) { const vehicleMutation = await request.patch(`/api/vehicles/${other.id}`, { data: { location: "Unauthorized E2E change" } }); expect(vehicleMutation.status()).toBe(403); }
  });

  test("super admin filters audits and downloads the equivalent evidence", async ({ request }) => { await login(request, "superadmin@rent2go.demo"); const page = await request.get("/dashboard/super-admin/security?q=account.login"); expect(page.ok()).toBeTruthy(); expect(await page.text()).toContain("account.login"); const csv = await request.get("/api/reports/audit?q=account.login"); expect(csv.ok()).toBeTruthy(); expect(csv.headers()["content-type"]).toContain("text/csv"); });
});
