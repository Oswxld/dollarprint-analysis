# Provider dashboard

The provider dashboard is available from the client-login screen or the analysis workspace. Sign in as the provider and unlock it with the private admin access key. The unlock expires after 15 minutes.

## Server configuration

Set these variables in the deployment environment.

- `PUBLIC_SUPABASE_URL` and `PUBLIC_SUPABASE_ANON_KEY` — Dwellio project URL and public key.
- `SUPABASE_SERVICE_ROLE_KEY` or `SUPABASE_SECRET_KEY` — server-only Dwellio service credential.
- `ANALYSIS_TOOL_PROVIDER_ADMIN_SECRET` — private, randomly generated key of at least 32 characters. Keep it separate from the provider login shared with clients. Never expose it in client-side variables.

Generate a key locally with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Store the result securely and enter it only on the dashboard unlock screen.

## Operations

The dashboard lists the signed-in provider's subscriptions, sessions and payments. A client can be activated using an existing confirmed Dwellio Auth account, a unique client username and a manually verified payment. Payments can also be recorded as pending and verified later. The provider can extend access, suspend or resume it, and reset a client session.

Payment verification is manual. Confirm the transfer in the payment account before marking it verified. The dashboard does not create a new Dwellio Auth user or send passwords. Existing provider credentials are shared in the current flow, so avoid sharing credentials for a privileged personal Dwellio account. A separate low-privilege provider entry mechanism remains a future security improvement.
