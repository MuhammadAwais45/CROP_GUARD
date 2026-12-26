# PlantDoc AI mobile client

This folder contains the React Native client and its checked-in Android
project. For the complete project overview, both app flows, and setup steps,
see the [top-level README](../README.md).

## Current prediction path

The current `App.js` screen uses the camera/photo picker and sends selected
images to the configured Hugging Face Space through `src/services/apiService.js`.
This requires internet access and uploads the image to that remote service.
The mobile app is therefore not currently offline, despite wording in the
screenshot and some older integration notes.

TensorFlow Lite model assets and a native Android inference module are also
included. `src/services/predictionService.js` contains an on-device prediction
pipeline for nine plants, but the current `App.js` screen calls the remote API
service instead of that pipeline.

The current `App.js` also references `tfReady` in its photo and camera button
props without declaring it. The app has not been build-validated; this issue
may need to be fixed before the screen runs.

## Android setup

Use Node.js 20 LTS, JDK 17, Android Studio, Android SDK Platform/Build Tools
34, and Android NDK 25.1.8937393. Then, from this directory:

```powershell
npm ci
```

Configure `android/local.properties` with the local Android SDK path and
provide a local `android/app/debug.keystore` for the checked-in debug signing
configuration. Both files are machine-specific and intentionally excluded
from Git. Start Metro and the Android app in separate terminals:

```powershell
npm start
```

```powershell
npm run android
```

Do not run `setup-windows.ps1` as a routine setup step. It replaces the
existing native Android folder and can remove the checked-in native module and
model assets.

## Older integration notes

Other documents in this folder may describe an earlier simulated or offline
prototype. Check the source files and the top-level README for the current
behavior.
