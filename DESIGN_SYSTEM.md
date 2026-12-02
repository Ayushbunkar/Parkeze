# ParkEazy UI/UX Design System

A unified, mobility-tech design system powering the **Customer App**, **Provider Dashboard**, **Attendant Gate Console**, and **Super Admin Enterprise Portal**.

---

## 1. Brand Identity & Color Tokens

| Token | Light Mode | Dark Mode | Usage |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#F8FAFC` | `#0B1220` | Application viewport background |
| `--bg-surface` | `#FFFFFF` | `#111B2E` | Primary cards, sidebars, headers |
| `--bg-surface-elevated` | `#FFFFFF` | `#162238` | Modals, popovers, KPI cards |
| `--text-primary` | `#102A56` | `#F1F5F9` | Headings, primary copy (Navy in light) |
| `--text-muted` | `#64748B` | `#94A3B8` | Secondary labels, captions |
| `--brand-navy` | `#102A56` | `#102A56` | Brand anchor & high-contrast navy |
| `--brand-primary` | `#2563EB` | `#3B82F6` | Primary actions, active states |
| `--brand-teal` | `#14B8A6` | `#14B8A6` | Availability, EV badges, positive status |

---

## 2. Typography, Spacing, Borders & Elevation

- **Fonts:** `Plus Jakarta Sans` (`--font-sans`) for UI & headings; `JetBrains Mono` (`--font-mono`) for booking codes, license plates, and financial figures.
- **Type Scale:** `.text-display` (`clamp(1.75rem, 2.5vw, 2.25rem)`), `.text-h1`, `.text-h2`, `.text-h3`, `.text-body` (`0.9375rem`), `.text-caption` (`0.75rem`).
- **Spacing Scale:** `--space-1` (`4px`) through `--space-16` (`64px`).
- **Radius Tokens:** `--radius-xs` (`6px`), `--radius-sm` (`8px`), `--radius-md` (`12px`), `--radius-lg` (`16px`), `--radius-xl` (`20px`), `--radius-2xl` (`24px`), `--radius-full` (`9999px`).
- **Shadow System:** Subtle multi-layered slate shadows in Light Mode; deep elevation + subtle 1px luminous border in Dark Mode.
- **Icons:** Lucide React (`Icon` wrapper) at `xs=14`, `sm=16`, `md=20`, `lg=24`, `xl=32` with `strokeWidth={1.75}`.

---

## 3. Global Light, Dark & System Theme

- Implemented via `next-themes` (`attribute="class"`, `defaultTheme="system"`, `enableSystem`, `storageKey="parkeazy-theme"`).
- `<meta name="color-scheme" content="light dark" />` in `src/app/layout.tsx` and `color-scheme` CSS on `:root` / `.dark` prevent initial load flash (FOUC) and automatically theme native scrollbars and form controls.

---

## 4. Reusable Component Library (`src/components/ds/`)

- **Primitives:** `Button`, `Input`, `Textarea`, `FormField`, `FormSection`, `Select`, `DatePicker`, `TimePicker`, `DropdownMenu`, `Badge`, `Card`, `Tabs`, `Breadcrumbs`, `Pagination`.
- **Overlays & Feedback:** `Modal` (native `<dialog>`), `ConfirmDialog`, `Drawer`, `BottomSheet`, `ToastProvider` / `useToast`, `Skeleton`s, `EmptyState`, `ErrorState`.
- **Data & Visualization:** `DataTable` (container-query responsive mobile cards), `MetricCard`, `ChartCard`, `ParkBarChart`, `ParkAreaChart`, `ParkDonutChart`.
- **Application Shells:** `AppShell`, `AppSidebar` (collapsible), `DashboardHeader` (with search, notifications, theme toggle, profile menu), `MobileBottomNav`, `CustomerShell`, `ProviderShell`, `AdminShell`.

---

## 5. Responsive Breakpoint & Overflow Standards

- Tested across `320px`, `375px`, `414px`, `768px`, `1024px`, `1440px`, and `1920px`.
- Minimum `44px` touch targets on mobile controls, `env(safe-area-inset-bottom)` on bottom bars, and `overflow-x: clip` on `body` to prevent accidental horizontal scrolling.
