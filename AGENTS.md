# AGENTS.md — AzarBio independent storefront
Last verified 2026-12-03. Read PROJECT_STATUS.md before any deployment.

## Business rules
AzarBio is independent from Vitamor: separate brand, site, source code, Cloudflare Worker, Git branch and release process. ThannaTech is the shared CRM and inventory backend only. Do not change or deploy Vitamor or the shared CRM Worker for AzarBio frontend work.
- azarbio.store and www.azarbio.store: wholesale homepage; /gros remains compatible. /details is legacy retail, not part of the wholesale migration. Preserve it and existing other origin paths.
- Wholesale codes/prices: 2500G 449 MAD; 5KG 749 MAD; 10KG 1399 MAD. Published AzarBio CRM catalog is authoritative; edit via Gestion des boutiques > AzarBio > Offres & prix then publish. Never use fixed mutable prices, invent stock, or change Vitamor's catalog.
- Do not display or discuss shipping, delivery price, free-shipping promotions, countdowns or shipping rows on wholesale page. Initial order total is product only (zero shipping in CRM is not a promise of free shipping). Agree cost/delivery during confirmation phone call. Do not apply this rule to Vitamor or legacy retail.
- Legacy family offers (500g 199, 1kg 299, 2kg+500g 499 MAD) are separate; do not attach them to wholesale or change their live route without a dedicated verified migration.
- CRM brand azarbio; source storefront-azarbio; physical inventory fruits-mix in grams. Keep stock reservations, ledger, order history and access scopes intact.

## Architecture and safety
- Transport: HTTP on azarbio.store and www.azarbio.store must return 308 to the same HTTPS host/path/query before accessing CRM or assets. HTTPS responses carry Strict-Transport-Security: max-age=86400. Do not add includeSubDomains or preload, or broaden host scope, without a separate review. Run tests/https.test.mjs with the Worker regressions for transport changes.
- Deploy ONLY azarbio-pages from this independent project. CRM service binding targets vitamor-azarbio-crm; native GET /api/storefront/azarbio and POST /api/storefront/azarbio/checkout. Browser submits /gros/order. Require exact origin, wholesale offer whitelist, revision check in CRM, durable order_id receipt and server total before success. Stable event_id and CRM idempotency on retries. Never disable protection or accept client-controlled prices.
- No Make or Google Sheets for wholesale. Do not remove other brands' integrations. Do not access or expose personal data, credentials, logs, backups or production SQL files in source control.
- Preserve wholesale Meta Pixel 1114950737910507, GA4 G-GWDREPDPJC and Clarity ygx63c3vf8. Use explicit AzarBio tracking calls, trackSingle and GA send_to; never replace window.fetch. Meta autoConfig is false so conversion conditions stay explicit. Queue Lead once per validated, server-echoed event ID using the server amount; an idempotent duplicate receipt may recover a Lead that was never queued. A duplicate receipt is not a form error. A browser queue marker does not prove platform receipt. No Purchase on order submission. Verify future delivered-order CAPI separately and brand-scope it.
- Tracking context retains campaign/ad IDs and original referrer/landing URL within the tab for up to 24 hours; a different campaign replaces the previous campaign fields. Session IDs link visit, view_product and begin_checkout to native receipts. /gros/events accepts only these three first-party funnel events, pins the AzarBio endpoint and strips extra fields/PII/brand or conversion claims. CRM failures must not block ordering.
- Owner explicitly requested tracking repairs without a consent banner or checkbox, and confirmed delivered-order CAPI is a separate phase. Do not synthesize consent-granted signals or claim privacy compliance from this request. Keep replay masking on the order form. The internal consent_order request field is not marketing consent.
- Browser tracking lives as literal source in src/tracking.js: do not serialize a bundled function with toString(), because Wrangler can inject Worker-only helpers. Test the actual bundled HTML/runtime as well as source tests. The native CRM gate uses AZARBIO_CRM_WORKSPACE (or an adjacent checkout), synthetic configuration and SQLite :memory: only; it must not read production release backups.
- No real test orders or real conversion events without specific owner approval. Mocked tests and live read/quote checks first.

## Release checklist
1. Identify current production versions, routes, catalog revision and source. Record rollback and backup only AzarBio config. Never deploy stale shared CRM code or change Vitamor. Keep exact brand scope.
2. npm test; mandatory native CRM integration test with real persistence in isolated SQLite for every offer, verify code syntax against checkout validation, retry and receipt; browser test with intercepted POST; check prices, stock, zero initial shipping, receipt handling, idempotency, attribution, assets, responsive layout.
3. Catalog writes only for brand_id=azarbio with revision guard and version history. Do not change other brands, historical orders, users or physical stock. Use existing admin UI for ordinary changes.
4. Deploy only AzarBio Worker after owner authorization; routes must stay confined to azarbio.store zone. Verify root, www, /gros, /details, UTM links, native quotes and Vitamor health/revision/config/version. If necessary roll back AzarBio only, and account for route changes separately.
5. Record real evidence in PROJECT_STATUS.md. Never label a mocked checkout a live order or claim tracking delivery from code alone.
6. GitHub legacy branches/PR #7 and CRM PR #27 are not the production release. Do not merge into legacy main blindly; keep independent source branch and exclude backup files, local paths containing private data, tokens and production SQL.

## Latest deployment
See PROJECT_STATUS.md for verified version, tests, rollback and remaining live-order verification.

## AzarBio information footer
- src/footer.js owns six bilingual B2B information sections. Keep this content exclusively AzarBio; never copy Vitamor retail terms, return windows, delivery promises, payment methods, legal identity or certifications without owner validation.
- Preserve the existing order CTA and fixed WhatsApp/mobile order controls. Information opens in a native modal dialog above fixed controls, with French/Arabic selection, RTL/LTR, keyboard close and restored focus. Keep bottom clearance and test actual mobile/desktop layouts.
- Footer interactions must not submit orders, change attribution, manipulate history or emit conversion events. Browser source stays literal, with no serialized bundled functions. Privacy text must describe actual automatic trackers and masking accurately; an information page is not proof of legal compliance or consent.
- For footer releases, test all six sections in both languages, telephone/WhatsApp destinations, long-content scrolling and close controls, plus the existing checkout/tracking/native-persistence regression gate. Do not place real test orders or send test conversion events to production.

## Mandatory regression gate (2026-12-03)
The old code 2.5KG passed quote but native checkout rejected its dot. Active code is 2500G, same offer ID azarbio-2500g and price/weight. Never reuse dotted offer codes; do not treat quote or mocked browser success as proof of checkout. Require all offers to create real receipts in an isolated CRM database and production-safe validation probes before each deployment. A valid live test order requires owner approval; label test events and avoid shipping.
