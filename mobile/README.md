# Grocery Run (Expo)

## Quick start

```bash
npm install
npx expo start
```

## Native run (simulator)

```bash
npm run ios      # expo run:ios — requires macOS + Xcode
npm run android  # expo run:android — Android Studio / emulator
```

## Stack

- Expo SDK 58, Expo Router (tabs)
- `expo-sqlite` local database (same schema as web IndexedDB)
- Poppins (`@expo-google-fonts/poppins`)
- Backup via `expo-sharing` + `expo-document-picker`

## Project layout

- `app/` — routes (`(tabs)/run`, `pantry`, `reports`, `settings`, `setup`)
- `lib/` — data layer, reorder logic, reports, backup
- `components/screens/` — tab UIs