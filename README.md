## LifeLedger 4.0 — Command Center

New unified dashboard, tasks, Money, inbox, household assignment, progress, document scanning, optional on-device voice capture, and encrypted complete backups. See [4.0 release notes](publishing/RELEASE-4.0.md). The release APK is built without debugging and signed locally for private testing.

## LifeLedger 3.5 — Financial alert review

Optional on-device Android transaction suggestions for individually enabled financial apps; estimates, manual reconciliation, reviewed entries and file imports, not bank-account connections. See [3.5 release notes](publishing/RELEASE-3.5.md).

# LifeLedger Android v2.3.0 — release candidate source

An offline-first Android organizer, built with an embedded original HTML/CSS/JS interface and native Android Java for daily deadline notifications and the system backup document picker. No third-party runtime libraries, bank connections, ads, payments, user accounts or developer-operated servers.

## Test on Android
Use the separately supplied test-signed APK on Android 8+ (API 26). Android may request permission to install apps from the file-opening app. Do not disable Play Protect. This APK is for private evaluation, not production; export your backup before replacing it with a differently signed build.

1. Install and open LifeLedger. Starts empty.
2. Add a bill, edit it, complete it. Repeat monthly and check the next occurrence appears.
3. Relaunch, verify records persist, test offline mode, export and restore a backup.
4. Settings > Enable device notifications. Android may delay inexact background alarms; verify on multiple devices, after reboot and under battery optimization.
5. Check keyboard, back navigation, rotation, accessibility, dark mode and storage errors. Do not submit until real-device tests pass.

## Build from source
Use Android Studio with Android SDK Platform 36 / Build Tools 36, compatible JDK 17, Gradle 8.13 and Android Gradle Plugin 8.13.2. Open this directory as a Gradle project; allow dependencies to download. Build > Make Project or use Gradle:
- `gradle assembleDebug` creates a debug APK.
- `gradle bundleRelease` creates an unsigned bundle.
A GitHub Actions workflow is supplied for builds in a repository you create. Never post signing keys or passwords to a public repo.

The separately supplied APK and unsigned AAB were built directly with Android SDK tools (aapt2, D8, zipalign, apksigner and bundletool), using the same local resources/source and ECJ Java compiler. Gradle was not executed end-to-end in the preparation environment. Gradle output may differ.

## Web version
Serve `app/src/main/assets` over localhost or HTTPS; for example `python3 -m http.server 8000 --directory app/src/main/assets`. It uses localStorage; the service worker caches its own interface. It is installable on supported browsers after HTTPS hosting. Android background reminders and native file picker are not included in the browser version; web backup uses a download and file input. No hosting has been purchased or published.

## Data and limitations
A device-local JSON data model supports dates, amount, category, repeat and notes. Backups are unencrypted readable JSON. Android automatic backup is disabled. Notifications use an inexact daily alarm and display only a generic count of deadlines up to tomorrow or overdue. Monthly recurrence clamps shorter months; completion advances to the next eligible occurrence. No scanned document attachments or cloud sync yet. No biometric lock, no encrypted custom database. Avoid entering sensitive account credentials. Use device passcode and protect backup files.

The app name and application ID are provisional, and brand/availability have not been cleared. Native reminder and storage behavior need testing on actual Android hardware. No iOS build has been created. No store account has been registered and no public release has occurred.

## Publication
See publishing/LAUNCH-CHECKLIST.md and publishing/store-listing.md. The in-app privacy page is a draft, and the public policy must be finalized with the publisher's contact and hosted at a public HTTPS URL before submitting.

## Browser tests
`node tests/browser-test.cjs` uses Playwright and Chromium, with CHROMIUM_PATH pointing at your executable. Test adds/edits/deletes records, verifies persistence, recurring completion, search, export/restore and narrow layouts. Browser tests passed in a Chromium headless shell; no Android emulator or physical device was available for runtime validation.

## Version 2.0.0 — LifeLedger Missions
Version 2 introduces 20–50 XP per newly completed responsibility, levels every 100 XP, rank titles, three daily wins, ten wins in a rolling seven-day period, current streak, unlockable achievements, and optional manually recorded money saved. Reopening and recompleting a record never grants duplicate XP; recurring occurrences have separate IDs. Each completion displays a short celebration, with a more prominent level-up animation. The reduced-motion system preference disables movement.

The native Android home-screen widget shows today's wins, level, XP progress, upcoming/overdue count and the nearest deadline category and date. No names or amounts are included. Add through Android's Widgets menu or Settings > Add LifeLedger widget if the launcher supports pinning. The widget opens the app when tapped and refreshes on record changes, scheduled reminders, and periodic launcher updates. Some launchers may delay updates or use different minimum sizes.

Version 2 uses a new local schema and can import version 1 or version 2 backups. The separate v2 test APK uses a different disposable certificate from the earlier v1 APK. **Export a backup from v1 before uninstalling it**, install v2, then restore that backup. Existing v1 completions do not earn retroactive XP. Keep your own production signing key when publishing updates.

