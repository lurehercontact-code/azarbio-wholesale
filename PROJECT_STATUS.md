# AzarBio independent — PROJECT_STATUS
Updated 2026-12-03, Morocco.

## Production
- Active independent Cloudflare Worker: azarbio-pages. Version a8963abb-263b-484d-a071-b2902f0033b1. Previous verified independent version 79d6ac31-c074-4cfd-9534-80f9f0a2d3f2; pre-cutover proxy version 0b8f515c-d305-47a5-8f0a-3c8a7ffab6bd.
- azarbio.store and www.azarbio.store root and /gros, with and without UTM, return HTTP 200 and X-AzarBio-Page: wholesale-independent. Six SVG assets work. /details legacy retail page remains HTTP 200; existing other origin paths passed through. No DNS changes; only AzarBio routes changed.
- Native CRM service binding: vitamor-azarbio-crm, storefront-azarbio source active. AzarBio catalog revision 1, three existing offers: 2.5KG/449 MAD, 5KG/749 MAD, 10KG/1399 MAD. Quote API returned HTTP 200 and exact total with shipping zero for all three. Edit offers in Gestion des boutiques > AzarBio, publish to apply.
- No shipping content, no Make or Sheets in new wholesale checkout. Delivery agreed at confirmation. No stock or customer orders edited.
- Vitamor public catalog and published config compared to pre-release snapshot, exact equality excluding live availability. Published revision 12, draft revision 18 at last D1 read. Shared Worker active version 20b88ffd-80c3-47a2-8867-73ad5dd63784, unchanged after release. No Vitamor deployment, data mutation, domain change, or settings change performed.

## Verification
- 4/4 independent Worker tests passed. Dry-run and both production deployments succeeded.
- Live HTTP checks: both hosts, root /gros and UTM variants, assets, retail, CRM catalog. Invalid origin rejected 403, invalid Vitamor offer rejected 400. Native quote API 3/3 passed.
- Chromium live page with intercepted checkout: mobile width 390 and desktop 1366, select 5KG, correct sum, success display, event ID and attribution retained, zero JS page errors. Third-party calls blocked; no test order or tracking conversion sent to production. A genuine end-to-end receipt from a real CRM order is not yet verified; check the first genuine order. Do not claim otherwise.
- Initial repeated guarded catalog publish returned a CHECK constraint error; read-back showed revision 1 already published, no guard rows left; actual public catalog and quotes verified, no forced re-run. Initial root was HTTP 404; resolved by AzarBio-only wildcard routes with pass-through.
- Backups remain local: original AzarBio draft, baseline Vitamor public config, old Worker routes. Never commit these or SQL release files.
- Earlier GitHub PR #7 (legacy Vercel candidate) and CRM PR #27 (catalog prep) are drafts, superseded for wholesale; do not merge or deploy them blindly.

## Checkout incident and repair (2026-12-03)
Owner observed failure on 2.5 kg order. Production diagnostic confirmed native checkout rejects 2.5KG as Article invalide while quote accepts it. Changed existing AzarBio offer external_code to 2500G (same ID, price, quantity), catalog revision 2, native backend unchanged. AzarBio Worker deployed version 9b4d58ee-7ca1-474a-9ca2-bedc771eded3. 5/5 tests passed including real native CRM + SQLite integration creating all 3 offers and 3 idempotent retries; production-safe invalid-phone requests for all 3 codes reached correct validation, real quotes matched exact totals and shipping zero. Both hosts HTTP 200 with corrected code; Vitamor catalog unchanged. First guarded attempt rejected, no mutation; subsequent scoped JSON update succeeded. No successful live test order was submitted by us. Verify first real receipt separately. Local integration test requires adjacent CRM workspace; local production catalog backup/config and SQL excluded from Git.
