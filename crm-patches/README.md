# AzarBio-only admission adapter

This directory archives the new admission adapter from the owner-authorized shared CRM release on 2026-12-04. It contains no credentials and is not imported by the standalone frontend.

`azarbio-turnstile-admission.js` expresses the added routine as a dependency-injected factory. `legacy` must be the original CRM admission function; `recordAttempt` is the existing attempt-recording helper. Non-AzarBio sources call `legacy` unchanged. AzarBio uses dedicated `AZARBIO_TURNSTILE_SITE_KEY` / `AZARBIO_TURNSTILE_SECRET_KEY`, action `order`, and exactly the two AzarBio hostnames. Missing dedicated keys fail closed.

The production release was a guarded patch of the recovered active artifact, not a rebuild from the stale local CRM checkout. Original Vitamor admission code remained byte-identical; two intake callsites were routed through the brand adapter. Vitamor pageview module, all original bindings/secrets, static assets, routes and schedules were retained. Both original and patched production bundles passed the real isolated CRM order/retry/stock lifecycle comparisons.

Active CRM version: `5dc7dfe9-54ed-445e-a4c1-c2a51f18ff9d`.
Paired frontend version: `4e62bb4d-2ae3-4790-b0fb-04c403bf5608`.
Runtime worker SHA256: `6cb2b606ec107a8d0b73b55ebfbc10e0bab93b68b4c68a62d28fe41be118e439`.
Retained original Vitamor admission SHA256: `3b1436dff543d5630f49c645e1ae346bc5c66bd4e8457842f83840dcdedf1ec9`.

Do not blindly deploy the old shared checkout or treat this archive as a full CRM build. Future integration must start from the current deployed source and preserve the native receipt, price, revision, cookie, identity and stock safeguards. Regression-test normal Vitamor orders, duplicates, confirmation/reservation, handover and original challenge behavior before changing traffic.

If a rollback is required, restore the coordinated previous versions: CRM `20b88ffd-80c3-47a2-8867-73ad5dd63784`, frontend `6d483482-a92f-460f-9330-5c83f824c715`. Verify live versions, assets, routes and both brands again; do not edit customer orders or rotate Vitamor's keys. No rollback was performed for this release.

Detailed private/local artifacts remain outside this public repository in `../challenge-evidence/crm-release/`. Do not commit recovered full CRM source, OAuth data, encrypted credentials or production backups.
