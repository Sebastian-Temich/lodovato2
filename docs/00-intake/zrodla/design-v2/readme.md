# Lodowato Design System

Design system for **Lodowato CraftOS** — an offline-first PWA that runs the operations of an artisanal ice-cream manufacturer ("System operacyjny produkcji lodów"): production batches, the central freezer (Mroźnia), warehouse, deliveries, points of sale (POS) and wholesale B2B ordering. The UI is Polish-only.

## Sources
- Live app: https://lodovato2.lovable.app/ (login-protected)
- GitHub: **https://github.com/Sebastian-Temich/lodovato2** (branch `main`) — React 18 + Vite + TypeScript, shadcn/ui (Radix) + Tailwind, lucide-react icons, Supabase backend. Key files: `src/index.css` (tokens), `tailwind.config.ts`, `src/components/ui/*` (shadcn overrides), `src/components/DashboardLayout.tsx`, `src/pages/*Dashboard.tsx`, `docs/prd.md`.
- Explore the repo further for any screen not recreated here (Admin, Production, Warehouse, Driver, Logistics, CEO panels) — it is the ground truth.

## Product surfaces
One app, eight role dashboards (`ROLE_LABELS`): PREZES (CEO), ADMINISTRATOR, PRODUKCJA, MAGAZYN, KIEROWCA (driver), PUNKT SPRZEDAŻY (POS), KLIENT B2B, LOGISTYKA. Each role lands on its own dashboard inside the same `DashboardLayout` (peach header, white content). Unassigned users see a "pending approval" screen. The UI kit covers Login, Pending approval and every role dashboard (Admin/Prezes, Produkcja, Magazyn, Logistyka, Kierowca, POS, B2B).

## Index
- `styles.css` — entry; @imports only.
- `tokens/` — `fonts.css`, `colors.css` (HSL triplets + hex + semantic aliases, `.dark`), `typography.css`, `spacing.css` (spacing, radii, control heights), `effects.css` (shadows, motion, polka-dot pattern + keyframes), `base.css`.
- `components/components.css` — `.ldw-*` classes used by the React components.
- `components/<group>/` — React components (`.jsx` + `.d.ts` + `.prompt.md` + one `*.card.html`).
- `guidelines/` — foundation specimen cards (Colors, Type, Spacing, Brand).
- `ui_kits/craftos/` — click-through app recreation (`index.html`, README).
- `assets/` — `app-icon-192.svg`, `app-icon-512.svg` (PWA icons), `favicon.ico`.
- `fonts/` — Inter variable woff2 (latin, latin-ext).
- `SKILL.md`, `github.md`, `thumbnail.html`.

## Components
Runtime namespace: `window.LodowatoDesignSystem_3fea07`. Load `styles.css`, the Lucide UMD script, then `_ds_bundle.js`.

