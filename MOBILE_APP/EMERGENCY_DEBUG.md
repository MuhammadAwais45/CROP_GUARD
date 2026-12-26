# PlantDocAI Emergency Debug Guide

## ⚠️ App Not Working? Start Here

### Step 1: Check Native Module Loads

The debug screen should now show more information. When you tap the ⚙ icon:

**What you should see:**
```
Native Module Status
TFLiteModule: ✓ Found
Methods: runInference, testModel, getDiagnostics
```

**If you see "✗ Missing":**
The native Java module didn't load. This means:
- TFLite native code didn't compile correctly
- Module not registered in MainApplication.java
- APK needs to be rebuilt

**Available NativeModules shown in logs** - Look for these in the console logs:
- If `TFLiteModule` is in the list → module exists but has errors
- If `TFLiteModule` is NOT in the list → module didn't register

---

### Step 2: Check What's Available

The updated debug screen now shows:
1. **Native Module Status** - Is TFLiteModule found?
2. **Available Methods** - What methods does it have?
3. **Console Logs** - Detailed error messages

---

### Step 3: Common Problems & Fixes

#### Problem: "TFLiteModule: ✗ Missing"

**Cause:** Java native module didn't compile or register

**How to Fix:**
1. Check these files exist:
   - `android/app/src/main/java/com/plantdocai/TFLiteModule.java`
   - `android/app/src/main/java/com/plantdocai/TFLitePackage.java`
   - `android/app/src/main/java/com/plantdocai/MainApplication.java`

2. Verify MainApplication.java contains:
   ```java
   packages.add(new TFLitePackage());
   ```

3. Rebuild completely:
   ```powershell
   cd android
   .\gradlew clean
   .\gradlew assembleRelease
   ```

4. Check for Java compilation errors:
   ```powershell
   .\gradlew assembleRelease 2>&1 | Select-String "error"
   ```

---

#### Problem: Module Found but Methods Missing

**Symptoms:**
- Native Module Status shows "✓ Found"
- But getDiagnostics or testModel missing

**Cause:** TFLiteModule.java has compilation errors

**How to Fix:**
1. Check TFLiteModule.java for syntax errors
2. Look for these methods:
   - `@ReactMethod public void runInference(...)`
   - `@ReactMethod public void testModel(...)`
   - `@ReactMethod public void getDiagnostics(...)`

3. Check imports are correct:
   ```java
   import com.facebook.react.bridge.ReactMethod;
   import com.facebook.react.bridge.Promise;
   ```

---

#### Problem: Models Not in Assets

**Symptoms:**
- Module loads fine
- But testModel fails with "Model not found"

**How to Fix:**
1. Check assets folder has models:
   ```
   android/app/src/main/assets/models/plant_name_classifier/mobilenetv2.tflite
   android/app/src/main/assets/models/apple/mobilenetv2.tflite
   ...
   ```

2. Verify 10 models exist (1 plant classifier + 9 disease models)

3. Check file sizes (each should be ~8-9 MB)

4. Rebuild APK to include assets

---

#### Problem: Camera Not Working

**Symptoms:**
- Module loads
- Models work
- But camera doesn't open

**How to Fix:**
1. Check AndroidManifest.xml has permissions:
   ```xml
   <uses-permission android:name="android.permission.CAMERA" />
   ```

2. Grant permissions manually:
   - Settings → Apps → PlantDocAI → Permissions → Enable Camera

3. Try "Choose photo" instead of camera

---

### Step 4: Get Detailed Logs

If the debug screen still doesn't help, get full logs:

```powershell
# Connect phone via USB with USB debugging enabled
adb devices

# View logs in real-time
adb logcat -s TFLiteModule:V ReactNativeJS:V

# Save logs to file
adb logcat -s TFLiteModule:V ReactNativeJS:V > debug_logs.txt
```

