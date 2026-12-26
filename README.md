# Grocery Run

A local-first grocery tracker for resupply trips. It remembers what you buy, where items sit in each store, how much you usually need, and whether prices went up or down—all in your browser, with no app account.

This repository is the scaffold: a mobile-friendly shell with **Run**, **Pantry**, **Reports**, and **Settings** tabs. Data storage, receipt OCR, aisle maps, and backup come in later steps.

## Requirements

- Node.js 20+
- npm

## Run locally

```bash
npm install
npm run dev
```

Open [http://127.0.0.1:3847](http://127.0.0.1:3847). The dev server binds to `127.0.0.1` on port **3847**.

## Scripts

| Command        | Description              |
| -------------- | ------------------------ |
| `npm run dev`  | Start the dev server     |
| `npm run build`| Production build         |
| `npm start`    | Serve the production build |
| `npm run lint` | Run ESLint               |

## Stack

- [Next.js](https://nextjs.org/) (App Router)
- TypeScript
- [Tailwind CSS](https://tailwindcss.com/)
- [shadcn/ui](https://ui.shadcn.com/)