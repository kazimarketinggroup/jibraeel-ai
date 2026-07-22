# DealFlow — Frontend

A multi-tenant B2B SaaS frontend (sales pipeline + invoicing + tasks/projects + team management) built with an Apple-style black & white theme. UI-only, wired to a mock service layer that swaps cleanly to a real backend (e.g. Supabase) later.

## Stack

- **Next.js 14** (App Router, TypeScript strict)
- **Tailwind CSS** + shadcn-style component primitives (Radix under the hood)
- **Framer Motion** — page transitions, chart draw-in, kanban drag, scroll reveals
- **Recharts** — monochrome-styled charts
- **TanStack Query** — async server-state + optimistic updates
- **TanStack Table** — invoices / deals list views
- **Zustand** — lightweight UI state (sidebar, theme role preview, company/logo)
- **@dnd-kit** — pipeline kanban drag & drop
- **React Hook Form + Zod** — forms & validation
- **next-themes** — dark (true-black OLED) / light (Apple off-white) toggle
- **sonner** — toasts

## Getting started

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
npm run typecheck
```

> Note: fonts use an offline-safe SF-Pro-like system stack. To use Inter/Geist as
> a webfont, self-host it and set the `--font-inter` CSS variable (already first
> in the Tailwind `sans` stack).

## Architecture

```
src/
  app/
    (marketing)/        # public: landing, pricing (sticky blur nav + footer)
    (auth)/             # login, signup, invite/[token]
    onboarding/         # multi-step wizard
    (app)/              # authenticated shell: dashboard, deals, invoices,
                        # tasks, projects, team, settings, notifications
  components/
    ui/                 # shadcn-style primitives (button, dialog, sheet, …)
    shared/             # KpiCard, DataTable, EmptyState, charts, badges, …
    app/                # AppShell, Sidebar, Topbar, nav config
    marketing/          # Hero, FeatureSection, PricingTable, FAQ, mockups
    deals/ tasks/ projects/ invoices/ team/ invoices/  # module components
  services/             # typed data access — THE swap point for Supabase
  hooks/                # React Query hooks (useDeals, useCreateTask, …)
  store/                # Zustand stores (ui, company)
  lib/                  # types, mock-data, formatters, utils, lookups
  middleware.ts         # route-protection stubs
```

### Swapping in a real backend

All data access goes through `src/services/*.ts`, which currently read/write an
in-memory mock DB (`src/services/db.ts`). Replace each service function's body
with real fetch/Supabase calls — the React Query hooks and every component stay
untouched. The domain models in `src/lib/types.ts` define the contract.

## Roles

Two roles drive the UI: **Admin** (full access) and **Employee** (scoped).
Gating is enforced with the `useRole()` hook + `<RequireRole>` wrapper and
mirrored in `middleware.ts`. Since auth is out of scope, a **role switcher** in
the top bar lets you preview the app as either role (this control would not
exist in production).

Key employee rules implemented:
- Invoices nav item hidden; page guarded.
- Deals are read-only (no drag, no edit).
- Tasks: edit only your own; tasks assigned to others render read-only with a
  "view only" banner; **no delete affordance is rendered at all** for employees.
- Projects/Team/Settings scoped to read-only / personal where specified.
