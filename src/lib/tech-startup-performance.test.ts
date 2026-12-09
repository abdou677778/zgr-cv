import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createTechDashboardLoader } from "./tech-dashboard-request";
import type { TechDashboard } from "./tech-dashboard-memory";
const fixture: TechDashboard = {
  services: [],
  orders: [],
  logos: {},
  finance: { id: "main", revision: 1, entries: [] },
};
test("Tech boot is selected before any CV editor module is imported", () => {
  const boot = readFileSync(new URL("../spa-main.tsx", import.meta.url), "utf8");
  const tech = readFileSync(new URL("../tech-main.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(boot, /import Index from/);
  assert.match(boot, /import\("\.\/tech-main"\)/);
  assert.match(boot, /import\("\.\/routes\/index"\)/);
  assert.doesNotMatch(tech, /routes\/index|cv-pdf|cv-types|document-pdf/);
  assert.match(tech, /<AdminLogin\s+techOrdersOnly/);
  assert.match(tech, /user.role !== "admin"/);
});
test("Parallel prefetch and workspace share one request, then refresh gets a fresh result", async () => {
  let calls = 0;
  let finish!: (value: TechDashboard) => void;
  const saved: TechDashboard[] = [];
  const load = createTechDashboardLoader(
    () => "session",
    () => {
      calls++;
      return new Promise((resolve) => {
        finish = resolve;
      });
    },
    (_, value) => saved.push(value),
  );
  const a = load(),
    b = load();
  assert.equal(a, b);
  assert.equal(calls, 1);
  finish(fixture);
  assert.equal(await b, fixture);
  assert.equal(saved.length, 1);
  const refresh = load();
  assert.equal(calls, 2);
  finish(fixture);
  await refresh;
});
test("A session switch discards an old response and a failed request remains retryable", async () => {
  let session: string | null = "a";
  let finish!: (value: TechDashboard) => void;
  let saved = 0;
  const load = createTechDashboardLoader(
    () => session,
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
    () => saved++,
  );
  const old = load();
  session = "b";
  finish(fixture);
  await assert.rejects(old, /session a changé/);
  assert.equal(saved, 0);
  let attempts = 0;
  const retry = createTechDashboardLoader(
    () => "b",
    async () => {
      if (++attempts === 1) throw Error("offline");
      return fixture;
    },
    () => saved++,
  );
  await assert.rejects(retry(), /offline/);
  await retry();
  assert.equal(saved, 1);
  session = null;
  await assert.rejects(load(), /Session utilisateur absente/);
});
test("The production wrapper has no diagnostics controls or network-state permission", () => {
  const native = readFileSync(
    new URL("../../android/tech-orders/MainActivity.java", import.meta.url),
    "utf8",
  );
  const manifest = readFileSync(
    new URL("../../android/tech-orders/AndroidManifest.xml", import.meta.url),
    "utf8",
  );
  assert.doesNotMatch(
    native,
    /Diagnostic connexion|private void diagnose|registerDefaultNetworkCallback|HttpsURLConnection/,
  );
  assert.doesNotMatch(manifest, /ACCESS_NETWORK_STATE/);
  assert.match(manifest, /versionName="1.0.5"/);
  assert.doesNotMatch(native, /clearCache|clearHistory|removeAllCookies/);
});
