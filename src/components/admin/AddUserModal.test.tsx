// „Nowy Użytkownik” z „Użytkowników” (issue #261, T76; W-92/K3, K4, W-96, stany ekranu karty W-92).
// Okno otwierane z UsersList przyciskiem „DODAJ UŻYTKOWNIKA”; atrapa edge function admin-users.
// Select z shadcn/ui zastąpiony natywnym <select> (jak w w89-listy-rol.test.tsx).
import { beforeEach, describe, expect, test, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { hasloZgodne } from "@/lib/haslo";

const invoke = vi.hoisted(() => vi.fn());
const toast = vi.hoisted(() => vi.fn());

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: { getSession: async () => ({ data: { session: { access_token: "atrapa" } } }) },
    functions: { invoke },
  },
}));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast }) }));
vi.mock("@/components/ui/select", () => ({
  Select: ({ value, onValueChange, children }: { value?: string; onValueChange: (v: string) => void; children: ReactNode }) => (
    <select aria-label="lista ról" value={value} onChange={(e) => onValueChange(e.target.value)}>
      <option value="">—</option>
      {children}
    </select>
  ),
  SelectTrigger: () => null,
  SelectValue: () => null,
  SelectContent: ({ children }: { children: ReactNode }) => <>{children}</>,
  SelectItem: ({ value, children }: { value: string; children: ReactNode }) => <option value={value}>{children}</option>,
}));

import { UsersList } from "./UsersList";

const ZASADA = "Hasło musi mieć co najmniej 8 znaków, literę i cyfrę";
const DOBRE = "tymczasowe1";

/** Odpowiedź create_user; list_users zawsze zwraca pustą listę. */
let odpowiedz: () => Promise<unknown>;
const wywolaniaZapisu = () => invoke.mock.calls.filter(([, o]) => o.body.action === "create_user");

beforeEach(() => {
  toast.mockReset();
  invoke.mockReset();
  odpowiedz = async () => ({ data: { success: true, userId: "u-nowe" }, error: null });
  invoke.mockImplementation((_nazwa: string, o: { body: { action: string } }) =>
    o.body.action === "create_user" ? odpowiedz() : Promise.resolve({ data: { users: [] }, error: null }),
  );
});

async function otworz() {
  render(<UsersList />);
  fireEvent.click(await screen.findByRole("button", { name: /DODAJ UŻYTKOWNIKA/ }));
  return screen.findByRole("dialog");
}

function wypelnij(okno: HTMLElement, haslo: string) {
  fireEvent.change(within(okno).getByLabelText("Email"), { target: { value: "nowa.osoba@example.com" } });
  fireEvent.change(within(okno).getByLabelText("Imię i nazwisko"), { target: { value: "Nowa Osoba" } });
  fireEvent.change(within(okno).getByLabelText("Hasło tymczasowe"), { target: { value: haslo } });
  fireEvent.change(within(okno).getByLabelText("lista ról"), { target: { value: "driver" } });
}

const zapisz = (okno: HTMLElement) => fireEvent.click(within(okno).getByRole("button", { name: "Dodaj" }));

describe("okno „Nowy Użytkownik”", () => {
  test("W-92/K4: „Wygeneruj” wpisuje widoczne hasło zgodne z zasadą", async () => {
    const okno = await otworz();
    const pole = within(okno).getByLabelText<HTMLInputElement>("Hasło tymczasowe");
    expect(pole.value).toBe("");
    expect(pole).toHaveAccessibleDescription("Co najmniej 8 znaków, w tym litera i cyfra");

    fireEvent.click(within(okno).getByRole("button", { name: "Wygeneruj" }));
    expect(pole.type).toBe("text");
    expect(hasloZgodne(pole.value)).toBe(true);
  });

  test.each(["", "abcde12", "abcdefgh", "12345678"])(
    "W-96: hasło „%s” odrzucone przy polu, bez wywołania serwera",
    async (haslo) => {
      const okno = await otworz();
      wypelnij(okno, haslo);
      zapisz(okno);

      const pole = within(okno).getByLabelText("Hasło tymczasowe");
      expect(pole).toHaveAccessibleDescription(ZASADA);
      expect(pole).toBeInvalid();
      expect(wywolaniaZapisu()).toHaveLength(0);
    },
  );

  test("W-92/K3: poprawne dane idą do create_user z rolą i hasłem; w trakcie zapisu drugi klik nic nie robi", async () => {
    let zakoncz!: (w: unknown) => void;
    odpowiedz = () => new Promise((gotowe) => (zakoncz = gotowe));
    const okno = await otworz();
    wypelnij(okno, DOBRE);
    zapisz(okno);

    const przycisk = within(okno).getByRole("button", { name: "Dodaj" });
    expect(przycisk).toBeDisabled();
    fireEvent.click(przycisk);
    fireEvent.keyDown(okno, { key: "Escape" });
    await waitFor(() => expect(wywolaniaZapisu()).toHaveLength(1));
    expect(wywolaniaZapisu()[0][1].body).toEqual({
      action: "create_user",
      email: "nowa.osoba@example.com",
      password: DOBRE,
      name: "Nowa Osoba",
      role: "driver",
    });
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    await act(async () => zakoncz({ data: { success: true }, error: null }));
    expect(toast).toHaveBeenCalledWith(expect.objectContaining({ title: "Użytkownik dodany" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(JSON.stringify(toast.mock.calls)).not.toContain(DOBRE);
  });

  test("W-92: po błędzie serwera komunikat, a formularz zostaje wypełniony", async () => {
    const tresc = "Użytkownik z tym adresem email już istnieje";
    odpowiedz = async () => ({
      data: null,
      error: Object.assign(new Error("non-2xx"), {
        context: new Response(JSON.stringify({ error: tresc }), { status: 400 }),
      }),
    });
    const okno = await otworz();
    wypelnij(okno, DOBRE);
    zapisz(okno);

    await waitFor(() => expect(toast).toHaveBeenCalledWith(expect.objectContaining({ description: tresc })));
    await waitFor(() => expect(within(okno).getByRole("button", { name: "Dodaj" })).toBeEnabled());
    expect(within(okno).getByLabelText("Email")).toHaveValue("nowa.osoba@example.com");
    expect(within(okno).getByLabelText("Hasło tymczasowe")).toHaveValue(DOBRE);
  });
});
