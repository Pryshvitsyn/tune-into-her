# Tune Into Her
## What it is
Local-first iOS/Android guidance for a partner of any gender or another close person supporting a woman, informed by estimated cycle timing. Not medical or mood prediction.
## Current status
Development. Native dual-theme interface, THEA branding, calendar, appearance and three-part advice layout implemented. A 90-day three-part reserve is implemented across eleven locales; native-language review and device QA remain. Not store-ready.
## Stack
Expo SDK 57, React Native, TypeScript, Expo Router, Vitest, i18next, SecureStore, AsyncStorage, local notifications, RevenueCat.
## Run
`npm ci`; copy `.env.example` to untracked `.env`; `npm start`. Native development client required for purchases/complete notification QA.
## Test
`npm run content:validate`, `npm run lint`, `npm run typecheck`, `npm test`, `npx expo-doctor`.
Release gate: `npm run release:check`.
## Deploy
Existing profiles: [eas.json](eas.json). See [STORE_SETUP.md](STORE_SETUP.md) and [current native build/provider evidence](release/RELEASE_PREPARATION.md). Internal Android AAB, normal signed iOS Simulator Release and local App Store/Development IPA candidates have their stated binary evidence. Store processing/submission, actual purchases and production URL remain unverified; nothing is uploaded by this preparation.
## Monetization
Explicit **30-day full app access without card, account or subscription**, followed by a voluntary monthly or annual purchase. Eurozone base targets are €3.99/month and €24.99/year; the UI uses actual store prices. Trial expiry never charges the user. Native RevenueCat purchases and official web redemption share `full_access`; RevenueCat Billing with Stripe is the prepared web engine.
The isolated trial sandbox is deployed on the verified Cloudflare Free account and HTTP-tested; production and native store transactions remain unverified. RevenueCat is partially configured. See the [current release-preparation evidence](release/RELEASE_PREPARATION.md) for actual builds, provider state and remaining owner actions. See [MONETIZATION](MONETIZATION.md), [owner setup](STORE_SETUP.md), [billing QA](BILLING_QA.md), and [local backend](backend/README.md). Cycle/relationship content remains on-device; billing services receive only their separate identity/transaction data.
## Isolated internal QA
Development-only scenarios, clock, trial/restore/store recovery and iPhone dev-client instructions: [INTERNAL_QA](docs/INTERNAL_QA.md). Actual checks and limits: [UX test readiness](docs/UX_TEST_READINESS.md).

## Accelerated iPhone preview
Preview builds open a labelled 30-day demonstration before setup/purchase. Tap Start once: the next demo day appears every five minutes, with native reminders while the app is closed. Stop cancels only this demonstration. It is separate from the 30-day free app access. Personal cycle data is not used or changed. See [preview installation and checks](docs/ACCELERATED_PREVIEW.md). A signed native build is still required for installation.
## Structure
app/ routes; src/ implementation; content/ catalog; tests/; release/ evidence.
## Project brain
[GOAL](GOAL.md) · [SNAPSHOT](PRODUCT_SNAPSHOT.md) · [TASKS](TASKS.md) · [DECISIONS](DECISIONS.md) · [ARCHITECTURE](ARCHITECTURE.md) · [PRODUCT](docs/PRODUCT.md) · [UX](docs/UX.md) · [Content reserve](docs/CONTENT.md).
## Agent rules
Read [AGENTS.md](AGENTS.md). Historical validation is not current proof.


## Official icon and isolated Today QA
The official icon is generated from the exact approved silver opening photograph for
native iOS, Play listing and adaptive Android layers. Native catalogs, source provenance,
small/masked/store previews and the standalone memory-only Today test are documented in
[official icon / Today QA](docs/OFFICIAL_ICONS_TODAY_QA.md). Physical new-icon/Today acceptance
is reported separately from Simulator proof; no store upload is implied.

## Current final UX and Founder test build

The latest pass adds horizontal language selection, localized phase education, compact Cycle,
icon-only secondary controls and the silver rings-only icon. The private iPhone test artifact
keeps the existing scenario panel reachable; ordinary production access remains gated.
See [current UX/QA evidence](docs/FINAL_UX_QA.md) and [internal testing](docs/INTERNAL_QA.md).
