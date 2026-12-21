# LifeLedger 3.4 — Financial Center

Adds a free local-first Financial Center to the existing LifeLedger 3.3 Android/web source. Open Settings → Financial Center.

Features: account setup and reconciliation, estimated balances, signed transactions, monthly expenses, monthly recurring bills and subscriptions, projected remaining funds, CSV import/export, JSON financial backup/restore, duplicate CSV import filtering.

CSV import format: `Date,Description,Amount` (ISO YYYY-MM-DD; negative expenses, positive income), or `Date,Description,Debit,Credit`. Import is limited to 1000 rows per operation and requires user confirmation.

Important: This version does NOT access real bank balances, make payments, read Android financial notifications, connect Plaid, or perform automatic synchronization. No passwords are requested. CSV files and exported JSON are unencrypted. Local app data is not a substitute for a secure backup.

The existing Android app and its Services Hub remain in place. Android notification ingestion requires an additional permissioned native NotificationListenerService and testing and is not claimed as implemented.

Build: Android Gradle project; use Android Studio and JDK 17 / Android SDK 36. No signed APK included.
