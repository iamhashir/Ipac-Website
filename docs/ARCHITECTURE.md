# IPAC Architecture

## Purpose

This is the compact architecture blueprint for IPAC. It captures verified system shape and the main domains without becoming the future full documentation site.

Verified on 2026-08-08 from current code, package/config files, generated route/types files, and Supabase MCP.

## System Overview

```text
Admin Web Application
        |
        v
     Supabase
        ^
        |
Mobile / Operations Application
```

The admin and mobile apps share one Supabase backend. Backend changes can affect both applications even when the change is made for one screen.

## Applications

Admin app:

- location: `admin-panel/`
- purpose: main desktop interface for internal operations and restricted client views
- stack: React 19, TypeScript, TanStack Start/Router/Query, Vite 7, Nitro `vercel`, Supabase JS, Tailwind/DaisyUI, Radix UI, Zod, Vitest, Biome
- route access: `src/lib/access.ts` and `src/hooks/usePageAccess.ts`
- auth: `src/hooks/useAuth.ts`, `src/middleware/auth.ts`
- central Supabase access: `src/lib/supabase.ts`
- server workflows: `server/api/`

Mobile app:

- location: `ipac_mobile/`
- purpose: onsite operations, especially packer workflows
- stack: React Native, Expo 54, Expo Router, Supabase JS, React Context, AsyncStorage, NativeWind/Tailwind
- route entry: `app/index.tsx`
- auth/session: `utils/AuthContext.tsx`, `utils/PackerSessionContext.tsx`, `utils/api/supabase.ts`
- current root routing sends `admin/director/sales` to mobile admin screens and `packer` to packer screens
- older mobile admin screens still exist; verify current usage before treating them as future architecture

## Supabase Backend

Verified project:

```text
name: ipac-operations-app
ref: fqynbudvpvpiljdrrvem
region: ap-south-1
database: Postgres 17
```

Verified backend shape:

- 67 public tables, all with RLS enabled and at least one policy
- public views: `packer_availability_status`, `task_status_view`, `user_effective_permissions`
- public storage buckets: `media`, `signatures`
- active Edge Function: `create-user`
- many public functions/RPCs, including both invoker and security-definer functions
- trigger-driven behavior in orders, package instances, packed items, team membership, profiles, reports, settings, and maintenance tasks

Supabase provides auth, database, RLS, RPCs/functions, triggers, storage, and Edge Functions. The backend contains business logic, not just CRUD.

## Core Domain

Central entity:

```text
orders
```

Simplified model:

```text
Client
  -> Order
     -> Item Allocations
     -> Package Definitions
     -> Package Overviews
     -> Physical Package Instances
     -> Packed Items
     -> Team / Packers
     -> Attendance
     -> Tasks
     -> Reports
```

Connected domains:

```text
Materials
Suppliers
Securing
Requests / Approvals
Audit
Client Portal
Maintenance
Users / Roles / Permissions
Media and Signatures
```

## Orders

Primary table:

```text
orders
```

Important concepts:

- client relationship: `client_id`
- customer reference: `reference`
- lifecycle: `production_status`, `commercial_status`
- project kind: `project_type` enum values `standard`, `maintenance`, `survey`
- leadership: `project_lead_id`

Many domain records eventually connect back to an order.

## Items and Allocations

Important tables:

```text
items_db
order_item_allocation
destinations
allocation_increase_requests
```

`order_item_allocation` connects order, item, and destination. Packed quantities may be recalculated through database functions/triggers, so quantity behavior is not purely frontend-owned.

## Package Model

Keep these layers distinct:

```text
order_packages      package definition/template
order_pkg_overview  grouped quantity/progress
order_pkg_instance  one physical package/box
pkd_item            item actually packed into an instance
```

Reports, QR flows, packing progress, and allocation reconciliation depend on this distinction.

### Cost Comparison

