# Features and local modes

[Back to the front page](../README.md)

## Features

| Area | Features |
| --- | --- |
| **Today & Family Handoff** | One-glance summary of last feed, active sleep timer, next due reminder, live Australian city clock & weather pill, 24-hour rhythm plot, one-tap Quick Bottle / Log Nappy / Time Sleep, immediate Undo, and caregiver-specific **"Since you last checked"** handoff checkpoints with exclusive task claims. |
| **Animated Aurora UI** | Living pastel aurora mesh backdrop, frosted glass navigation shell, tactile animated cards, radiant actions, responsive phone navigation dock, 25 illustrated avatars, and full light + dark WCAG AA themes (`320px+`). |
| **Pregnancy Studio** | Interactive **3D depth-relief WebGL stage** & studio illustrations across **weeks 3–42**, parallax orbit/zoom, trimester navigation, side-by-side Compare Weeks, fallback local stills on WebGL context loss, due-date countdown, a contraction timer that shows start-to-start gaps, movement check-ins that follow current Australian advice (no kick counting), birth preferences and a hospital bag list saved in the encrypted family record, a sourced highlight for every week, and published NHS length + WHO weight/head/femur population medians. |
| **Health Visits & Doctor Linking** | Encrypted household/profile **doctor & clinic linking** (`POST /api/doctor`, `POST /api/doctor-remove`), searchable directory of major Australian children’s hospitals, maternity clinics & helplines (`healthdirect`, `HotDoc`, `HealthEngine`, `AHPRA`, Maps), 1-tap appointment/visit prefill, and separate Immunisation + Appointment logs tied to the Australian National Immunisation Program. |
| **Feeding Lab** | Breastfeeding/pumping side timer, bottle & repeat-bottle logging, scoop tracking, nutritional totals from confirmed prepared-formula labels, **105 Coles / Woolworths / Chemist Warehouse formulas** with auto-search & tin previews, and optional on-device barcode/OCR camera scanning (`LIFELOG_DEMO_CAMERA=1`, browser memory only). |
| **Sleep Studio & Sounds** | Persistent nap/night timers across reloads with back-dated start and wake times, a 24-hour sleep rhythm chart, tired-sign ranges by age from the Raising Children Network, pre-sleep feed type (`breastfeed`, `formula`, `expressed`, `solids`), vomit/sickness check & sleep notes, 7-day midnight-split analytics, synthesized soothing audio (white noise, pink rain, ocean swells, womb heartbeat, original lullaby), and Kids Bible bedtime stories. |
| **Australian Baby Catalogue** | Features **Chemist Warehouse**, **Woolworths**, and **Coles** as Main Shops alongside 12 Australian retailers, locally bundled product photos, on-demand live Shopify/Schema SKU price checks (`/api/prices`), sourced AUD reference prices, 1-hour stale-offer protection, auto-detect search across 140+ items, and local suburb maps lookup. |
| **Growth, Reports & Assistant** | Weight/height charting without automated clinical diagnosis, browser-generated **PDF health reports** (`pdf-lib`), per-profile scoped caregiver roles (`owner`, `editor`, `viewer`), passphrase-encrypted `.json` backups (`scrypt` + AES-256-GCM), audit logs, and a local rules-based LifeLog Assistant citing Australian guidance (`healthdirect`, `PANDA`, `Pregnancy, Birth and Baby`). |

## Optional local modes

- **On-device camera scanning demo:** `LIFELOG_DEMO_CAMERA=1 npm start` (keeps all frames in browser memory only).
- **Mutual-TLS Private LAN Transport:** `npm run start:trusted` with `LIFELOG_LAN_IP`, `LIFELOG_TLS_CERT`, `LIFELOG_TLS_KEY`, `LIFELOG_CLIENT_CA`, and `LIFELOG_DEVICE_ALLOWLIST`.
- **Automatic GitHub Sync:** `npm run watch:github` watches the workspace and automatically commits/pushes non-sensitive source & doc changes to `origin/main` (ignoring `.private/`, `*.sqlite`, `*.key`, `node_modules/`, and `dist/`). Run `npm run sync:github` for a one-shot sync, and `.git/hooks/post-commit` pushes manual commits automatically.
- **Separate Mobile & PC Builds + Installable Apps:** LifeLog builds two tailored targets via `npm run build`: the Browser/PC workspace (`npm run build:web` -> `dist/` at `/`) and a dedicated Mobile App UI (`npm run build:mobile` -> `dist-mobile/` at `/mobile/` with 4-tab bottom bar, pastel mobile cards, vertical daily rail, and Capacitor `webDir` sync). Works as a standalone PWA, Electron PC app (`desktop/`), or Capacitor iOS/Android app (`capacitor.config.json`). See [`docs/native-apps.md`](native-apps.md).
