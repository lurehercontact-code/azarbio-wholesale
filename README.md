# AzarBio direct CRM candidate
B2B / and B2C /offre-famille retain their current UI and offer codes. Both POST handlers submit directly to ThannaTech /api/intake. No Make or Google Sheets receiver is used. A CRM order ID is required before success. Same browser-session retries retain event ID. Local phone guard is best-effort only; durable cross-instance phone deduplication must be enabled in CRM. The B2B seven-day cookie-based shipping policy is unchanged and is not cryptographically authenticated.

## Required server environment variables
- CRM_BASE_URL: verified HTTPS CRM origin, no path
- AZARBIO_B2B_CRM_SOURCE / AZARBIO_B2B_CRM_TOKEN: active B2B source
- AZARBIO_B2C_CRM_SOURCE / AZARBIO_B2C_CRM_TOKEN: separate approved source for legacy family page

Never commit secrets. CRM computes prices from brand-specific offer codes. Before release verify B2B 2.5KG/449, 5KG/749, 10KG/1399; B2C 500G/199, 1KG/299, 2KG_PLUS_500G/499. Do not change Vitamor's current catalog to accommodate the old B2C page. Configure an approved separate catalog or exclude B2C from production cutover. Verify source protection (submitter identity/Turnstile); do not disable existing protections.

## Release gate
1. Identify actual active deployment for azarbio.store; do not overwrite the CRM storefront.
2. Configure isolated staging sources/catalog; validate receipt, price, shipping, retry, attribution and phone duplicates. Run npm test. CI sends no production requests.
3. Verify production source configuration, Meta routing and catalog, backup and rollback. Get release approval.
4. After successful reconciliation remove obsolete Make configuration from relevant deployment only. Preserve other branches and Ozon tracking API until dependency verification.
