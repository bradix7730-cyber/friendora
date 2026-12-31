# Friendora: step-by-step guide

## 1. Setup (once)
1. Install Node.js 22 (nodejs.org) and Android Studio (developer.android.com/studio).
2. Make accounts: github.com, render.com (sign in with GitHub), turso.tech.

## 2. Turso database
1. turso.tech > Create Database. Name: friendora. Pick the nearest region.
2. Copy the URL (starts with libsql://) and the token (Create Token). Save both.

## 3. APP_SECRET
Make a random text of 20 to 40 letters and numbers. Keep it. Never change it after launch.

## 4. GitHub
1. Create repository "friendora".
2. Upload: folders src and server; files package.json, package-lock.json, index.html, vite.config.mjs, tsconfig.json, .env.example, .gitignore, README.md.
3. Do NOT upload: dist, node_modules, android, data, .env.

## 5. Render (the server)
1. New + > Web Service > repository friendora.
2. Build Command: npm install && npm run build
3. Start Command: node server/index.mjs
4. Environment: NODE_VERSION=22, APP_SECRET=(your secret), TURSO_DATABASE_URL=(URL), TURSO_AUTH_TOKEN=(token).
5. Deploy. Copy the link (example: https://friendora-xxxx.onrender.com).
6. Logs should show: Database: Turso cloud database

## 6. Friendora APK
1. Copy the friendora folder, remove the android folder if present.
2. capacitor.config.ts: appId 'com.friendora.app', appName 'Friendora'.
3. cmd in the folder:
   npm install
   npm install @capacitor/core @capacitor/android
   npm install -D @capacitor/cli
   set VITE_API_BASE=https://friendora-xxxx.onrender.com
   npm run build
   npx cap add android
   npx cap sync android
   cd android
   echo sdk.dir=C\:/Users/rober/AppData/Local/Android/Sdk> local.properties
4. Icon: npx @capacitor/assets generate --android (uses resources/icon.png).
5. Replace android/app/src/main/AndroidManifest.xml with the manifest from the chat (INTERNET, CAMERA, location).
6. set JAVA_HOME=C:\Program Files\Android\Android Studio\jbr
   gradlew.bat assembleDebug
7. APK: android\app\build\outputs\apk\debug\app-debug.apk

## 7. StudyHub Chat APK (messenger only)
Same as step 6, but: appId 'com.studyhub.chat', appName 'StudyHub Chat', and set VITE_APP_MODE=messenger before npm run build.

## 8. Install
Move the APK to the phone (Google Drive or USB), install, sign in with your account.

## 9. Themes
Settings > Theme: Dark, Light, Gradient (moving), or My background (upload JPG, PNG, GIF, or MP4).

## 10. Changes later
GitHub: replace src and server, commit (Render redeploys).
APK: replace src, then npm run build, npx cap sync android, gradlew.bat assembleDebug.

## Common errors
- 'set' not recognized: use cmd, not PowerShell.
- SDK location not found: redo the local.properties step in the android folder.
- JVM 17 or later: set JAVA_HOME in the same window.
- Cannot reach the Friendora server: wrong VITE_API_BASE, or the Render service is asleep (wait 1 minute).
- Missing APP_SECRET: add it on Render.
