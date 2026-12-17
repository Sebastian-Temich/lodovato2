import { defineConfig, devices } from "@playwright/test";

// E2E uruchamia wyłącznie CI (AGENTS.md, „Stack (kontrakt)”): job e2e na PR i qa-staging.
// BASE_URL ustawiony (np. staging): testy idą na ten adres, bez lokalnego serwera.
// Bez BASE_URL: vite preview zbudowanej aplikacji (pnpm build wcześniej) na porcie 55526
// z bloku portów projektu (docs/konfiguracja.md, blok_portow).
const PORT_PODGLADU = 55526;
const baseURL = process.env.BASE_URL || `http://127.0.0.1:${PORT_PODGLADU}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    trace: "retain-on-failure",
  },
  projects: [
    // Test łańcucha (W-76 R1, decyzja właściciela 2026-12-09): osobny projekt tylko w chromium.
    { name: "chromium", use: { ...devices["Desktop Chrome"] }, testIgnore: ["**/lancuch/**", "**/zrzuty/**"] },
    { name: "webkit", use: { ...devices["Desktop Safari"] }, testIgnore: ["**/lancuch/**", "**/zrzuty/**"] },
    { name: "lancuch", testDir: "./e2e/lancuch", use: { ...devices["Desktop Chrome"] } },
    // Zrzuty dokumentacji (W-83, ADR-038 pkt 5): tylko z ZRZUTY=1 (workflow zrzuty.yml), poza pnpm test:e2e.
    ...(process.env.ZRZUTY === "1"
      ? [
          {
            name: "zrzuty",
            testDir: "./e2e/zrzuty",
            use: {
              ...devices["Desktop Chrome"],
              locale: "pl-PL",
              timezoneId: "Europe/Warsaw",
              contextOptions: { reducedMotion: "reduce" as const },
              // Pola dat rysuje sama przeglądarka w swoim języku, `locale` ich nie zmienia.
              launchOptions: { args: ["--lang=pl-PL"] },
            },
          },
        ]
      : []),
  ],
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: `pnpm preview --host 127.0.0.1 --port ${PORT_PODGLADU} --strictPort`,
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      },
});
