# Workspace access

Providers authenticate with Supabase Auth; their customers use provider-scoped usernames and passwords created in the dashboard. No customer email or Auth user is required. Credentials are salted scrypt hashes stored separately in a server-only table. Ten unsuccessful login attempts in ten minutes trigger a temporary block; a successful verified login clears the counter. Client sign-in opens Matches Analysis. The workspace checks the client session on entry, every 15 seconds, and on focus. Analysis endpoints independently validate the active session on each request.

The Matches scan, entry analysis, market scoring and D-Circles scoring run on the server. Browser screens refresh protected calculations every five seconds. Sample market data remains in use. Scores are heuristic and do not predict winning trades.

Direct access to subscription, session, payment and commission records is restricted to the server service role. Provider authentication can read only basic provider identity columns through RLS. The provider dashboard additionally requires its private admin key. Master Admin uses the Dwellio account allowlist.

## Vercel configuration

Set `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY`, and a server-only `SUPABASE_SECRET_KEY` or `SUPABASE_SERVICE_ROLE_KEY`. Set `ANALYSIS_TOOL_PROVIDER_ADMIN_SECRET` to a private password of at least 3 characters (a long random password is strongly recommended). Configure `PROVIDER_NAME`, `PROVIDER_CONTACT_NUMBER`, `MPESA_NUMBER`, `AIRTEL_NUMBER` and `BINANCE_USDT_TRC20_ADDRESS` for the provider's payment page.

The current deployment is configured per provider. Payment verification and commission receipts are manual records. No payment is automatically transferred.

The repository currently has public visibility. Server execution prevents ordinary API access without a valid session, but public source exposes the calculation code. Use a private repository if source confidentiality is required.

## Verification

TypeScript and the production build pass. Automated tests cover authorization, calculations and the master-to-client flow using a Supabase HTTP double. Dwellio subscription, session reset, suspension and commission operations were also checked in a rolled-back SQL transaction. Real sign-in and payment transfers require configured accounts and payment details.
