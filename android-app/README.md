# Android app

The app is the web game wrapped with [Capacitor](https://capacitorjs.com). The **Android app** workflow builds it on GitHub, so nobody needs Android tools installed.

- Every push builds `gridwalkers.apk` and starts it in an emulator. The file is attached to the workflow run (you need to be signed in to GitHub to download it).
- Pushing a tag such as `v0.1.0` also publishes the APK as a release that anyone can download.

To build by hand (Node 24, JDK 21 and the Android SDK):

    cd android-app
    npm install
    node prepare.mjs web
    npx cap add android
    node prepare.mjs native
    npx cap sync android
    cd android && ./gradlew assembleDebug

## Limits

- These are test builds, signed with a throwaway key. A newer build will not install over an older one: remove the old app first, which erases progress. A permanent signing key fixes this and has to be kept secret, outside the repository.
- Duels need the local server, so the app does not offer them yet.
