# Security Specification — صرافی آنلاین افغانستان

## 1. Data Invariants
1. **Default Deny**: Any unmatched path rejects both reads and writes.
2. **Public Read / Admin Write**: Visitors (unauthenticated) may only read `/exchange_rates`, `/rate_history`, and `/site_settings/general`. They can never create, update, or delete any document.
3. **Zero PII Exposure**: No personal email addresses or credentials are stored in publicly readable collections.
4. **Verified Admin Only**: Write privileges require `request.auth != null`, `request.auth.token.email_verified == true`, and either membership in `/admins/{uid}` or the bootstrapped verified admin email `fotbil256@gmail.com`.
5. **No Self-Promotion**: `/admins/{adminUid}` denies all client writes (`create`, `update`, `delete`).
6. **Strict Schema & Decimal Validation**: Exchange rates are validated as positive decimal strings (`^[0-9]+(\.[0-9]{1,10})?$`), WhatsApp numbers contain only digits with no `+` (`^[0-9]{0,16}$`), and `fromCurrency != toCurrency` is enforced.
7. **Immutable Audit Trail**: `/rate_history/{historyId}` allows admin-only creation with `changedAt == request.time` and forbids all client updates or deletions.
8. **Temporal Integrity**: `updatedAt` and `changedAt` must strictly equal `request.time`.

## 2. The "Dirty Dozen" Attack Payloads
1. Unauthenticated write to `/exchange_rates/USD_IRT`.
2. Authenticated non-admin write to `/exchange_rates/USD_IRT`.
3. Spoofed admin email with `email_verified: false` writing to `/site_settings/general`.
4. Shadow/ghost field injection (`isVerified: true`) in `/exchange_rates/USD_IRT`.
5. Same-currency conversion pair (`USD_USD`) in `/exchange_rates/USD_USD`.
6. Negative or malformed rate string (`"-85000"` or `"abc"`) in `buyRate`.
7. Client-forged timestamp (`updatedAt: "2020-01-01T00:00:00Z"`) instead of server time.
8. Oversized ID poisoning (`pairId` > 128 chars) on single-doc paths.
9. Spoofed `updatedByUid` not matching `request.auth.uid`.
10. WhatsApp number containing `+` or letters (`"+93700000000"`).
11. Unauthorized modification or deletion of `/rate_history/{id}`.
12. Self-creation of `/admins/{uid}` to escalate privileges.
