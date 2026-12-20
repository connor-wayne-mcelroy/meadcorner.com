# Shared brewing rules

Both the Expo and Vite apps consume this workspace as TypeScript source. Import only the module you need, for example `@meadcorner/brewing/gravity`. Keep calculations independent of React, the DOM, native modules, auth and network clients. Pass API functions into operations that coordinate requests. The server owns recorded fermentation statistics and transaction semantics.

Inputs use US gallons for stored volume, pounds for honey calculations and percentage points for ABV (14 means 14%). Keep precision until display. A draft volume may contain an unfinished decimal. Never convert a formatted display value back to storage on a unit switch.

Run `pnpm --filter @meadcorner/native exec jest --runInBand` and `pnpm --filter @meadcorner/web exec vitest run` from the workspace root. Calculator, volume, checklist and journal tests exercise these modules through both clients. When changing shared source alone, account for native release workflows scoped to apps/native and verify both app bundles.
