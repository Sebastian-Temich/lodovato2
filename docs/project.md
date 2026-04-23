# Dokumentacja Projektu: Lodowato CRM (Ice Cream OS)

## Przegląd
Lodowato CRM to kompleksowy system operacyjny dla manufaktury lodów rzemieślniczych. Aplikacja służy do zarządzania całym procesem powstawania i dystrybucji lodów: od produkcji, przez magazynowanie, logistykę (kierowcy), aż po punkty sprzedaży (POS) i obsługę klientów B2B.

## Stos Technologiczny

### Frontend
- **Framework**: [React](https://react.dev/) (v18)
- **Build Tool**: [Vite](https://vitejs.dev/)
- **Język**: [TypeScript](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **UI Components**: [shadcn/ui](https://ui.shadcn.com/) (oparte na Radix UI)
- **Ikony**: [Lucide React](https://lucide.dev/)
- **State Management / Data Fetching**: [TanStack Query](https://tanstack.com/query/latest) (React Query)
- **Routing**: [React Router](https://reactrouter.com/) (v6)
- **Formularze**: [React Hook Form](https://react-hook-form.com/) + [Zod](https://zod.dev/) (walidacja)
- **Wykresy**: [Recharts](https://recharts.org/)
- **Daty**: [date-fns](https://date-fns.org/)
- **Powiadomienia**: [Sonner](https://sonner.emilkowal.ski/)

### Backend (BaaS)
- **Platforma**: [Supabase](https://supabase.com/)
- **Baza Danych**: PostgreSQL
- **Autentykacja**: Supabase Auth
- **Bezpieczeństwo**: Row Level Security (RLS) policies
- **Real-time**: Supabase Realtime (opcjonalnie do powiadomień)

## Struktura Katalogów

- `/src`
  - `/components` - Komponenty UI (zarówno shadcn jak i customowe)
  - `/contexts` - Konteksty React (np. AuthContext)
  - `/hooks` - Customowe hooki (np. `use-toast`)
  - `/integrations` - Integracja z Supabase (klient)
  - `/lib` - Biblioteki pomocnicze (`utils.ts`)
  - `/pages` - Główne widoki aplikacji (Dashboardy dla różnych ról)
  - `/types` - Definicje typów TypeScript
- `/supabase`
  - `/migrations` - Pliki SQL z migracjami bazy danych
  - `config.toml` - Konfiguracja lokalna Supabase
- `/public` - Zasoby stayczne

## Uruchomienie Projektu

### Wymagania
- Node.js (v18+)
- npm / yarn / bun

### Instalacja
```bash
npm install
```

### Uruchomienie lokalne
```bash
npm run dev
```

### Build produkcyjny
```bash
npm run build
```

## Konwencje Kodowania
- **Komponenty**: Funkcyjne z użyciem hooków.
- **Importy**: Alias `@/` wskazuje na katalog `src`.
- **Style**: Utility-first z Tailwind CSS.
- **Typowanie**: Ścisłe typowanie TypeScript, unikamy `any`.
- **Zarządzanie stanem**: Preferowany React Query do stanu serwerowego, Context API do stanu globalnego UI.
