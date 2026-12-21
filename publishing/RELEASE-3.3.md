# LifeLedger 3.3.0 — Services Hub
Package com.lifeledger.app, version code 9, min Android 8.0. Development APK uses the same development signing certificate as the previous builds. Export a backup before installing over the existing development APK.

## New features
- 48 preconfigured US provider shortcuts organized by phone/internet, banking/insurance, subscriptions, shopping/delivery, health/home, productivity and government/utility categories.
- Search/filter, one tap Add & Open, saved shortcuts and removal without deleting objectives.
- Android installed-app picker lists launchable apps locally, on demand; only selected names and package identifiers are saved. Uses a scoped launcher intent query, not broad QUERY_ALL_PACKAGES permission.
- One tap Open launches the chosen app, or opens the official HTTPS website externally if no direct app launch is available. Verified package identifiers included for Verizon, USAA, GEICO, FedEx, Wells Fargo, Cash App, Rocket Money, Credit Karma, Capital One, Tyndall, PayPal, Truist, Bass Pro Shops, Coinbase and Chime. Zelle opens its official guide; choose a participating banking app for payments. Bass Pro Shops uses its retail app shortcut; CLUB card account servicing is separate. Other services can be associated with their installed apps by selecting Choose app. Android may route supported HTTPS links to provider apps according to link settings.
- Add custom HTTPS websites with host confirmation; URL validation rejects credentials, non-HTTPS schemes and explicit ports. Users must verify that custom addresses are authentic.
- Create or edit local objectives associated with shortcuts; actual due dates and repeat schedules are chosen by the user. Open linked services directly from the item editor.
- Shortcuts are saved with existing backup content. Existing records and XP preserved. No additional bottom navigation icon.
- No credential collection, automatic login, payments, live account synchronization, bank balance retrieval, or paid API access. Provider apps retain their own authentication and policies.

Browser tests cover simulated bridge calls, shortcut creation and persistence, app picker, direct links, custom address validation, record links, restore and responsive navigation. APK compile/signature and Android App Bundle structure validated. Installed-app launch and Android provider behavior still require physical device testing.
