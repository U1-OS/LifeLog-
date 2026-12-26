<p align="center">
  <img src="public/icon.svg" width="88" alt="">
</p>

<h1 align="center">LifeLog</h1>

<p align="center">
  Private family care, from pregnancy to adulthood.<br>
  Feeds, sleep, nappies, growth and health visits, kept encrypted on your own computer. Made for Australia.
</p>

<p align="center">
  <a href="docs/LifeLog-Presentation.mp4">Watch the 82-second tour</a> ·
  <a href="#try-it">Try it</a> ·
  <a href="docs/features.md">All features</a> ·
  <a href="SECURITY.md">Security</a>
</p>

![Today: the last feed, sleep, nappies and what is next](docs/images/today.webp)

> [!IMPORTANT]
> LifeLog is a prototype with made-up sample data (Hazel and Baby Bennett). It is not medical advice. It needs an independent security, privacy and clinical review before a family relies on it. See the [release checklist](docs/release-validation.md).

## What it does

| | |
| --- | --- |
| ![Care timeline](docs/images/timeline.webp) | **Everyday care.** Log a bottle, nappy or sleep in one tap, and undo it just as fast. Whoever takes over sees what happened since they last looked. |
| ![Pregnancy Studio, week 24](docs/images/pregnancy.webp) | **Pregnancy Studio.** Weeks 3 to 42 in 3D, a due-date countdown, a movement journal and a contraction timer. |
| ![Sleep Studio](docs/images/sleep.webp) | **Sleep Studio.** Nap and night timers that survive a reload, a weekly pattern, soothing sounds and bedtime stories. |

- **Feeding lab.** Nursing timer, bottles, scoops, and nutrition from 105 formulas sold in Australia.
- **Health.** Link your doctor or clinic, keep visits and immunisations, and make a PDF report for the next appointment.
- **Growth.** Weight and height over time, without automatic diagnosis.
- **Baby catalogue.** More than 140 products from Australian shops, with price checks when you ask.
- **Assistant.** Answers from Australian guidance such as healthdirect and Pregnancy, Birth and Baby. It follows local rules and does not use an online AI.
- **Phone and computer.** A separate phone layout, light and dark themes, and builds for desktop and mobile.

<p align="center"><img src="docs/images/phone.webp" width="280" alt="LifeLog on a phone"></p>

## Try it

You need [Node.js](https://nodejs.org) 24 or newer.

```bash
git clone https://github.com/U1-AU/lifelog-care.git
cd lifelog-care
npm ci
npm run build
npm start
```

Then open <http://127.0.0.1:4173> and choose **Explore fictional demo**. This creates a private sample workspace in `.private/family.sqlite`. You can preview the mobile layout at <http://127.0.0.1:4173/mobile/> on the same computer. Do not enter real family records in this prototype.

The loopback address is reachable only on the computer running LifeLog. For a separate phone or tablet, use the [restricted private HTTPS test setup](docs/private-https-test.md) with fictional data. Native packages are experimental and not yet cleared for distribution.

## Privacy

- Records are encrypted with AES-256-GCM in a database on your computer. There are no ads or trackers.
- Each caregiver is an owner, editor or viewer, and changes are kept in an audit log.
- Backups are encrypted with your passphrase.
- The weather widget asks Open-Meteo for the forecast of the Australian city you chose. Price checks, maps and links go online when you use them.

## Develop

The [Quality workflow](https://github.com/U1-AU/lifelog-care/actions/workflows/quality.yml) checks the locked dependency install, both builds, unit/API tests, automated browser workflows and accessibility. Automated checks do not establish clinical safety, security, or accessibility conformance.

```bash
npm run build                  # API tests exercise generated web/mobile assets
npm test                       # unit and encrypted API tests
npx playwright install chromium firefox webkit
npm run test:ui                # browser tests
node tests/accessibility-audit.js   # run against the built loopback demo
```

Built with React 19, Vite, Three.js and the Node.js standard library. More reading: [features and local modes](docs/features.md), [desktop and phone apps](docs/native-apps.md), [product audit](docs/product-audit.md), [contributing](CONTRIBUTING.md).

## License

[MIT](LICENSE)
