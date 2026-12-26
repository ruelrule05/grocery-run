# Grocery Run

A local-first grocery tracker for resupply trips. It remembers what you buy, where items sit in each store, how much you usually need, and whether prices went up or down—all in your browser, with no app account or server database.

## What it does

- **Optional first-run setup** — Scan a receipt with on-device OCR or skip and add items manually later.
- **Review before save** — Confirm or edit every line extracted from a receipt.
- **Pantry** — Search items, track quantity on hand, reorder levels, and last price.
- **Run** — Choose a store and walk an aisle-sorted shopping list; check off items and record what you paid.
- **Reports** — Fast-moving items, most expensive buys, and recent price increases and decreases (words and icons, not color alone).
- **Settings** — Store aisle maps, currency (defaults to **PHP**), backup and restore, and scan another receipt.
- **Backup** — Export or restore a JSON backup file anytime; connect **Google Drive** or **OneDrive** when OAuth credentials are configured in the environment (otherwise the UI labels providers as not configured and file backup still works).

Data stays in **IndexedDB** in this browser. Clearing site data removes your grocery history unless you have a backup.

## Requirements

- Node.js 20+
- npm

Optional (for cloud backup in dev or production):

- `NEXT_PUBLIC_GOOGLE_DRIVE_CLIENT_ID` — Google Drive OAuth
- `NEXT_PUBLIC_ONEDRIVE_CLIENT_ID` — OneDrive / MSAL

## Run locally

```bash
npm install
npm run dev
```

Open [http://127.0.0.1:3847](http://127.0.0.1:3847). The dev server listens on **127.0.0.1:3847**.

## Scripts

| Command         | Description                |
| --------------- | -------------------------- |
| `npm run dev`   | Start the dev server       |
| `npm run build` | Production build           |
| `npm start`     | Serve the production build |
| `npm run lint`  | Run ESLint                 |

## Stack

- [Next.js](https://nextjs.org/) (App Router)
- TypeScript, [Dexie](https://dexie.org/) (IndexedDB)
- [Tailwind CSS](https://tailwindcss.com/) and [shadcn/ui](https://ui.shadcn.com/)
- [Tesseract.js](https://tesseract.projectnaptha.com/) for on-device receipt OCR

## Design notes

UI follows purpose-first screens, skippable onboarding, grouped lists, a compact tab bar, and accessible price-change labeling. See the project docs for full UX notes.