**What to look for in logs:**
- `TFLiteModule` messages - Native Java logs
- `ReactNativeJS` messages - JavaScript logs
- Any messages with "ERROR" or "Exception"

---

### Step 5: Nuclear Option - Complete Rebuild

If nothing works, start fresh:

```powershell
# 1. Clean everything
cd android
.\gradlew clean
Remove-Item -Recurse -Force .gradle
Remove-Item -Recurse -Force build
Remove-Item -Recurse -Force app\build

# 2. Clear React Native cache
cd ..
Remove-Item -Recurse -Force node_modules\.cache

# 3. Rebuild
cd android
.\gradlew assembleRelease

# 4. Reinstall APK
adb uninstall com.plantdocai
adb install app/build/outputs/apk/release/app-release.apk
```

---

### Step 6: Verify Java Files Are Correct

Check these exact file paths exist and have content:

```powershell
# Check TFLiteModule.java exists and has ReactMethod annotations
Get-Content "android\app\src\main\java\com\plantdocai\TFLiteModule.java" | Select-String "@ReactMethod"

# Should show at least 3 results:
# - runInference
# - testModel  
# - getDiagnostics
```

---

### Step 7: Test Python Version First

Before debugging the app, verify Python version works:

```powershell
# Test with Python to confirm models work
python run_new_notebook.py

# If Python doesn't work, the models themselves are broken
# If Python works but app doesn't, it's the native integration
```

---

## Quick Checklist

Before asking for help, verify:

- [ ] APK installed successfully (no installation errors)
- [ ] App opens (doesn't crash immediately)
- [ ] Debug screen accessible (⚙ icon works)
- [ ] Native Module Status shows "Found" or "Missing"
- [ ] Console logs show actual error messages
- [ ] Tried complete rebuild (`gradlew clean && gradlew assembleRelease`)
- [ ] Checked logcat for detailed Java errors
- [ ] Python version works with same models

---

## What to Share When Asking for Help

1. **Screenshot of Debug Screen** showing:
   - Native Module Status
   - Available methods (if any)
   - Console logs section

2. **Logcat output:**
   ```powershell
   adb logcat -s TFLiteModule:V ReactNativeJS:V > logs.txt
   # Share logs.txt
   ```

3. **Build output:**
   ```powershell
   cd android
   .\gradlew assembleRelease 2>&1 | Out-File build.txt
   # Share build.txt
   ```

4. **File verification:**
   ```powershell
   # Check if files exist
   Test-Path "android\app\src\main\java\com\plantdocai\TFLiteModule.java"
   Test-Path "android\app\src\main\java\com\plantdocai\TFLitePackage.java"
   Test-Path "android\app\src\main\assets\models\plant_name_classifier\mobilenetv2.tflite"
   ```

---

## Expected Working State

When everything works, debug screen should show:

```
Native Module Status
TFLiteModule: ✓ Found
Methods: runInference, testModel, getDiagnostics, getName

System Diagnostics
Plant Model Exists: ✓ Yes
Image Size: 160x160
Input Shape: [1, 160, 160, 3]
Preprocessing: RGB [0-255] float32, no normalization

Model Tests
✅ Plant Classifier - PASS - 9 classes
✅ Apple - PASS - 4 classes
✅ Tomato - PASS - 10 classes

Console Logs
12:34:56 Checking if TFLite module exists...
12:34:56 ✓ TFLiteModule object exists
12:34:56 Module methods: runInference,testModel,getDiagnostics,getName
12:34:57 ✓ Diagnostics retrieved
12:34:58 ✓ Plant Classifier: 9 classes
```

---

## Still Not Working?

The issue is likely one of these:
1. **Java compilation error** - Native code didn't compile
2. **Module not registered** - MainApplication.java missing TFLitePackage
3. **Models not in APK** - Assets folder empty during build
4. **React Native cache** - Old JavaScript bundle cached

Try the nuclear option (Step 5) - complete clean rebuild.
