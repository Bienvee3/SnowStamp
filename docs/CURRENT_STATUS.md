# Current Status

Last updated: 2026-12-04

## Phase
Stack accepted (ADR-002). Validation content published on TikTok. Phase 1 (`review/phase-1`) built the domain, application, Supabase adapters, SQL schema, OSM extraction pipeline and the public web page; the Expo mobile app and data curation are next.

Build order position (see `docs/ARCHITECTURE.md` section 12): steps 1-5 and 7 done on `review/phase-1` (workspace, schema, domain, repositories, application services, adapters); steps 6 (auth/API hardening) and 9 (UI: Expo app) are pending.

## Repository
- `main` (pushed, docs only) and `review/phase-1` (local, not pushed, not merged): workspace scaffold, domain, application and SQL commits. Awaiting owner review and push authorization.
- Remote: `origin` -> `https://github.com/Bienvee3/SnowStamp` (renamed from `ski-been`).
- Open issues: #1 world map with lit-up resorts, #2 visited percentages, #3 friends comparison, #4 run logging (deferred).
- Unit tests: domain 77, application 15, pipeline 19, web 7, all passing; coverage 98-100% lines (gate 80%). Integration tests: 14 against real PostGIS 16 + PostgREST containers, passing. Build and type-check pass.
- Verified against a real database: migrations, resort constraints (key/country match, valid geometry), RLS policies, the Supabase adapters. The integration run found and fixed two real bugs (friendship accept blocked by an upsert insert check; auth stub).
- Real OSM data loaded cleanly: Spain 32 candidate resorts and Andorra 3 (valid MultiPolygons in PostGIS). Test fixtures still use illustrative polygons near Formigal/Baqueira.
- Docs baseline is on GitHub. Work proceeds in `review/phase-N` branches from now on.

## Documentation present
`README.md`, `AGENTS.md`, `CLAUDE.md`, `docs/ARCHITECTURE.md`, `docs/adr/001-adopt-layered-ddd-architecture.md` (Accepted), `docs/adr/002-stack-selection.md` (Accepted), `docs/DECISIONS/README.md`, `docs/BRAND.md`, `docs/assets/logo.png`.

## Decisions
Full index in `docs/DECISIONS/README.md`.
| Decision | Value |
|---|---|
| Name | SnowStamp |
| Audience / language | Spanish-speaking; copy and content in Spanish, brand name in English |
| Scope | Issues #1-#3; #4 deferred (Skitude, Slopes already cover it) |
| Platforms | Play Store and App Store |
| Architecture | Layered, domain-centred (ADR-001, Accepted) |
| Stack | **Accepted** (ADR-002, 2026-11-25): TypeScript; Expo mobile app; Next.js public web; Supabase (PostgreSQL + PostGIS). Versions recorded at scaffold. |
| Resort definition | WGS84 MultiPolygon of the skiable domain (marked pistes, operating lifts); no radii or municipal limits; pure tested domain service (DEC-008) |
| Coverage | All countries and all ski resorts of each (DEC-009) |
| Order of work | Build the whole app first; nothing paid yet (DEC-010) |
| Domain | Not bought; deferred until the app is built (DEC-010). Planned `snowstamp.app` (+ `.es`). `snowstamp.com` belongs to an unrelated Greek T-shirt printing company. |
| Waitlist | Google Form + response sheet |

## Brand assets
- TikTok: `@snowstamp0`; Instagram: `@snowstamp0`.
- Brand Gmail account exists (address intentionally not recorded in this public repo).
- Waitlist form is live and linked from the profiles.

## Marketing content
Marketing material is **not versioned**: it lives outside this repository, in a sibling `marketing/` folder (not public). Nothing under it may be committed here. The only exception is the logo (`docs/assets/logo.png`), used by the README.
- Video 01 v6 (31.8 s, 1080x1920, Spanish voice-over, synthetic music), final candidate. Generated reproducibly from `marketing/video-01/` (`voice_external.py <audio>` -> `build.py`; edge-tts path in `voice.py` kept as fallback; deps: `edge-tts`, `faster-whisper`, `imageio-ffmpeg`, `numpy`, `pillow`; map data Natural Earth 50m cached in `marketing/.cache/`). Voice-over is an ElevenLabs file supplied by the owner, aligned to the script with faster-whisper; the reference TikTok voice could not be identified, no third-party voice cloning. Owner-requested changes applied: SFX at 35% gain and whooshes a further -8 dB, hook title raised with the map fully visible, brand caption "SNOWSTAMP:" shown alone before "TU PASAPORTE...", Iberian Peninsula centred. Percentages are demo values labelled "DATOS DE EJEMPLO"; resort coordinates are approximate. Owner approved the cut on 2026-11-14. Earlier cuts v1-v5 kept in `marketing/video-01/out/`.
- Videos 02-05 (2026-11-14, same engine, folders `marketing/video-02..05`): 02 "tu % del mundo" (28.8 s), 03 "reta a un amigo" (28.4 s), 04 "Excel vs mapa" (26.8 s), 05 "pregunta a la audiencia" (21.7 s). Rendered with the owner's ElevenLabs voice (aligned with `voice_external.py`, all words matched); MP4s in `marketing/video-0N/out/snowstamp-video-0N.mp4`; frames reviewed on contact sheets. Demo data tagged "DATOS DE EJEMPLO" ("Ana" is a placeholder friend). Per the owner, the videos are published on TikTok (2026-11-25). Scheduling notes: TikTok via desktop web (15 min to 10 days ahead), Instagram via app or Meta Business Suite (up to 30 days, 25/day).
- Landing page (2026-11-25, passes 2-5): latest version "La cumbre" (single `index.html` + `fonts/` + `img/`, Spanish, worldwide focus), kept in `marketing/` outside this repo. Waitlist is the only CTA; the app is never presented as available (no store badges); UI data labelled as example. Checked with screenshots at 1440, 820 and 390 px; no taste-skill gate run on this version (v4 passed it with 5 waivers). Region names were written from memory and need verification against the all-countries / all-resorts goal. Goal for the public site: let visitors see it and register for the app launch (waitlist). Not yet published.

