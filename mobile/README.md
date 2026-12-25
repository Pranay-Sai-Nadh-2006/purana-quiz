# Purana Quiz mobile projects

The bundled mobile edition uses the local question bank, guest history, daily practice and device speech where installed. Accounts, shared content, invitations, admin and races require a shared HTTPS backend. The included server is a development server. Do not expose it directly to the public internet.

Run npm ci and npm run sync with Node 22 or later. Use npx cap open android with Android Studio and an installed Android SDK, or npx cap open ios on macOS with Xcode and CocoaPods installed. Choose your own app ID, signing team and distribution keys before publishing. The Android and iOS projects are source projects, not signed apps.

To run against a trusted staging deployment for testing, add a server object with its HTTPS url to capacitor.config.json and run npm run sync again. This loads remote content in the native shell. Remove this testing setting before distribution. For the complete online version use the hosted web application in the mobile browser.
