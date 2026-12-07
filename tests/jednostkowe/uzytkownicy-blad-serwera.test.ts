// Powód odmowy serwera w zarządzaniu użytkownikami (issue #93, T23; W-51/K3, O-5).
// Błąd: B-301 (callAdminApi pokazywał „Edge Function returned a non-2xx status code” zamiast treści
// { error: "…" } z admin-users).
//
// Atrapa supabase.functions.invoke: odpowiedź spoza 2xx tak, jak zwraca ją supabase-js
// (FunctionsHttpError z ogólnym message i Response w context).
import { beforeEach, describe, expect, test, vi } from "vitest";

const invoke = vi.fn();
const getSession = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: { getSession: (...a: unknown[]) => getSession(...a) },
    functions: { invoke: (...a: unknown[]) => invoke(...a) },
  },
}));

import { callAdminApi } from "@/components/admin/UsersList";

const OGOLNY = "Edge Function returned a non-2xx status code";

function bladHttp(tresc: string, status = 400, contentType = "application/json") {
  const error = Object.assign(new Error(OGOLNY), {
    name: "FunctionsHttpError",
    context: new Response(tresc, { status, headers: { "Content-Type": contentType } }),
  });
  return { data: null, error };
}

describe("callAdminApi: powód odmowy z admin-users (B-301, W-51/K3)", () => {
  beforeEach(() => {
    invoke.mockReset();
    getSession.mockReset();
    getSession.mockResolvedValue({ data: { session: { access_token: "atrapa" } } });
  });

  test("B-301: treść { error: \"X\" } przy 400 daje błąd „X”", async () => {
    invoke.mockResolvedValue(bladHttp(JSON.stringify({ error: "X" })));
    await expect(callAdminApi("delete_user", { userId: "u1" })).rejects.toThrow(/^X$/);
    expect(invoke).toHaveBeenCalledWith("admin-users", { body: { action: "delete_user", userId: "u1" } });
  });

  test("B-301: treść „Nie możesz usunąć swojego konta” przy 400 trafia do komunikatu bez zmian", async () => {
    invoke.mockResolvedValue(bladHttp(JSON.stringify({ error: "Nie możesz usunąć swojego konta" })));
    await expect(callAdminApi("delete_user")).rejects.toThrow(/^Nie możesz usunąć swojego konta$/);
  });

  test("B-301: treść 403 { error: \"Brak uprawnień administratora\" } daje ten powód", async () => {
    invoke.mockResolvedValue(bladHttp(JSON.stringify({ error: "Brak uprawnień administratora" }), 403));
    await expect(callAdminApi("list_users")).rejects.toThrow(/^Brak uprawnień administratora$/);
  });

  test("B-301: treść nie-JSON daje „Błąd serwera”", async () => {
    invoke.mockResolvedValue(bladHttp("<html>502 Bad Gateway</html>", 502, "text/html"));
    await expect(callAdminApi("list_users")).rejects.toThrow(/^Błąd serwera$/);
  });

  test("B-301: treść JSON bez pola error daje „Błąd serwera”", async () => {
    invoke.mockResolvedValue(bladHttp(JSON.stringify({ message: "coś" })));
    await expect(callAdminApi("list_users")).rejects.toThrow(/^Błąd serwera$/);
  });

  test("B-301: pusta treść daje „Błąd serwera”", async () => {
    invoke.mockResolvedValue(bladHttp("", 500, "text/plain"));
    await expect(callAdminApi("list_users")).rejects.toThrow(/^Błąd serwera$/);
  });

  test("B-301: błąd bez odpowiedzi (brak context, np. sieć) daje „Błąd serwera”", async () => {
    invoke.mockResolvedValue({ data: null, error: Object.assign(new Error("Failed to send a request"), { name: "FunctionsFetchError" }) });
    await expect(callAdminApi("list_users")).rejects.toThrow(/^Błąd serwera$/);
  });

  test("odpowiedź 2xx z polem error dalej daje ten powód (ścieżka bez zmian)", async () => {
    invoke.mockResolvedValue({ data: { error: "Y" }, error: null });
    await expect(callAdminApi("list_users")).rejects.toThrow(/^Y$/);
  });

  test("odpowiedź 2xx bez błędu zwraca dane", async () => {
    invoke.mockResolvedValue({ data: { users: [] }, error: null });
    await expect(callAdminApi("list_users")).resolves.toEqual({ users: [] });
  });
});
