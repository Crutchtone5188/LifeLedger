# LifeLedger 3.5.1 — Release build

Builds a non-debug APK (and release app bundle), with the same 3.5 financial features and stable application ID. Compile the release APK unsigned in CI, then sign locally with the user's existing private testing keystore. Do not place any signing key in the repository or public CI artifacts. An installed copy signed with a different certificate cannot be updated in place; export the existing app and financial backups before uninstalling if Android refuses an update. No new functionality changes are claimed in this release packaging update.
