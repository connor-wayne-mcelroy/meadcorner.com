# Mead Corner native development

Use Node 22 and pnpm 10.33.0. Start the [local sandbox](../../README.md) and run `pnpm install --frozen-lockfile` from the repository root. Use a development client compatible with the current native modules. Keep hosted credentials out of local environment files.

## Connect to the sandbox

The iOS simulator can use the Mac's loopback address. On Android with USB debugging, forward only the three sandbox ports to the selected development device or emulator.

```sh
adb reverse tcp:5180 tcp:5180
adb reverse tcp:9099 tcp:9099
adb reverse tcp:9199 tcp:9199
```

Run `pnpm dev:native` from the repository root. Sign in using a seeded account with a synthetic @example.test address. Use `adb reverse --remove tcp:5180` and repeat for 9099 and 9199 when done. Physical iPhones cannot reach the computer over loopback. Never publish the emulator ports over a LAN or tunnel.

## Release boundary

Local builds use emulators by default. Only the official production environment supplies the hosted configuration, private artwork and Android Firebase file. See [release controls](../../infra/README.md#official-builds) before configuring any deployment. Run the offline mobile checks with `node .github/scripts/check-native-preview.mjs` from the repository root.

## Directory overview

The codebase is grouped by feature to make related functionality easier to find.
Routing files live in the `app/` directory while screen implementations live in `screens/`.
Hooks and components live in feature folders so everything for a given screen is
together. The main directories include:

```text
api/         - REST helpers and typed API calls
app/         - routing entry points for Expo Router
assets/      - images and other static assets
screens/     - feature screens with nested components and hooks
components/  - shared modals and utilities
contexts/    - React contexts used throughout the app
hooks/       - custom hooks grouped by feature
providers/   - provider components and the app theme
styles/      - shared style modules
types/       - TypeScript type definitions
utils/       - small utility functions
```

Feature folders in `components` contain subdirectories like `entries`, `forms`,
`modals`, `sections`, and `widgets`. Each file is imported directly without
barrel `index` files so paths are explicit and easy to trace.

Imports use the `@` alias defined in `tsconfig.json`, so update your paths
accordingly. For example:

```ts
import { CreateBatchModal } from '@/screens/BatchesScreen/CreateBatchModal';
import { EditBatchModal } from '@/components/EditBatchModal';
import useBatchPhotos from '@/hooks/batch/useBatchPhotos';
```

## Checks

From this directory, use `pnpm exec jest --runInBand`, `pnpm exec tsc --noEmit` and `pnpm exec eslint .`.
