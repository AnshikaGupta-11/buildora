# BUILDWISE — Integrated Construction Site Management Platform

**Build Smarter. Build Better.**

BUILDWISE is a unified, responsive React + Vite + Tailwind CSS frontend for civil engineers, site engineers, construction supervisors, and project managers. It integrates site telemetry, survey & measurement engineering tools, material inventory, workforce tracking, concrete curing monitoring, and project progress analytics into a single platform.

## Tech Stack

- **React 18** + **Vite 6**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **React Router DOM v7**
- **Recharts** (interactive analytics & comparison charts)
- **Lucide React** (engineering & UI iconography)
- **Open-Meteo Public API** (optional live weather refresh with automatic demo fallback)

## Run Locally

Requirements: Node.js 18+ and npm.

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### Demo Sign-In

- Pre-filled demonstration credentials are provided on the workspace sign-in screen (`anshika.gupta@buildwise.in` / `buildwise123`), or click **Enter BuildWise Dashboard** directly.
- All project, survey, benchmark, material, workforce, and activity records persist automatically in browser `localStorage` (`buildwise_platform_state_v1`).
- Use **Settings → Reset Demo Data** at any time to restore the initial dataset.

## Implemented Modules

1. **Dashboard (`/`)**
   - Portfolio KPI strip (Total/Active/Completed Projects, Overall Progress, Workforce, Material Availability, Budget Utilization)
   - Active project selector, Planned vs. Actual weekly progress chart, and structural milestones
   - Material stock levels & low-stock warnings, workforce attendance & trade breakdown, weather & site conditions (explicitly marked `DEMO DATA` until live weather is fetched)
   - Searchable, filterable, sortable Active Projects table with details modal
   - Quick Actions (`New Project`, `Add Measurement`, `Update Stock`, `Mark Attendance`, `Log Curing`), Today's Site Activities, and Attention Required alerts

2. **Survey & Measurement (`/survey`)**
   - **Survey Overview KPIs**: Total Sites, Total Surveys, Total Area Measured, Average Accuracy, and Verified Benchmarks
   - **Survey Records CRUD**: Add, edit, view, delete, search, filter, and sort survey records with automatic Area (`L × W`) and Volume (`L × W × H`) calculations
   - **Elevation Difference Calculator**: Interactive Point A RL vs. Point B RL rise/fall calculator with persistent saved calculations
   - **Benchmark Management**: Full Add/Edit/Delete CRUD for site benchmarks (`BM ID`, `Location`, `RL`, `Verification Status`)
   - **Survey Comparison**: Side-by-side comparison of previous vs. latest surveys with elevation difference, area variation, volume variation, percentage change, and Recharts comparison chart
   - **Rule-Based Anomaly Detection**: Transparent rule-based detection for missing values, invalid dimensions, duplicate IDs, and configurable RL elevation tolerance warnings
   - **Reports & Export**: Project-wise measurement summary, CSV export, and print-friendly layout

3. **Material Management (`/materials`)**
   - **Inventory, Stock Inward / Outward & Returns**: Track stock levels, min thresholds, inventory valuation, and stock transactions
   - **Stock Alerts, Purchase Orders & Suppliers**: Manage supplier profiles, create POs, and receive PO deliveries into inventory
   - **Usage, Wastage & Material Planner**: Track consumption/wastage logs and check upcoming activity material availability

