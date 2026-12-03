# AzarBio independent Cloudflare Worker
Live: https://azarbio.store/ and https://azarbio.store/gros.
Read AGENTS.md and PROJECT_STATUS.md first. This project is the wholesale frontend; the existing ThannaTech CRM is its backend through a Cloudflare service binding. No shared CRM deployment is required for changes to this storefront.

`npm test` runs the isolated Worker tests (Node 22+). Deploy only after owner approval and current production baseline check using the AzarBio-specific wrangler.jsonc. Never deploy the shared Vitamor/CRM Worker as part of this release. The live browser test uses intercepted POST; it does not create customer orders. Local release backups and SQL are deliberately not in version control.

The mandatory native CRM gate uses synthetic configuration and SQLite `:memory:` only. Set `AZARBIO_CRM_WORKSPACE` to the native CRM source checkout before `npm test` (an adjacent `cod-crm-cloudflare` checkout is also accepted). No production catalog backup, production database, credentials or SQL release file is required. The gate tests all three receipts, idempotent retries, attribution and the visit-to-order session link. A missing CRM checkout fails explicitly.

Browser tracking is in `src/tracking.js`; checkout calls its API explicitly and does not replace `window.fetch`. Events go only to the AzarBio Pixel/GA4/Clarity IDs. `/gros/events` forwards only visit/view_product/begin_checkout metadata to the native AzarBio CRM endpoint. It rejects client conversion claims and strips extra fields. A Lead uses an accepted server receipt and its echoed event ID; a recovered duplicate receipt may enqueue the missing Lead once. Browser SDK enqueueing is not proof of platform ingestion. Delivered/paid-order CAPI is outside this frontend release.

The owner requested no consent banner or checkbox. This release adds no marketing consent signal and does not certify privacy/legal compliance. Order form replay masking is explicit. Do not claim privacy audit item B02 resolved merely because tracking works.

Keep the browser runtime as literal source when bundling; function.toString() can leak Wrangler helpers into the generated page. The release check must execute the generated inline script from the dry-run bundle. The optional legacy browser mock accepts AZARBIO_PLAYWRIGHT_MODULE for an installed Playwright module; it must block third-party transport and never treat a synthetic receipt as production evidence.
