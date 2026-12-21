# LifeLedger: Google Play launch checklist

## Before payment
- Test the separately delivered APK. Export a backup before uninstalling or updating a differently signed build.
- Confirm the public app name and unique Android application ID. Search Google Play and trademark databases; obtain appropriate review if needed. Change app ID before the first published release if necessary.
- Choose the publisher identity (personal or organization). Register only in your own name or authorized entity.
- Decide on support email and privacy contact. Do not share private signing keys with others.

## Google Play Console
1. https://play.google.com/console/signup — sign in, choose account type, accept terms, pay Google's $25 registration fee, verify identity/device. Personal accounts have a closed-testing requirement.
2. Create app, select English (United States), name, App, Free (recommended). Upload 512x512 store icon, 1024x500 feature graphic (make one after brand confirmation), actual Android screenshots and listing copy.
3. Finalize in-app privacy policy (replace placeholder contact) and host identical accurate policy at a publicly accessible HTTPS URL, then enter it in Play Console. Complete ads, app access, content ratings, target audience, data safety and relevant declarations accurately.
4. Build final release AAB with verified unique package ID, Android API target 36, and a private upload key you control. The provided unsigned AAB is structurally validated but not ready for upload without signing; after changing app ID/privacy policy, rebuild. Use Android Studio Build > Generate Signed Bundle / APK > Android App Bundle, create upload keystore and keep it and its password in a secure backup. Configure Play App Signing and upload the signed bundle. Never use the private test key for publishing.
5. Create a closed testing release; invite at least 12 genuine testers who remain opted in continuously for 14 days for a new personal account. Collect feedback, fix issues, update package if necessary, and request production access. Google may require more testing.
6. Review release readiness, submit production release once access is granted, await approval.
7. Monitor feedback/crashes and policy updates. Do not market unavailable features.

Official references:
- https://support.google.com/googleplay/android-developer/answer/6112435
- https://support.google.com/googleplay/android-developer/answer/14151465
- https://support.google.com/googleplay/android-developer/answer/9859455
- https://support.google.com/googleplay/android-developer/answer/11926878
- https://developer.android.com/studio/publish/app-signing

As of Dec 21, 2026: Google requires new phone apps to target Android API 36 or higher. Platform review and approval cannot be guaranteed. This is a preparation checklist, not a completed submission.