The existing database source offers Package and Box comparison levels in the control panel of a selected project. The package selector stays visible in both scopes. Package shows quantity, box type, packing type and SEI classification; Box shows internal and external dimensions and weights. The physical-box selector is only loaded in Box mode, is scoped to the selected package, and resets when the package changes. Where a package has no physical boxes, Box mode explicitly shows its shared template specifications. Both scopes read the same original and final `package_info` records. Lookup labels are resolved through their foreign keys. Dimensions and weights are per box; quantity is per package. Specifications are cached by package and not fetched again for sibling boxes. Missing final values are not replaced by original values. Recorded original and final measurements use amber and green value capsules respectively; unrecorded measurements stay neutral. Other analysis stages, filters and view options remain inactive until integrated. Stage and subsection order, expansion and visibility are local preferences shared by the results and the control panel, stored independently for each comparison level. The existing package preference key is retained; legacy box-section preferences migrate to a separate box key on first use. Hiding a stage preserves its subsection choices; dragging or keyboard reordering stays within the corresponding hierarchy. Expanding a stage animates one persistent subsection container (collapsed content is inert); sortable rows animate position rather than size. Unimplemented stages can be ordered but cannot be shown.

## Packer and Team Model

Important objects:

```text
profiles
orders
order_team_members
packer_sessions
attendance_logs
task_assignments
packer_availability_status
```

A packer's operational state can depend on role, `profiles.packer_status`, `profiles.current_order_id`, order assignment, `order_team_members.is_team_lead`, active session, attendance, and task state.

Team-lead status is order-specific. It is not the same thing as a global `project_lead` role.

## Tasks

Standard tasks:

```text
tasks
task_logs
task_assignments
task_packages
task_status_view
```

Maintenance tasks:

```text
maintenance_task_log
maintenance_task_assignments
```

Maintenance categories are `survey`, `unpack`, and `repack`. Do not assume standard and maintenance tasks share identical behavior.

## Materials and Securing

Material tables:

```text
materials
material_variants
material_tags
material_variant_tags
suppliers
supplier_pricing
units_of_measure
order_package_materials
```

Securing tables:

```text
beam
securing_template
order_package_securing
```

Securing is modeled separately from normal material rows.

## Requests, Communications, Reports

Request/approval tables:

```text
material_requests
material_variant_requests
supplier_pricing_requests
allocation_increase_requests
request_audit_log
```

Supplier communication code:

```text
server/api/webhooks/resend/inbound.post.ts
src/features/inventory-communications/
```

Reporting tables:

```text
report_batch
report_template_settings
client_report
client_order
client_shipment
client_quality_control
instance_c_report_map
client_report_orders
client_report_collaborators
signatures
```

Reports depend on order/client links, package instance status, packed timestamps, destinations, item counts, media/QR links, settings, and signatures.

## Trigger-Driven Behavior

Live triggers currently exist on:

```text
app_settings
client_report
maintenance_task_assignments
maintenance_task_log
order_pkg_instance
order_pkg_overview
order_team_members
orders
pkd_item
profiles
```

Important trigger effects include packer status synchronization, single active order enforcement, package overview rollups, allocation packed quantity sync, report number assignment, and `updated_at` maintenance.

Always inspect triggers/functions before changing frontend mutations around these tables.

## Auth and Privileged Workflows

Both apps use Supabase Auth.

Admin username login uses `get_user_email_by_username` before password sign-in.

The active Edge Function is `create-user`. It uses a service-role key server-side and is a privileged user-management workflow.

## Principles

1. Verify current code and Supabase before trusting old docs.
2. Treat Supabase as shared infrastructure.
3. Check both apps before changing shared tables, RPCs, RLS, auth, or storage.
4. Keep package definitions, overviews, instances, and packed items distinct.
5. Treat role names as technical details, not business truth.
6. Expect database triggers to change state indirectly.
7. Prefer small, focused changes with validation.

## Analytics foundation

