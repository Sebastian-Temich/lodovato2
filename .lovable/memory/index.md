# Memory: index.md
Updated: now

# Project Memory

## Core
- **Lodowato CraftOS (V1.2 MVP)**: Single Source of Truth for ice cream traceability.
- **Tech**: Supabase (Auth/Postgres), React 18, TanStack Query (Soft Offline).
- **Brand**: Peach #FDBA74, Black #000000, Red #EF4444 (alerts). Bold uppercase headers, polka dot bg.
- **Ledger**: INSERT-ONLY. Never mutate inventory moves; create 'adjustment' entries.
- **Delivery**: Goods remain 'in transit' until recipient physically confirms delivery.
- **Ripening**: 'DOJRZEWANIE' (<18h since production) is an INFORMATIONAL ALERT only — never a hard block. User confirms via AlertDialog and continues.

## Memories
- [Ledger Architecture](mem://architecture/ledger) — INSERT-ONLY inventory movement model and constraints
- [Inventory Calculation](mem://architecture/inventory) — SQL views for calculating dynamic stock levels
- [Tech Stack & Integrations](mem://architecture/tech-stack) — Core technologies, offline mode, and external services
- [Users and Roles](mem://auth/users-and-roles) — System roles, permissions, and registration workflow
- [UI Guidelines](mem://design/ui-guidelines) — Industrial UI constraints and responsiveness rules
- [Production Module](mem://features/production) — Freezing entry, ripening logic, and quality control
- [B2B Ordering System](mem://features/b2b) — B2B allocation, reservations, and order lifecycle
- [POS Module](mem://features/pos) — POS inventory tracking and automatic replenishment calculation
- [Logistics Module](mem://features/logistics) — Unified routing, picking rules, and POS fulfillment
- [Admin and Warehouse](mem://features/admin-and-warehouse) — Admin capabilities, KPIs, and locations management
- [Product Registry](mem://features/products) — Flavor dictionary and dry goods management
