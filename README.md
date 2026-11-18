# SwiftSight

Cross border transaction dashboard for the UMDAC Datathon 2026 (Swift dataset).
Built with Vite + React + TypeScript; styling via CSS Modules and shared design tokens.

## Run

```bash
npm install
npm run dev
```

Requires **Node.js 22.12+** (Vite 8). On older Node, npm skips the native bundler/linter binaries.

## Structure

```
src/
  styles/        tokens.css (colours, spacing, type) + global.css (reset/base)
  config/        navigation.ts – feature tabs grouped into sections (single source for sidebar + routes)
  hooks/         reusable hooks (e.g. sidebar collapsed state)
  components/
    layout/      AppLayout (shell) and Sidebar (brand, nav items, footer)
  pages/         one folder per page; PlaceholderPage until tabs are built
  assets/        logo
```

Each component owns a `*.module.css` file next to it; colours and spacing come only from `styles/tokens.css`.

## Data

Every tab reads one JSON file from `public/data/`. They are produced from the cached parquet by
`python analysis/export_dashboard_data.py` (run from the project root, takes about 15 minutes), except
`ml.json` (machine-learning results shown on Time, Routing, Detection and Mule Network), which comes from `python analysis/ml_insights.py` (about 4 minutes).
Extra fields (typo money by size of slip, duplicate groups, bank hubs, domestic vs cross-border risk, the receiving-bank watchlist,
CEO risk by company size, FATF lists vs income, the largest payments, and the data behind the Stop the Money and
Country & Bank Risk tabs: action.json, risk.json) are added afterwards by
`python analysis/export_visual_extras.py` (about 1 minute); run it after the main export.
The Cost & Risk tab (`cost.json`: payment cost vs the G20 targets, extra conversions, scam loss in basis points, money per alert,
the typo risk model and high-risk middle banks) comes from `python analysis/export_cost_risk.py` (about 2 minutes); run it last.

## PDF report

Open **PDF report** in the sidebar (`/report`): every tab is laid out on its own A3 sheet and shrunk to fit,
so printing gives 15 pages (one per tab; a tab can be split over more sheets via `REPORT_PARTS` in `src/pages/registry.ts`). Click **Save as PDF**, choose "Save as PDF" and tick "Background graphics".
A ready-made copy is in `../SwiftSight_Report.pdf`.
