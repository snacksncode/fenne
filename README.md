# Fenne mobile app

Fenne is a household meal planner built with Expo, React Native and TypeScript. Its main screens are Menu, Groceries, Pantry and Recipes. Domain terminology is documented in the workspace's `../CONTEXT.md`; repository conventions are in [AGENTS.md](AGENTS.md).

## Development

Use Bun; `bun.lock` is the dependency lockfile.

```sh
bun install --frozen-lockfile
bun run start
```

The app uses native modules and a development build. If the development app and Metro are already running, use those processes. Native builds are separate, explicit operations through `bun run ios` or `bun run android`; source-only changes normally use the existing development session.

[lib/api.ts](lib/api.ts) selects `http://127.0.0.1:4000` in development and the hosted API in release builds, then adds `/api` to request paths. Old V1 screens still use [api/client.ts](api/client.ts), which takes the same address and adds `/v2`, so they need the V1 server. ActionCable derives its address from the same host. Run the local Rails API on port 4000, or set `EXPO_PUBLIC_API_URL` to use another server:

```sh
EXPO_PUBLIC_API_URL=http://127.0.0.1:4001 bun run start
```

- Give the scheme, host and port only, without `/api`.
- For a permanent local setting, put the variable in `.env.local`, which Git ignores. Restart Metro after changing it.
- The Android emulator reaches the computer at `http://10.0.2.2:4000`. A physical phone needs the computer's network address, for example `http://192.168.1.20:4000`, and the same Wi-Fi.
- The value is compiled into the JavaScript bundle, so a release build made with the variable set keeps using that address. Leave it unset for the hosted API.

## Checks

```sh
bunx tsc --noEmit
bun run lint
bun run test --watchAll=false --runInBand
```

Tests use the existing Jest/Expo configuration. For a focused run, append the test file path to the last command. Runtime mobile verification uses Argent against the already-running app; see [AGENTS.md](AGENTS.md).

## Where behavior lives

- `app/`: Expo routes; authenticated tabs are under `app/(app)/(tabs)/`.
- `data/<domain>.ts`: types, queries and changes of the V2 API; `data/keys.ts`: query keys and what to refresh after a change.
- `lib/changes.ts`: the queue of changes that work without a connection.
- `i18n/{pl,en}/<domain>.ts`: texts; `i18n/error-messages.ts`: texts for the server's error codes.
- `api/`: V1 requests. A module disappears with the last screen that uses it.
- `components/form/`: shared TanStack Form controls and structured validation feedback.
- `components/ui/`: the elements every screen is built from, shown on the development screen `/components`; `calendar/`, `product-search/` and `recipe-picker/` get their data from the screen.
- `components/<domain>/sheets.tsx`, `sheets.tsx`, `lib/sheet-context.tsx`: sheet registration and presentation.
- `v1/`, `components/bottomSheets/`: V1 screens and sheets, out of the navigation until their replacements are ready.
- `lib/session.ts`, `contexts/session.tsx`, `lib/family-data.ts`: session changes and scoped data refresh.
- `hooks/`, `utils/`: workflow state and domain calculations/search.
- `date-tools.ts`, `constants/colors.ts`: shared date behavior and color tokens.

Use the existing form, session and sheet owners when extending workflows. They handle field errors, cancellation and stale work across account changes.
