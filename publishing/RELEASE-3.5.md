# LifeLedger 3.5 — Free financial alert review

Upgrades the existing 3.4 Financial Center and retains its local `lifeledger-finance-v1` financial data format. Open it from Home or Settings.

- Optional Android Notification access and individually enabled, detected financial app sources. The listener inspects new notifications from opted-in candidate packages only. It never stores raw title/body text; verification codes, declined/pending transactions, balance-only and ambiguous multiple-amount alerts are rejected.
- A review queue stores a suggested amount, source, type, date and deduplication identifiers. Approve, correct or dismiss each suggestion. Queue expires after seven days. Exact package IDs and notification formats vary by provider and device; no provider API or guaranteed alert delivery.
- Estimated checking/savings/cash, signed credit/debt and net recorded balances, two-sided recorded transfers, monthly expenses and income, remaining monthly bill estimates. Manual reconciliation is necessary to correct the estimates.
- Match a reviewed expense to a recurring payment or explicitly complete an existing bill/subscription objective using the existing XP safeguards. No actual payment is made.
- CSV imports and exports, a separate validated financial JSON backup, on-device alert source switches, clear pending alerts and deletion of financial records. Native Android document picker for import and export.
- This is local-only, not a live financial connection, no credentials or paid API; no bank or payment service endorsement. Alerts can be incomplete, incorrect or duplicated. Exported records are unencrypted and existing app-lock is not additional data encryption.

Testing: `node tests/finance35-unit.cjs` tests review, data preservation, transactions, bill matching and backup/restore with a simulated Android bridge. `tests/finance35-test.cjs` is a Playwright UI test requiring Chromium; `tests/java/AlertParserTest.java` is a standalone Java parser test. Device notification permission, installed package identifiers and real notification formats must be tested on Android before release. Build with the existing Android workflow.

