# people/departures

Departures roster + offboarding detail panel (`/people/departures`) — HR Manager's
"ออกจากองค์กร" page. Nests under `people/` per
`docs/adr/0034-feature-folders-nest-under-app.md`.

Real data from Thunder_Core's People P5 routes (`GET/PATCH /api/core/v1/tenants/:id/offboardings/**`).
The People Service serves the same data at `/people/v1/...`; the path switches when the BFF calls Core
through the gateway (ClickUp CU-14ynqxzj21u and the gateway 1/2 card).

- `app/(dashboard)/(application)/people/departures/page.tsx` — Server Component: loads up to 100 cases and the
  org tree (for the "Division / Team" label), maps them with `core-mapper.ts`.
- `services/offboarding-api.ts` — `getOffboardings` (server-only, `coreGet`, fails open to `null`),
  `updateOffboardingStep` and `closeOffboarding` (client-safe, `requestApi` via `/api/proxy`).
- `core-mapper.ts` — Core case → `DepartureRow`; tiles and tabs from Core's tenant-wide `counts`
  (`in_progress` includes `due_soon`, so the "กำลังดำเนินการ" tab shows every open case).
- `components/`
  - `DeparturesPage` — owns `activeTab` and `selectedId`; shows `LoadFailure` when the fetch failed.
  - `DepartureDetailPanel` — **real**: a click on a step ticks or unticks it, "ดำเนินการขั้นตอนถัดไป" ticks the
    current one, and when all 10 are done "ปิดกระบวนการออกจากองค์กร" completes the case. "ยกเลิกกระบวนการ"
    cancels it. Both closes ask first (AlertDialog): completing a case makes Core set the member to
    `removed` about a minute later (Core's offboarding saga, Thunder_Core #623). Each write refreshes the page.
    A closed case is read-only.
  - `DepartureTable`, `DeparturesStatTilesRow`, `DeparturesTabs`, `DepartureTableControls` — presentational.
  - `DeparturesHeader`, `DeparturesFilterBar` — inert, as before.

**Not built yet**: starting an offboarding (needs a member picker), the filters, search, sort, pagination past
100 cases, row actions, Export, and the detail panel's other three tabs.
