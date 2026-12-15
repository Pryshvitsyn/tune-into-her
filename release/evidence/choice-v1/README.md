# Tune Into Her · 1.0.0 (8) internal candidate

15 December 2026 · based on [PR #12](https://github.com/Pryshvitsyn/tune-into-her/pull/12) at `69862a5bdd01c3415b7c095699552f7ab59a5d30`. Build 8 is the configured target. No signed archive, install, TestFlight upload, store submission or merge occurred. No production settings or keys changed.

## Goal and state

Integrate the founder's English material in an isolated version that offers choices. The [bank](../../../content/choice-v1/en.json) preserves all 400 records exactly, including the final newline. Its SHA-256 is `b587811f0eb12ca88999c27bb6fd96f154a57cf750d53cfd798a073ab690dd65`. The original full candidate digest supplied with the handoff is `5cf8c34ffeca293c72698e4397d36455b26280df5a69f650682cd7fa4f81369e`. The second digest describes the larger external document.

- The 110 contexts, 108 support lines, 106 general actions, 64 phase actions and 12 reminders give 400 records per language. There are 4,400 offline records including English.
- [Pairings](../../../content/choice-v1/pairs.json) assign one support and one context number to each numbered action. [The generated catalog](../../../content/choice-v1/catalog.json) has 170 packages. Each has a gratitude line linked to its ID. No random product of the groups is generated.
- [Build 2 and Build 7](../../../content/choice-v1/archive) differ at 20 of the 318 old editorial positions. [The explicit slot map](../../../content/choice-v1/legacy-slots.json) maps those zero-based positions to the candidate's one-based numbers. New entries have no invented predecessor. Saved daily IDs retain their original renderer.
- `reminders_005` and `006` cover general and specific thanks respectively. Opening KEEP IN MIND or SUPPORT shows one of two different rotating details. Their ten themes are listening (001), reported wellbeing (002), curiosity (003), privacy with friends (004), sincere interest (007), completed chores (008), pace (009), coordination (010), rest (011) and declining freely (012). No extra prompts are added to the default Today view.
- An optional agreed supply check can appear 3–5 days before the next estimate. DO details accept an optional answer. Only the most recent answer is retained in local selection history. Silence, sufficient stock and declined help suppress new offers for 21, 35 and 90 days respectively. An open need expires after 10 days. A follow-up needs a gap of at least two days and an explicit open answer on the last offer. A bleeding follow-up also requires a newly recorded start. No private inventory or extra notification is created.

## Proof

| Check | Result |
| --- | --- |
| English fence and generated assets | Exact byte comparison passed. `npm run content:generate`, `content:check` and `content:validate` passed for the old and new schemas. |
| TypeScript and lint | `npm run typecheck` passed. `npm run lint` returned 0 errors with 12 import-order warnings in unchanged files. |
| Regression tests | `npm run test` passed 568 tests in 59 files and 9 Python verifier fixtures. A separate run with internal flags passed 47 tests from five of those files. |
| Access and notifications | `node --experimental-transform-types scripts/check-build2-regressions.mjs` passed using in-memory SQLite. Denied, unavailable, disabled and undetermined notification states were exercised. Real purchase, delivery and permissions remain device checks. |
| [Selection simulation](../../../content/choice-v1/coverage.json) | Nine histories of 540 consecutive dates each cover all 400 source IDs across Today and its details. This counts UI-bound text, without claiming each detail was opened on a phone. In the tested 90-day windows standard packages did not recur. The minimum distinct texts per individual block ranged from 81 to 90 across histories, including contextual follow-ups. The unconfirmed case gave 90 per block. Other histories may differ. |
| [Hermes export and graphics](checks.json) | Expo export completed offline for iOS and Android with internal content, sandbox billing and build 8. Byte counts and digests identify unsigned JavaScript bundles. No native binary was produced. |
| iOS script | `bash -n scripts/upload-testflight-ios.sh` passed. Tests cover the two native version settings, namespace, internal-only release guard and default stop before export. |
| Store readiness | `npm run release:check` exited 1 with 17 findings in this unconfigured environment. Internal flags separately block production. |

The coverage test compares its computed results to the checked-in report. To refresh after a reviewed change, run `TIH_REPORT=write npx vitest run tests/choice.test.ts`. The internal-mode switches are `EXPO_PUBLIC_CONTENT_MODE=choice-v1` and `EXPO_PUBLIC_DISTRIBUTION=internal`. Both must be present. Billing does not choose the content.

### What was measured

An offline Chromium text probe used the bundled Linux Libertine O and substitute Noto Sans Devanagari and Noto Sans SC for the two system-font scripts. It measured wrapping of actual strings at normal scale and estimated vertical space from the source styles. The four viewports were 375×667, 393×852, 360×800 and 412×915. All 11 languages were included. Setup steps 1, 2, 3 and 5 used fixed estimates for native controls. Step 4 and Today each included all 170 packages, or 7,480 estimates per screen. The probe found a narrow Ukrainian footer label. After shortening the label and adjusting spacing, there were no remaining width or height failures in that model. The model uses shared dimensions for light and dark themes. Native shaping, safe areas, gesture targets and platform controls can differ.

The repository's intro capture harness ran in headless Chromium with a local executable and working-directory adapter. A deterministic clock produced 104 frames across four viewports. There were zero WebGL errors or exceptions and four readback performance warnings. All eight original V4 and eight associated-alpha samples matched the historical reference at `71504ac77a33f888fe65a49c60069a27153f1bea`. These two sample screenshots show the renderer alone. The native Today overlays and interactive pulse need a device.

[375×667 at 9.00 s](iphone-se-09000.png) · [360×800 at 9.36 s](android-compact-09360.png)

## Gaps and blockers

- **Languages** — en matches the supplied original. fr, it, es, de, ru, uk, hi, zh-Hans, ms and mbf are drafts. Some translations were prepared with offline machine translation and targeted edits. Complete linguistic and in-context review is outstanding. Review awkward wording, pronouns, consent and conditionals across the bank. Prioritize Hindi, Simplified Chinese, Malay and a community review of Baba Malay. Automated completeness and uniqueness checks cannot verify equivalence.
- **Education** — the [claim register](sources.md) records the English source check. Medical and localized clinical review remain open.
- **Devices** — Linux has no signing Mac, Xcode, iOS simulator, Android emulator or attached phone. Test all five onboarding screens, Today and history on compact and tall iOS and Android in both themes, all languages and enlarged text. Verify blank date, Cancel, future-date prevention, 08:00 turnover, permission denial, theme switching, privacy, a second tap to restore, background return, Reduce Motion, screen readers, the two rendering paths, cold launch and the paywall. Obtain actual device captures.
- **Store gate** — the 17 findings are support email, privacy URL, terms URL, publisher name, native language and Baba Malay reviews, legal approval, iOS and Android device QA, purchase tests for each platform, privacy declarations, store screenshots, billing environment, two public RevenueCat keys and trial-service URL. This describes the current environment. The configured Mac may already supply some values.

## Next · local archive only

On the signed-in Mac, use an isolated checkout of the PR head with its existing sandbox settings, installed dependencies and CocoaPods. A clean checkout needs `npm ci` and `(cd ios && pod install --deployment)` first. Keep local environment files out of git. Preserve any other working copy. From the candidate root, run the following command.

```sh
bash scripts/upload-testflight-ios.sh --archive-only
```

This checks content and the configured sandbox trial service using a disposable identity, invokes the existing signing workflow and checks the bundle ID, version, build number and JavaScript file. It prints the local archive path and exits. An upload is a separate authorization step.