- **core/** — Icon, Button
- **forms/** — Input, Textarea, Label, Select, Checkbox, RadioGroup, Switch, ToggleGroup
- **display/** — Card (+ CardHeader, CardTitle, CardDescription, CardContent, CardFooter), Badge, Table, Progress, Skeleton, Separator, Alert
- **navigation/** — Tabs, Accordion, Collapsible
- **overlays/** — Dialog, AlertDialog, Sheet, Popover, Tooltip, DropdownMenu, Calendar
- **feedback/** — Toast, ConnectionStatus
- **lodowato/** — AppHeader, PageHero, ActionTile, KPICard, FlavorTile, StatusBadge, SummaryTile, PinPad

The inventory mirrors the shadcn primitives the app actually imports plus the recurring Lodowato patterns (header, hero, action grid, KPI cards, flavor grid, B2B status badges, container summary tiles, PIN pad).

### Intentional additions
- **Icon** — wrapper around the Lucide UMD build, since lucide-react can't be imported in bundle-less HTML.
- **Select / Popover / DropdownMenu / Tooltip / Calendar** are simplified non-Radix versions that keep the source styling.

## UI kits
- `ui_kits/craftos/` — Login, Pending approval, Admin (KPI + alerts), Produkcja (flavor grid → batch modal, freezer table), Magazyn (inventory table, loss form), Logistyka (summary, picking queue), Kierowca (route, delivery detail + signature), POS, B2B. See its README for exact coverage.

---

## CONTENT FUNDAMENTALS
- **Language:** Polish only, with full diacritics (ą ć ę ł ń ó ś ź ż). Never English UI copy.
- **Casing:** Labels, buttons, card titles, tile names and page titles are UPPERCASE (often via CSS `uppercase`): "ZALOGUJ SIĘ", "INWENTARYZACJA", "PODSUMOWANIE KUWET", "PANEL B2B". Body text, descriptions and toasts are sentence case.
- **Voice:** Direct, operational, second-person singular imperative (ty-form, informal): "Wpisz stan faktyczny", "Sprawdź stany na punkcie", "Potwierdź odbiór dostaw", "Skontaktuj się z administratorem…". "Twoim kontem", "Zapomniałeś hasła?".
- **Hero descriptions** are a single full sentence explaining what the panel is for, often with an em dash: "Panel Punktu Sprzedaży — aktualny stan, braki na żywo, dostawy i historia operacyjna."
- **Domain vocabulary:** kuweta / kuwety (ice-cream tub, the main unit), szt (pieces), g (grams), Mroźnia (central freezer), Witryna (display case), Szafa (storage freezer), Braki (shortages), Inwentaryzacja (stock-take), Partia (batch), Dojrzewa (still ripening, <18h). Units go after numbers in smaller muted type: "14 szt", "95 zł / kuweta".
- **Status / errors:** short and factual. Toast: title + one-line description ("Zamówienie anulowane" / "Zarezerwowany towar został zwrócony do puli."). Errors: "Hasła nie są identyczne", "Nie znaleziono smaków".
- **Loading verbs** in caps with ellipsis: "LOGOWANIE...", "WYSYŁANIE...".
- **Emoji:** essentially none. The single exception is 🍦 in the B2B product card image area. Do not add others.
- **Vibe:** a sturdy, confident tool for staff on tablets and phones — bold, terse, zero marketing fluff.

## VISUAL FOUNDATIONS
- **Colour:** four-colour brand: Peach `#FDBA74` (warm, artisanal — header, hero, secondary, accent, hover), Black `#000` (primary actions, text, focus ring), Red `#EF4444` (errors, low stock, logout hover), White content. Neutrals are warm (hue 30): muted `#F7F5F2`, border `#EAE5E0`. Order statuses use Tailwind 500s (amber, blue, indigo, violet, emerald, orange). Flavors carry their own category pastel. Dark theme flips primary to peach on near-black.
- **Type:** Inter only. Headings and big numbers are Black (900) with -0.025em tracking; labels/buttons Bold 700 uppercase with 0.05em tracking; body 400/500 at 14–16px. Numbers use `tabular-nums`. Smallest labels drop to 10px uppercase bold muted.
- **Backgrounds:** flat colour. The only texture is the **polka-dot pattern** (black 2px dots, 24px grid, 8% alpha) — full-strength behind the login card, 30% opacity inside the peach page hero. No photography, no gradients, no illustrations.
- **Layout:** no sidebar. Fixed 64px peach header (wordmark | role | user + Wyloguj), content in a 1400px container with 16px gutters and 32px top padding, sections stacked with 24px gaps. Navigation inside a dashboard is a full-width Tabs bar (admin: 17 icon tabs). Touch-first grids (2 cols mobile, 3–4 desktop, gap 12–16).
- **Cards:** white, radius 12px, **2px** sand border (`border-2` used almost everywhere), shadow-sm. Interactive cards: hover → shadow-lg + border black/30, press → scale .95. Highlighted cards: solid black 2px border + peach/20 fill. Auth card: no border, shadow-2xl.
- **Corner radii:** base 12px (`--radius`); buttons/inputs 10px; checkbox/tab triggers 8px; hero + icon wells 16px; badges, PIN dots, switch fully round.
- **Borders:** 1px sand default; 2px for cards, tiles and XL search; black/10 hairlines inside peach areas; tinted 2px borders on alert rows (red/30, amber/30, blue/30).
- **Shadows:** Tailwind scale only — sm resting, md active tab/popover, lg hover + brand button + dialog, xl brand-button hover, 2xl auth card. No inner shadows, no coloured glows.
- **Hover:** fills go to 90%/80% opacity; outline/ghost buttons fill peach; logout goes black → red; text links go muted → black; table rows get muted/50.
- **Press:** `active:scale-[0.98]` buttons, `active:scale-95` tiles.
- **Focus:** 2px black ring with 2px white offset.
- **Motion:** quick and plain — transition-all 150ms; fade-in/slide-in 300ms ease-out (10px travel); dialogs zoom-95 + fade 200ms; sheets slide 500ms; skeleton pulse; Loader2 spin. No bounces.
- **Transparency & blur:** black/80 modal overlay; white/80 badges over peach; alpha tints for alert/KPI wells. No backdrop blur.
- **Imagery:** none beyond flavor colour blocks. If imagery is ever needed, keep it warm and flat to sit with the peach.

## ICONOGRAPHY
- **Lucide** (lucide-react 0.462) is the sole icon system — 2px stroke, round caps, outline only. Here it loads from CDN (`https://unpkg.com/lucide@0.462.0/dist/umd/lucide.min.js`) via the `Icon` component.
- Sizes: 16px inside buttons/tabs/inputs, 20px card titles & KPI wells, 28px action tiles, 32px flavor tiles, 40px (stroke 2.5) login mark.
- Icons often sit in a coloured **well**: peach square (rounded-2xl) on action tiles, black when highlighted, tinted 40px squares on KPI cards, translucent circles on flavor tiles.
- Frequent glyphs: IceCream, Snowflake, Package, PackageCheck, Truck, Warehouse, ClipboardCheck, ClipboardList, AlertTriangle, History, ShoppingCart, ShoppingBag, LayoutDashboard, LogOut, Loader2, Search, Plus/Minus, Clock, CheckCircle2, Layers, Box, Wifi/WifiOff.
- No icon font, no sprite, no PNG icons. Unicode is used only for the PIN mask dot (●). Emoji: only 🍦 in B2B product cards.
- **Logo:** the repo has **no logo file**. The brand is the typeset wordmark "LODOWATO" (Inter Black, -0.025em) plus the Lucide IceCream glyph. The PWA icons in `assets/` (peach rounded square with a cone) are the only brand graphics — use them as app icons, don't redraw them.
