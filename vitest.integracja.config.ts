import { defineConfig } from "vitest/config";
import path from "path";

// Testy integracyjne na lokalnym Supabase (pnpm test:integracja), uruchamia je job CI integracja.
// Wymagane zmienne: SUPABASE_URL i SUPABASE_ANON_KEY z `supabase status` lokalnej bazy, nigdy chmury
// (ADR-002). Edge functions muszą działać przez `supabase functions serve`.
export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/integracja/**/*.test.ts"],
    testTimeout: 30_000,
    hookTimeout: 30_000,
    fileParallelism: false,
  },
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
});
