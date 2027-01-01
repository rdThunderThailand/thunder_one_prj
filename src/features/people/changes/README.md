# people/changes

Change-request roster + approve/reject detail panel (`/people/changes`) — HR Manager's
"การเปลี่ยนแปลง" page. Nests under `people/` per
`docs/adr/0034-feature-folders-nest-under-app.md`.

Real data from Thunder_Core's People P4 routes (`GET/PATCH /api/core/v1/tenants/:id/changes/**`). The People
Service serves the same data at `/people/v1/...`; the path switches when the BFF calls Core through the gateway
(ClickUp CU-14ynqxzj21u and the gateway 1/2 card).

- `app/(dashboard)/(application)/people/changes/page.tsx` — Server Component: loads up to 100 requests and maps
  them with `core-mapper.ts`.
- `services/change-requests-api.ts` — `getChangeRequests` (server-only, `coreGet`, fails open to `null`),
  `decideChangeRequest` (client-safe, `requestApi` via `/api/proxy`).
- `core-mapper.ts` — Core request → `ChangeRow`; tiles and tabs from Core's tenant-wide `counts`.
- `components/`
  - `ChangesPage` — owns `activeTab` and `selectedId`; shows `LoadFailure` when the fetch failed.
  - `ChangeDetailPanel` — **real Approve/Reject** on a request waiting for approval: writes the decision to Core
    and refreshes the page. Core allows it for tenant admins only (a manager gets Core's 403 message as a toast).
    Approving records the decision; Core does not apply the new value to the member (People P4 v1).
  - `ChangeTable`, `ChangesStatTilesRow`, `ChangesTabs`, `ChangeTableControls` — presentational.
  - `ChangesHeader`, `ChangesFilterBar` — inert, as before.

Core has no before/after snapshot (unit, team, manager) for a request, so the panel shows `from → to`. Salary
changes are not change requests in Core (compensation is super-admin data).

**Not built yet**: creating a change request, the filters, search, sort, pagination past 100 requests, row
actions, Export, and the detail panel's other two tabs.
