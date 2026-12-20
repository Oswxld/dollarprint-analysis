# Workspace access

Successful client sign-in opens the Matches Analysis workspace. The workspace checks the client session on entry, every 15 seconds, and when the tab returns to focus. The analysis scan endpoint independently checks the active session on every request.

The scan calculation runs on the server. Its digit samples currently come from the app's sample market data. The displayed score is a heuristic and does not predict the probability of a winning trade.

Other workspace components still contain browser-side calculations and sample data. Browser-delivered code can be inspected, and a public repository exposes source. Protecting the entire product requires moving remaining proprietary calculations to authenticated server endpoints and using a private repository. A live market feed remains a separate integration.

Required server configuration is the existing Dwellio URL, public key and server-only service key. No new environment variable is required for the scan endpoint.