## Version 2.1.0 — Recurrence integrity and celebration audio
Recurring XP opens one day before weekly deadlines, seven days before monthly deadlines, and thirty days before yearly deadlines. Automatically generated successors additionally cannot earn XP on the same day as their preceding completion. Their stored eligibility date and original cycle anchor are preserved when the due date or repeat schedule is edited. Reopening an already-completed item cannot create a duplicate successor or earn another reward. Locked items are excluded from daily missions; users may explicitly record an actual early completion without any XP or mission credit. Existing earned XP is retained; anti-farming rules apply going forward. The app is still local and cannot verify external payments or prevent deliberate system clock manipulation or invented new tasks.

Objective completions play a short original synthesized two-note chime; level-ups use a distinct four-note fanfare. Settings has an achievement-sounds switch and preview. No music assets, third-party audio services or additional permissions are required. Device audio behavior should be tested.

This build uses the same test signing certificate and package ID as v2.0.0 and a higher version code (3). It should install as an in-place upgrade, preserving records and XP; export a backup first. This has not been tested on physical Android hardware.

## Version 2.2.0 — Customization and full-screen celebrations
Open Settings > Themes, sounds & effects, or use Customize rewards & appearance on Missions.

- Themes: System, Evergreen and Midnight from level 1; Ocean (5), Crimson (15), Cyberpunk (25), Royal Gold (50). The selected theme also supplies a corresponding home-screen widget palette.
- Original sound packs: Classic and Soft bells (level 1), Retro (10), Heroic (20). Preview any pack, toggle achievement sounds, and choose unlocked packs.
- Effects: Full-screen confetti and Minimal (level 1); Glow (10), Fireworks (35). Preview effects and level-up explosions without granting XP. Optional short level-up card rumble and native haptic feedback can be disabled. Android reduced-motion preferences suppress visual movement.
- Personal photo backgrounds are free from level 1. Choose a JPEG, PNG, WebP or another still-image format supported by your device, up to 10 MB and 50 megapixels. The app downsamples and stores a still JPEG on the device; animated and video backgrounds are not supported. Photo visibility can be adjusted or the photo removed. The image and customization preferences are included in v2 backups; the Android widget uses the selected color palette, not the photo itself.
- Everything remains local. There are no additional licensed sounds or paid services.

### Test signing continuity
The previous v2.1 signing key was lost when temporary build storage was cleaned up. Version 2.2 uses a new **development-only** key. Export a backup in your installed app, uninstall the old build, install v2.2, and restore the backup.
A separate private test-only keystore is saved as LifeLedger-development-test-only.jks. Keep it private and retain it to sign future test upgrades. This is NOT for Play Store production publishing. For local development only; retain the key password privately. Never use this certificate for production. Future test builds should use this exact key and increment the version code. A production publisher must generate and securely manage its own upload/signing key.

## Version 2.3.0 — Personalization & quality of life
- Personal display name and selectable profile emblem, with more emblems unlocked by level.
- Custom accent colors (automatic contrast adjustment for text and buttons), three font families, standard/large/extra-large text, and compact/comfortable/spacious record density.
- Rearrange or hide home dashboard sections; select the default opening tab; hide displayed financial amounts with privacy mode. Privacy mode is for casual screen visibility only, not authentication or encryption.
- Adjust daily objectives (1–10) and seven-day objectives (3–30). XP rates, anti-farming rules, and fixed achievement thresholds are unchanged.
- Widget can show progress and deadlines, progress only, or deadlines only. It reflects the selected daily target.
- Set individual app sound volume, celebration length, and photo fit/alignment. Original customization features are retained.
- Records now have status and sort controls; tap Overdue on the dashboard to jump to overdue records. New objective date shortcuts: today, tomorrow, in seven days, and in thirty days.
- All preferences are local and included in backups. Reset personalization without removing the data or photo.

Version 2.3 reuses the preserved private development test key from v2.2, with version code 5. Install over v2.2; back up first. Do not uninstall unless Android refuses the update. The Play Store production key must remain separate.

## 3.0 release
See [publishing/RELEASE-3.0.md](publishing/RELEASE-3.0.md) for new Life hub features, XP rules and test scope. Earlier documentation describes previous versions.

## 3.1 release
See [publishing/RELEASE-3.1.md](publishing/RELEASE-3.1.md) for the navigation redesign, platform integrations and current limitations.

## 3.2 release
See [publishing/RELEASE-3.2.md](publishing/RELEASE-3.2.md) for the offline LifeIntel assistant, its lightweight classifier, limits and testing.

## 3.3 release
See [publishing/RELEASE-3.3.md](publishing/RELEASE-3.3.md) for the Services Hub, shortcuts, linked reminders and limitations.
