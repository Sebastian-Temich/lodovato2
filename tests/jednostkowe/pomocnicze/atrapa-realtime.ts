// Atrapa kanałów Supabase Realtime (issue #149, T48; ADR-033): `supabase.channel(nazwa)` zwraca kanał,
// który zapisuje słuchaczy `postgres_changes`, przyjmuje callback `subscribe` i pozwala w teście wysłać
// zdarzenie tabeli albo zmianę stanu kanału. `removeChannel` zamyka kanał jak supabase-js (status CLOSED).
// Bez sieci i bez prawdziwego klienta.
import { vi } from "vitest";

export type StatusKanalu = "SUBSCRIBED" | "CHANNEL_ERROR" | "TIMED_OUT" | "CLOSED";

export interface SluchaczZmian {
  typ: string;
  filtr: { event?: string; schema?: string; table?: string; filter?: string };
  cb: (zdarzenie: unknown) => void;
}

export interface AtrapaKanalu {
  nazwa: string;
  sluchacze: SluchaczZmian[];
  naStatus?: (status: StatusKanalu, blad?: Error) => void;
  on: (typ: string, filtr: SluchaczZmian["filtr"], cb: (zdarzenie: unknown) => void) => AtrapaKanalu;
  subscribe: (cb?: (status: StatusKanalu, blad?: Error) => void) => AtrapaKanalu;
}

function utworzAtrapeRealtime() {
  const kanaly: AtrapaKanalu[] = [];

  const channel = vi.fn((nazwa: string) => {
    const kanal: AtrapaKanalu = {
      nazwa,
      sluchacze: [],
      on(typ, filtr, cb) {
        kanal.sluchacze.push({ typ, filtr, cb });
        return kanal;
      },
      subscribe(cb) {
        kanal.naStatus = cb;
        return kanal;
      },
    };
    kanaly.push(kanal);
    return kanal;
  });

  const removeChannel = vi.fn((kanal: AtrapaKanalu) => {
    kanal.naStatus?.("CLOSED");
    return Promise.resolve("ok");
  });

  return {
    supabase: { channel, removeChannel },
    channel,
    removeChannel,
    kanaly,
    /** Kanały, których nie zamknięto przez removeChannel. */
    otwarte(): AtrapaKanalu[] {
      const zamkniete = new Set(removeChannel.mock.calls.map(([k]) => k));
      return kanaly.filter((k) => !zamkniete.has(k));
    },
    /** Zdarzenie Postgres Changes z tabeli `tabela` do wszystkich pasujących słuchaczy otwartych kanałów. */
    emituj(tabela: string, zdarzenie: "INSERT" | "UPDATE" | "DELETE" = "INSERT") {
      for (const kanal of this.otwarte()) {
        for (const s of kanal.sluchacze) {
          if (s.typ !== "postgres_changes" || s.filtr.table !== tabela) continue;
          if (s.filtr.event && s.filtr.event !== "*" && s.filtr.event !== zdarzenie) continue;
          s.cb({ schema: "public", table: tabela, eventType: zdarzenie, new: {}, old: {} });
        }
      }
    },
    /** Zmiana stanu ostatniego otwartego kanału (np. CHANNEL_ERROR, SUBSCRIBED). */
    ustawStatus(status: StatusKanalu) {
      const otwarte = this.otwarte();
      otwarte[otwarte.length - 1]?.naStatus?.(status);
    },
    wyczysc() {
      kanaly.length = 0;
      channel.mockClear();
      removeChannel.mockClear();
    },
  };
}

// Jedna instancja na plik testów: vi.mock klienta Supabase zwraca realtime.supabase (z dodatkami testu).
export const realtime = utworzAtrapeRealtime();
