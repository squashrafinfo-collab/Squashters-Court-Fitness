Squashters Court Fitness - Codemagic-ready bundle

This bundle contains:
- /www : Full PWA web app (index.html, styles.css, app.js, manifest.json, service-worker.js, assets/)

Codemagic build instructions:
1. Ensure Node and Android SDK are available on the build machine (Codemagic provides these).
2. Use a simple wrapper to build a WebView APK. One approach:
   - Use a lightweight Android project that loads files from assets/www. If you prefer, use Cordova/Capacitor to create the native Android project:
     a) Install Cordova: npm i -g cordova
     b) cordova create temp com.squashters.courtfitness Squashters
     c) cd temp
     d) cordova platform add android
     e) Replace temp/www with the contents of this /www folder
     f) cordova build android --release
   - Or use Capacitor: npx @capacitor/cli create ... then copy www into android app and build.
3. Codemagic can run the above commands in a build script (.codemagic.yaml) to produce an APK.

I included a sample .codemagic.yaml that runs Cordova commands; ensure Cordova is installed in the build environment.

