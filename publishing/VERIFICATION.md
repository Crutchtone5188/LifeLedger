# Build verification — 2026-12-21

- Java Android source compiled (ECJ, Java 8 bytecode); D8 converted classes to DEX.
- AAPT2 linked packaged assets/resources and Android manifest targeting API 36, minimum API 26.
- Test APK aligned, signed using a disposable test certificate and verified by apksigner (v2/v3).
- Unsigned AAB assembled with Android bundletool 1.18.2; bundletool validate succeeded.
- Chromium automated UI test passed: add and edit a bill, persistence after reload, recurring completion, search, export, clear, restore, layout at 320/390/768 pixels, no uncaught page errors.
- Browser screenshots with sample data are included.
- Native Android runtime and background notification delivery have NOT been verified on physical Android hardware or an emulator. Final Gradle build and publisher-signed release have not been tested. Do not submit without real-device tests, final privacy contact, package/name availability checks and publisher signing.

## v2 verification
- API 36 compilation and AAB structural validation succeeded; test APK signature verified.
- Browser regression and progression tests passed, including objective animations, level-up state, daily goals, XP deduplication, recurring objectives, storage, widget bridge data, 320/390/768 px layout, and v1 backup import.
- Android launcher widget placement, native reminder delivery and runtime behavior still require actual device testing.

## v2.1 verification
- APK signature verified; signing certificate SHA-256 is identical to the v2.0.0 test APK.
- AAB validated; version code raised to 3.
- Browser regression and progression suites passed; recurrence/audio suite passed for weekly, monthly, yearly lockouts, date/schedule editing, re-completion, zero-XP early payments, date advancement, audio note generation, mute, and persistence.
- Android hardware audio playback and in-place update behavior have not been exercised.

## v2.2 verification
- Android Java/resources compiled targeting API 36, APK signature verified, and AAB structural validation passed.
- Browser customization and regression suites passed: free local picture import, opacity adjustment, theme persistence, widget theme bridge, level unlocks, distinct sound synthesis, full-screen confetti and fireworks, preview without XP, haptic bridge and rumble toggle, reduced-motion setting, responsive modal; previous versions' objective/recurrence/storage tests passed.
- Native Android picker, vibration, audio playback, launcher theme refresh and installation have not been tested on physical hardware.

## v2.3 validation
- Android compilation and bundle structural validation succeeded; test-only APK signing verified using the saved v2.2 keystore.
- Browser preferences test passed: display name, emblem, accent, font, size and density, dashboard reorder/hide, masked amounts, targets, widget bridge, start page, record status and sorting controls, date shortcuts, overdue jump, sound volume and persistence.
- Existing customization, progression, backup/restore and recurrent XP integrity regression tests passed.
- Native Android display/widget and in-place installation remain to be verified on physical hardware.
