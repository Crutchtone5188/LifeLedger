# LifeLedger 3.1.0 — Connected Life
Package com.lifeledger.app, version code 7, min Android 8.0. Development APK uses the previous development signing certificate. Backup first, then install over the existing app. Do not uninstall to update.

## Changes
- Five fixed bottom destinations: Home, Tasks, Quick Add, Progress, More. Grouped task and progress links retain all earlier features. More has a connected services entry, focus, journal, receipts, tools, customization and settings.
- Quick Add supports records, habits, projects, journal entries, receipts, focus sessions and common reminder starters with editable due dates and repetition.
- Android calendar read permission is optional and requested only when loading a 30-day preview of visible device calendars. Events may be sourced from Google Calendar or other Android calendar sync providers. Explicitly import an event as a local reminder. A deterministic event-instance key prevents repeated import and duplicate credit for the same occurrence.
- Add an item to the installed calendar editor from the item form. User confirms the event there. All-day title/date only; no automatic event writes.
- Select Google Drive or another cloud provider in the Android system file picker for manual export and restore. No background cloud backup, no accounts or direct OAuth.
- CSV spreadsheets for records, with confirmation before including amounts; name cells protected against basic spreadsheet formula injection. Import into Google Sheets or another spreadsheet app.
- Receive plain text shared from email, messaging, browser and other supported apps as a draft objective. Review and save manually. Share the names/dates of upcoming deadlines with a chosen Android app after confirmation.
- Existing backup format and XP rules retained. Fixed selection of custom categories in the item editor.

## Limitations
No direct two-way Google Calendar or Tasks sync, no automatic cloud backup, no direct Gmail inbox access or Google account login. Calendar read is a preview of device-synced calendars, and imports are separate local copies. Rescheduled or differently identified instances may be distinct. Exported files can contain private data; not encrypted by LifeLedger. System picker providers vary by phone configuration. Actual Android permissions, calendar apps, Drive and share chooser require physical-device testing. Browser tests use a simulated native bridge.