The Analytics hub is separate from operational Reports. The pathless `/_admin` route owns the persistent sidebar and workspace; the `/analytics` layout retains its access checks and page-specific content container. `/analytics/cost-comparison` is a single segmented workspace with Existing Database selected by default. Excel selection stays local; the project table reads only RLS-scoped order metadata. Selecting either source collapses the picker to a compact toolbar. No nested source routes, workbook parsing or costing yet. The typed module registry lives in `src/features/analytics/config/modules.ts`.

Future architecture: source adapters → normalized planned/actual model → shared calculation engine → comparison UI. Preserve the imported baseline, do not treat missing actuals as zero, and distinguish per-box measurements from package totals. No production writes or schema changes are included in the foundation.

The hub displays six approved modules: Cost Comparison, Material Analysis, Manpower Analysis, Profitability, Additional Costs and Packaging Statistics. Only Cost Comparison is navigable; the other five are non-interactive, in-development cards. Module availability is represented by the registry's discriminated status type, not by placeholder routes. Preserve user-approved page copy unless explicitly asked to change it.

Use the existing primary blue palette for active controls, focus, and navigation. Excel green is an icon accent only.

The Cost Comparison selector uses an animated full-surface primary-blue selection instead of an underline. Workspace responsiveness is based on available container width (including when the sidebar is present): narrow project tables move client/status into the project cell, and source controls and the selected-source toolbar adapt without page-level horizontal scrolling. Analytics uses the same persistent sidebar at every viewport width as other admin pages.

The selected-source toolbar separates Back from Change source. Back restores only the active source browser without showing the segmented selector; project search, client filter and pagination are controlled by the parent workspace and survive browser unmounting. Change source restores the segmented selector. This is local UI state, not browser-history routing.

After either source is selected, `ComparisonWorkspace` renders a collapsible control panel and permanent synchronized Original Excel / Final Production / Variance columns. Shared comparison rows accept section-specific variance content. Numeric values use final minus original (quantity, cm or kg, rounded to six decimal places): positive green, negative red, zero grey, and missing values a grey dash. Categorical comparisons use stored IDs, showing Changed in red, Unchanged in grey, or a grey dash when either ID is missing. The panel owns its local collapse state. Existing Database loads the two package versions directly; workbook parsing and cost calculations are not integrated yet.

## Admin application shell

`src/routes/_admin.tsx` is a pathless parent for admin pages. `src/components/layouts/AdminLayout.tsx` renders the sidebar and scrollable route outlet once, retains the existing role policy, and resets workspace scrolling on pathname changes. Admin route files live under `src/routes/_admin/`; public URLs, login, and client portal routes remain unchanged. Page loading and error content belongs inside the shared shell. The desktop sidebar is now collapsible without remounting the outlet or sidebar; its controlled preference lives in the shared shell and is stored locally under `ipac-admin-sidebar`. The sidebar animates its width and label visibility using Motion, keeps icon actions and accessible names available when collapsed, and respects reduced motion. The full-height divider supports pointer dragging and keyboard resizing. Motion tracks temporary width between 4.5rem and 16rem without updating React state per move; release snaps to the nearer endpoint and cancellation restores the saved state. The mobile drawer and responsive layout polish remain separate follow-up changes.

The layout regression tests in `src/components/layouts/AdminLayout.test.tsx` use a memory router and mocked authentication to verify sidebar/workspace persistence, scroll reset, collapse/expand behavior, preference restoration, resilient storage access, access redirects, and separation from login and portal routes. Run them with `npm test -- src/components/layouts/AdminLayout.test.tsx`; regenerate the route tree through the normal Vite build when route files change.

Sidebar tooltips use one shared, body-mounted overlay in `src/components/SidebarTooltip.tsx`. They appear without a hover timer in both sidebar modes, support keyboard focus and Escape, and avoid clipping by the scrollable navigation. The 80ms entrance respects reduced motion; native browser tooltips are not used for sidebar controls. Tooltips are suspended while dragging the divider.