## Market research summary (2026-11-13)
- Demand is real but niche: Reddit/forum threads asking for resort trackers, long-running "ski areas skied" threads on SkiTalk and Liftlines, hand-made spreadsheets and maps. Reddit pages could not be read (blocked); signals come from titles and search excerpts only.
- Closest competitor found 2026-11-25: **Snow Passport** (iOS, 2025; digital passport of resort visits with dated stamps and badges; in-app purchases in resort packs). The "passport" idea is not unique; the gap remains % per country/continent and friend comparison (unverified).
- Competitors: Slopes, Skitude (Spanish, free, ~1.2M active users in 2023/24 per its own interview), Piste, Skitally, EverySki ("My Resorts"), iSKI, Ski Tracks. Likely gap: % visited per country/continent and resort-level comparison between friends. Not verified in Skitally or the r/Backcountry app.
- Spain: ~4.6M ski days sold in 2024-25 (ATUDEM); Chile projects >1.2M visitors in 2026. Visits, not unique skiers.
- Unit-economics figures discussed so far were estimates without data. Do not rely on them.

## Validation criteria (heuristics, not sourced)
Waitlist signups after the first week of content: <20 weak; 50-100 justifies an MVP; >200 strong. The form also asks willingness to pay and which app the person uses today.

## Known risks
- What counts as a "resort" (OSM includes tiny ski areas) defines every percentage; it must be curated and tested before the UI.
- Some architecture rules are worded for a server-side stack; ADR-002 lists the reinterpretations (no controller layer, RLS authorization, Supabase migrations). Map each rule to code when scaffolding.
- No official polygon dataset exists for every resort; polygons are derived from OSM and curated. Covering all countries makes data curation the main cost.
- Curation rules (owner decision 2026-11-26): every named OSM ski domain counts, with no size threshold; sector polygons with the same name within 15 km merge into one resort (`San Isidro Sector X` -> `es-san-isidro`); a resort crossing a border counts only in the country holding most of it (share measured on a 7x7 grid of points inside it via Overpass `is_in`), and in both when the smaller country holds >= 40% (`CLEARLY_SHARED_MIN_SHARE`, tunable). Polygons come from `landuse=winter_sports` (mapped resort domain, not strictly pistes and lifts); unnamed or closed-down ones are skipped with a reason. Country and continent come from Wikidata (transcontinental ones via `CONTINENT_OVERRIDES`: TR/KZ asia, RU/CY europe: to review).
- Stamps are chosen manually (country, then resort); GPS membership (`ResortMembership`, `resorts_covering`) was removed 2026-11-26. Polygons are kept only to draw resorts on the map. Each resort is one unique entry per country (key `cc-slug`).
- Name conflict: a web search (2026-11-25) found no "SnowStamp" mark or app, but TMview/OEPM were not queried (not searchable that way). Owner believes there is no conflict; the official check is still open.
- Store rules checked 2026-11-25 from official pages: Google Play personal developer accounts created after 2023-11-13 need a closed test with >= 12 testers opted in for 14 continuous days before production access (<https://support.google.com/googleplay/android-developer/answer/14151465>); Apple guideline 5.1.1(v) requires in-app account deletion for apps with account creation (<https://developer.apple.com/support/offering-account-deletion-in-your-app>). Privacy policy is required by both stores. Re-verify at release; the waitlist can seed the 12 testers.

## Next steps
1. Owner reviews `review/phase-1`, authorizes push and merge to `main`.
2. World catalogue regenerated 2026-11-26 (255 countries, none failed): 3,723 resorts, versioned in `supabase/seed/world.seed.sql` (ODbL notice in `supabase/seed/README.md`). Rules added: domains under 0.01 km2 are skipped (owner decision; 152 skipped), Cyrillic and Chinese names get a Latin reading shown beside the original (`Wo Hu Shan Hua Xue Chang (卧虎山滑雪场)`), only 9 resorts keep an `osm-<id>` key (Japanese, Korean). Border crossers: 41 kept in the majority country, shared ones listed twice. Loaded into a local PostGIS (`snowstamp_world` in `snowstamp-pg`): all valid geometries, idempotent. Production Supabase (`lpfkxqmepvafdihzvemz`) loaded 2026-12-03 with `npm run db:load`: 64 countries, 3,723 resorts, 0 invalid geometries, RLS on all four tables. Verification found the project grants no table privileges to client roles (catalogue unreadable with the publishable key); fixed by migration `20261203000001_client_grants.sql` (applied with the owner's approval): anonymous clients read countries and resorts only, signed-in users their own stamps and friendships under RLS. Supabase also caps responses at 1,000 rows; the adapters now page through results, and the real catalogue loads all 3,723 resorts through `SupabaseResortCatalog` (about 3 s). Next: Expo app.
3. Expo mobile app (Android first, EAS builds, email one-time-code login), milestones M1-M6. **M1 done on `review/phase-4` (2026-12-03, not pushed)**: `apps/mobile` (Expo SDK 58, React Native 0.88, expo-router) lists countries grouped by continent with resort counts and a search box, and on tap the resorts of that country, from production Supabase through `CatalogService` -> `ResortDirectory` port -> `SupabaseResortDirectory` (RPC `country_directory`, migration `20261203000002`, applied to production 2026-12-03; country names now in Spanish from Wikidata). Configuration from `apps/mobile/.env.local` (`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_KEY`; template `.env.example`). React pinned to 19.3.0 across web and mobile (one copy). `UuidGenerator` uses `globalThis.crypto` so infrastructure bundles in Metro. Android bundle exports cleanly; the owner checked it on an Android phone in Expo Go (2026-12-03). Owner decision (2026-12-03): the app is merged to `main` only after every milestone M1-M6 is built and verified; until then it stays on `review/phase-4`. **M2 built on `review/phase-4` (2026-12-03, not yet checked on a phone)**: the country screen shows a MapLibre map (`@maplibre/maplibre-react-native` 11.5; no map tiles, only label fonts from OpenFreeMap) above the resort list; resorts are dots when zoomed out and outlines from zoom 9; tapping a row flies to the resort and tapping the map selects its row. Data comes from `CatalogService.countryMap` -> `ResortDirectory.resortMapOf` -> RPC `country_resort_map` (migration `20261203000003`, areas simplified to about 10 m, applied to production 2026-12-03; Austria, the largest, is 188 KB). MapLibre needs native code, so the app now runs in an EAS development build (`expo-dev-client`, `eas.json` profile `development`, APK) instead of Expo Go. Android package and iOS bundle id set to `app.snowstamp` (changeable until the first store upload). EAS cloud builds do not receive the ignored `.env.local`: preview and production builds will need `EXPO_PUBLIC_*` set as EAS environment variables. Owner change (2026-12-03): the home screen is now a world map; tapping a country with resorts opens that country's map and resorts. Owner refinement (2026-12-04): no country is highlighted; the world map is plain blue and white (own style: sea colour, white land, thin borders, Spanish names of countries with resorts, fonts from OpenFreeMap), and the country map uses the same plain blue-and-white style (no streets, towns or tiles; owner decision 2026-12-04 after comparing with the Been app) with resorts in blue; each country name is written once, at a label point the pipeline computes inside the country's largest part (so islands and exclaves do not repeat it; countries Natural Earth splits into several features, such as Australia and its external territories, are merged into one), and the map cannot zoom out past one world width, and the searchable country list moved behind a "Lista" header button (`/paises`). Country outlines are Natural Earth 1:50m admin-0 (public domain), simplified to about 1 km and versioned as `apps/mobile/assets/countries.json` (236 countries, about 1 MB, bundled so the world map draws without a download); regenerate with `npm run outlines -w @snowstamp/pipeline`. Known limit: a country's frame is a plain longitude box, so a country with resorts on both sides of the antimeridian would frame the whole world. `CatalogService.listResorts` is no longer used by the app; remove it if M3 does not need it. Next: M3 login + stamps, M4 percentages, M5 friends, M6 settings, account deletion, store release.
4. Production Supabase project: apply migrations, configure auth (needs the owner's account and keys).
5. Deploy the web (hosting choice and domain are the owner's; nothing paid yet); fill the privacy policy controller and contact.
6. Verify landing region names against the all-countries goal.
7. Official trademark check in TMview (EUIPO) and OEPM, classes 9, 41, 42.
8. Add in-app account deletion and a privacy policy before store submission; plan the 12-tester closed test for Google Play.
