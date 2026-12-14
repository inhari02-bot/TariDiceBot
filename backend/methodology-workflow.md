# Methodology synchronization (synthetic tests only)

The one-time installer `backend/install-methodology.sh` is installed on the Beget host. It preserves the pre-existing DeepSeek key, cron job, test state and request limits (20 total, 3/day). Only repository data is fetched after setup; no automatic execution of downloaded scripts.

## Publish a new methodology version
- Preserve the editable plaintext prompt in the owner's private project files, never in the public Git repository.
- Read the public certificate from https://tvoyrasklad.ru/deepseek-methodology-public.txt and verify its subject/fingerprint against the existing trusted certificate.
- Serialize UTF-8 JSON with integer `version` (strictly increasing) and string `prompt` (20–24000 UTF-8 bytes).
- Encrypt using `openssl cms -encrypt -binary -aes-256-gcm -outform DER -in methodology.json -out methodology.cms public-cert.pem` and encode the resulting DER with single-line Base64.
- Replace `backend/methodology.cms.b64` only on `deepseek-integration`. Invalid or older versions leave the cached valid version unchanged. The status has no plaintext prompt.
- Poll https://tvoyrasklad.ru/deepseek-methodology-status.json for the matching version and fresh checked_at.

## Run one bounded synthetic test
Update `backend/test-request.json` with the next integer id (1–20), `methodology_version` matching desired version, a fictional question (1–500 chars), and 1–13 fictional card-position strings (max 100 chars each). Never post customer data; the repository and test result are public. The worker sends at most one call per id, within existing limits. Read https://tvoyrasklad.ru/deepseek-test-status.json and verify both id and methodology_version, not just status. Only approved test results should be used for quality decisions.

## Production
This is a test-only facility, not a customer-facing API. Connecting public production traffic requires a separate authenticated server integration, server-authoritative quotas and privacy checks. Do not expose keys or an unrestricted paid inference endpoint.
