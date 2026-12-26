# PlantDoc AI (React Native CLI)

A single-screen plant-leaf disease detection app scaffold. This version includes gallery/camera image selection, preview, and an explicitly simulated prediction pipeline. **It does not contain trained AI models yet.**

## Important: generate the native React Native project

This ZIP contains the application source and a Windows setup script. To create the Android/iOS native folders using the React Native Community CLI:

1. Install Node.js 20 or newer and Android Studio.
2. Extract this ZIP.
3. Open the extracted `PlantDocAI` folder in VS Code.
4. In PowerShell, run:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\setup-windows.ps1
```

The script creates the native React Native 0.81.5 project in a temporary folder, copies its native files into this project, and keeps the PlantDoc AI source files.

Then:

```powershell
npm install
```

Open Android Studio and make sure an Android SDK and an emulator/device are configured. Enable USB debugging on your phone and connect it by USB.

In terminal 1:

```powershell
npm start
```

In terminal 2:

```powershell
npm run android
```

If Android cannot find the SDK, create `android/local.properties` and set your SDK path, for example:

```properties
sdk.dir=C:\\Users\\YOUR_USERNAME\\AppData\\Local\\Android\\Sdk
```

## App flow

1. Choose a photo from the gallery or take a photo.
2. Preview and analyze it.
3. The demo pipeline simulates leaf verification, crop identification, and disease classification.
4. The result shows crop, status, disease (if any), and confidence.

## Testing the demo outcomes

The mock service uses the image filename to select repeatable scenarios:
- Filename containing `notplant`: rejected as not a plant leaf.
- Filename containing `apple`: apple demo result.
- Filename containing `rice`: rice demo result.
- Filename containing `wheat`: wheat demo result.
- Filename containing `corn`: corn demo result.
- Filename containing `healthy`: healthy demo result.
- Any other filename: mango demo result.

These are only UI/integration test fixtures. The app is not actually examining image pixels and must not be used for agricultural decisions.

## Future model integration

Model integration points are under `src/models/`:
- `plantDetector/` for leaf verification.
- `speciesClassifier/` for crop identification.
- `crops/` for the 15 crop-specific model adapters.
- `modelRegistry.js` maps crop IDs to adapters.
- `src/services/predictionService.js` orchestrates the stages.

Replace the mock implementations with real on-device inference (for example, TensorFlow Lite) later. Keep the same output contract so the UI does not need to change.

## Permissions

Android camera permission is declared in `setup-windows.ps1` patch instructions. Gallery selection uses the Android Photo Picker where supported. Camera capture requires `CAMERA` permission.
