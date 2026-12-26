# Grocery Run

Local-first grocery tracker for resupply trips: pantry stock, aisle-sorted Run lists, price reports, and file backup. Data stays on the device (SQLite on mobile, IndexedDB in the legacy web app).

## React Native (Expo) — primary app

The **Expo** project lives in [`mobile/`](mobile/).

```bash
cd mobile
npm install
npx expo start
```

### Simulator / device builds

From `mobile/`:

| Command | What it does |
|--------|----------------|
| `npx expo start` | Dev client / Expo Go (scan QR or press `i` / `a`) |
| `npm run ios` | **`expo run:ios`** — build and run on iOS Simulator (macOS + Xcode required) |
| `npm run android` | **`expo run:android`** — build and run on Android emulator or device |
| `npm run prebuild` | Generate `ios/` and `android/` native projects |

First native run may take several minutes while Gradle or Xcode compiles.

### Mobile features

- Skippable first-run setup
- **Run**, **Pantry**, **Reports**, **Settings** tabs
- Store aisle maps, reorder suggestions, aisle-grouped run list
- PHP default currency (settings copy; full currency picker coming)
- Export / restore JSON backup via share sheet and document picker
- Google Drive / OneDrive: labeled **not configured** until public OAuth client IDs are added at build time
- Poppins + grocery green/cream theme

Receipt camera OCR is stubbed on native; use manual pantry entry or restore a backup from the web app.

## Legacy web app (`web/`)

The original **Next.js** app is preserved under [`web/`](web/) for browser hosting and full receipt OCR (Tesseract.js).

```bash
cd web
npm install
npm run dev
```

Open http://127.0.0.1:3847

Backup files are compatible between web and mobile.

## GitHub (`ruelrule05`) and `~/Projects/grocery-run`

This environment cannot create a GitHub repo in your account without **`gh auth login` on your Mac**. After you pull this repo:

```bash
chmod +x scripts/setup-github-and-clone.sh
./scripts/setup-github-and-clone.sh
```

That creates **`github.com/ruelrule05/grocery-run`**, pushes branches, and clones to **`~/Projects/grocery-run`**.

See the Project doc `docs/github-and-local-clone.md` in the Grocery Run library for manual steps.