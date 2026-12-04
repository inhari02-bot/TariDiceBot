# Security / Безопасность

## Current static version
- Birth details are processed in the browser; local profile storage is opt-in and can be deleted. Do not store credentials, tokens, or payment entitlements in localStorage.
- CSP blocks external scripts, inline JavaScript, API connections, framing content, and form submissions. Same-origin scripts use SHA-384 integrity verification. Inline CSS and Google Fonts are allowed for the existing design.
- Run `python3 security-check.py` before publishing. After legitimate script edits regenerate SRI hashes using SHA-384 of the exact file bytes.
- GitHub Pages cannot set all desired HTTP response headers through HTML. Configure HTTPS enforcement, and for production use a host/proxy supporting HSTS, frame-ancestors 'none', X-Content-Type-Options: nosniff and Permissions-Policy.
- The current provider login buttons are placeholders, not real authentication. Do not treat browser profile data as identity or proof of payment.

## Before enabling accounts and payments
- Use server-side OAuth verification, state/nonce and PKCE where supported; validate provider signatures and issuer/audience/expiry. Keep provider credentials in server-side secrets only.
- Use Secure, HttpOnly, SameSite cookies, session rotation, logout/revocation, CSRF protection and server-side authorization on every account and payment endpoint.
- Enforce quotas and payment entitlements on the server; verify bot payment webhook signatures and replay resistance, idempotency, rate limits and abuse controls.
- Minimize personal data, encrypt transport and storage, scope database access by account, protect backups and test recovery. Avoid personal data in analytics and logs. Implement deletion/export and retention.
- Protect administrator accounts with MFA/passkeys, least privilege, branch review and required passing security checks; audit changes and rotate exposed secrets immediately.
- Configure DDoS mitigation, monitoring and incident response. Test authenticated endpoints for broken access control, XSS, injection, CSRF and business logic bypass before accepting customers.
- Security incidents: use the repository's private vulnerability reporting feature if enabled; never post personal data or credentials in public issues.
