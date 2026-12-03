# AzarBio independent Cloudflare Worker
Live: https://azarbio.store/ and https://azarbio.store/gros.
Read AGENTS.md and PROJECT_STATUS.md first. This project is the wholesale frontend; the existing ThannaTech CRM is its backend through a Cloudflare service binding. No shared CRM deployment is required for changes to this storefront.

`npm test` runs the isolated Worker tests (Node 22+). Deploy only after owner approval and current production baseline check using the AzarBio-specific wrangler.jsonc. Never deploy the shared Vitamor/CRM Worker as part of this release. The live browser test uses intercepted POST; it does not create customer orders. Local release backups and SQL are deliberately not in version control.