4. **Worker Management (`/workers`)**
   - **Workers Overview & Directory**: KPI summary (`Total Workers`, `Present Today`, `On Leave`, `Available`), searchable/filterable/sortable/paginated Workers List (`W-001`+), Add/View/Edit/Delete worker records with validation, Quick Actions, Active Tasks, and live computed alerts
   - **Machinery Management (`?tab=machinery`)**: Add/View/Edit/Delete equipment (`Crane`, `JCB / Excavator`, `Bulldozer`, `Tractor`, `Concrete Mixer`, `Concrete Pump`, `Other`), operator & project assignment, status tracking, and preventive maintenance due alerts
   - **Attendance Management (`?tab=attendance`)**: Daily attendance marking & editing (`Present`, `Absent`, `On Leave`, `Half Day`), duplicate `(workerId, date)` entry prevention, attendance history log, and Attendance Trend Overview chart (`Last 7 Days`, `Last 30 Days`, `This Month`)
   - **Work Allocation (`?tab=allocation`)**: Assign tasks to individual workers or multi-worker crews with project, location/block/floor, start/due dates, priority, status tracking, and unavailable-worker assignment warnings/blocking
   - **Performance (`?tab=performance`)**: Transparent, record-based metrics (`Attendance %`, `Work Participation %`, `Tasks Assigned`, `Completed`, `Pending`, `Completion Rate`) with project & date range filtering and comparison chart
   - **Project Filtering, Global Search & Exports**: Synchronized with active BUILDWISE project selection (`All Projects` view supported), global header search (`Ctrl + K`), Dashboard workforce KPI sync, and CSV exports across all sections

5. **Curing Assistant (`/curing`)**
   - **Overview Dashboard**: Portfolio/project-scoped KPIs (`Active Pours`, `Curing Compliance`, `Today's Tasks`, `Average Temperature`), Overall Completion vs. Due-to-Date Compliance gauge, Daily Planned vs. Actual progress chart (strictly anchored to actual completion dates), Live Open-Meteo weather with explicit `SAMPLE` fallback banner, Today's Curing Log, Active Pours, and Alerts
   - **Pours & Schedules (`?tab=schedules`)**: Concrete Pour CRUD, Engineering-Rule-Based Schedule Generator (explicitly marked as advisory guidance requiring engineer approval), schedule rescheduling & synchronization preserving completed history, and daily shift task checklist
   - **Daily Activity Log (`?tab=logs`)**: Shift inspection logging (`Morning`, `Midday`, `Evening`), status updates, optional photo uploads, duplicate check prevention, and Material Management inventory deduction
   - **Reports & Alerts (`?tab=reports`)**: Project-scoped alerts with Resolve/Reopen workflow, project-wise compliance summary, CSV exports, and print-friendly reports

6. **Progress Tracker (`/progress`)**
   - **Real-Time KPI Strip**: Weighted Overall Progress ring with explicit calculation method (`Weighted Activity Progress` / `Normalized Weighted Activities` / `Manual Project Progress`), pace-based Estimated Completion, Project Duration (`Started`, `Elapsed`, `Planned`), and Budget Utilization
   - **Planned vs Actual Progress Chart**: Interactive Recharts area/line chart filtered by `1M`, `3M`, `6M`, `1Y` with Ahead/Behind Schedule indicator and clear distinction between baseline trend data and recorded daily progress snapshots
   - **Milestones & Visual Timeline**: Full Add/Edit/Delete CRUD with `View All` modal, completion %, expected & actual dates, and live horizontal Project Progress Timeline
   - **Activities Progress & Weightage Validation**: Filterable activity table (`All`, `Completed`, `In Progress`, `Pending`, `Delayed`), weightage validation (`<= 100%`), inline completion slider, Add/Edit/View/Delete with confirmation
   - **Daily Progress Entry & Site Progress Photos**: Log daily site updates with optional quantity output, remarks, engineer, and validated photo uploads (450 KB browser storage cap, side-by-side date comparison, gallery, and deletion confirmation)
   - **Productivity Analysis, Budget vs Work & Delay Detection**: Honest quantity-based output metrics (empty state when no quantities are logged), physical progress vs budget spend comparison, accurate overdue day calculations (never flagging future tasks), cross-module Alerts & Notifications (`Survey`, `Materials`, `Workers`, `Curing`), and Excel CSV / Print-to-PDF Progress Reports

7. **Remaining Platform Routes** (`/reports`, `/settings`)
   - Pre-wired into the shared BUILDWISE sidebar, header, and `BuildWiseContext`. Note: this is a client-side browser prototype (`localStorage` persistence); no server-side authentication is implied.

## Automated Tests

```bash
npm test
```

## Build for Production

```bash
npm run build
npm run preview
```

The production bundle is emitted to `dist/`.
