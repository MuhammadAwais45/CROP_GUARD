# PlantDocAI Testing Guide

## APK Build Complete ✅

**Location:** `android/app/build/outputs/apk/release/app-release.apk`  
**Size:** 124.27 MB  
**Build Date:** December 6, 2026

---

## What's New in This Build

### ✅ Fixed Issues
1. **Comprehensive Logging** - Every step of model inference is now logged
2. **Image Path Handling** - Supports `file://`, `content://`, and absolute paths
3. **Preprocessing Fixed** - Matches Python exactly (no normalization, RGB [0-255])
4. **Model Testing** - Models are tested on app startup
5. **Debug Console** - New debug screen shows errors and diagnostics

### ✅ New Features
1. **Debug Button (⚙)** - Tap gear icon in header to access debug console
2. **Model Self-Tests** - Automatically tests models on initialization
3. **Detailed Error Messages** - Clear error messages when something fails
4. **Console Logs** - View all system logs in real-time

---

## Installation

### Method 1: Manual Install (Recommended)
1. Copy `app-release.apk` to your Android phone
2. Enable "Install from Unknown Sources" in Settings → Security
3. Tap the APK file to install
4. Launch "PlantDocAI"

### Method 2: ADB Install (If ADB is available)
```powershell
# Find adb.exe (usually in Android SDK platform-tools)
# Common locations:
# C:\Users\PC\AppData\Local\Android\Sdk\platform-tools\adb.exe
# C:\Program Files\Android\Android Studio\platform-tools\adb.exe

# Install APK
adb install -r "android\app\build\outputs\apk\release\app-release.apk"

# Monitor logs while testing (optional)
adb logcat -s TFLiteModule:V ReactNativeJS:V
```

---

## Testing Checklist

### 1. App Launch Test
- [ ] App opens without crashing
- [ ] Shows "OFFLINE" badge (not "LOADING")
- [ ] Gear icon (⚙) visible in header

### 2. Debug Console Test
1. Tap gear icon (⚙) in header
2. Debug screen should show:
   - [ ] "Plant Model Exists: ✓ Yes"
   - [ ] "Image Size: 160x160"
   - [ ] "Preprocessing: RGB [0-255] float32, no normalization"
3. Model Tests section should show:
   - [ ] Plant Classifier: **PASS** (9 classes)
   - [ ] Apple: **PASS** (4 classes)
   - [ ] Tomato: **PASS** (10 classes)
4. Console Logs should show:
   - [ ] "✓ TFLite native module found"
   - [ ] "✓ Plant classifier test passed"
   - [ ] No red error messages

**If any tests FAIL:** Scroll through console logs to find the error. Common issues:
- "Model not found in assets" → Models not bundled correctly
- "Failed to decode image" → Image path problem
- "TFLite native module not found" → Native code didn't compile

### 3. Camera Test
1. Tap "Back" to return to main screen
2. Tap "Camera" button
3. Expected behavior:
   - [ ] Android permission dialog appears (first time only)
   - [ ] Camera opens
   - [ ] Take photo
   - [ ] Photo appears in preview
   - [ ] "Analyze image →" button appears

**If camera fails:**
- Check logcat for permission errors
- Verify AndroidManifest.xml has CAMERA permission
- Try "Choose photo" instead

### 4. Gallery Test
1. Tap "Choose photo" button
2. Expected behavior:
   - [ ] Gallery/file picker opens
   - [ ] Select an image
   - [ ] Image appears in preview
   - [ ] "Analyze image →" button appears

### 5. Analysis Test (Full Two-Stage Flow)

#### Test with Apple Leaf (Healthy or Diseased)
1. Upload/capture an apple leaf image
2. Tap "Analyze image →"
3. Expected stages (watch the loading text):
   - [ ] "Loading plant classifier..."
   - [ ] "Identifying plant species..."
   - [ ] "Loading Apple disease model..."
   - [ ] "Analyzing Apple diseases..."
   - [ ] "Analysis complete!"
4. Result should show:
   - [ ] **PLANT IDENTIFIED:** Apple (with confidence %)
   - [ ] **CONDITION DETECTED:** Disease name or "✓ Healthy"
   - [ ] Green progress bar showing confidence
   - [ ] "✓ Analyzed offline using two-stage AI" message

#### Test with Tomato Leaf
1. Upload/capture a tomato leaf image
2. Same stages as above, but with "Tomato" instead of "Apple"
3. Result should correctly identify:
   - [ ] Plant: Tomato
   - [ ] Condition: Specific disease (e.g., Early blight) or Healthy

#### Test with Other Plants
Supported plants (try at least 2 more):
- [ ] Corn (maize)
- [ ] Grape
- [ ] Potato
- [ ] Cherry
- [ ] Peach
- [ ] Bell Pepper
- [ ] Strawberry

### 6. Error Handling Test
1. Upload a non-plant image (e.g., car, person, building)
2. Expected behavior:
   - [ ] Analysis runs but may give low confidence
   - [ ] Error message appears if unsupported plant detected
   - [ ] App doesn't crash

---

## Debugging Failed Tests

### Models Not Working
1. Open Debug Console (⚙ icon)
2. Check "Model Tests" section - which models failed?
3. Read console logs for specific error messages
4. Common fixes:
   - **"Model not found"**: Check assets folder has all .tflite files
   - **"Wrong input shape"**: Verify preprocessing (should be 160x160x3)
   - **"Inference failed"**: Check image loading (file path resolution)

### Camera Not Working
1. Check Android version:
   - Android 6+: Runtime permissions required
   - Android 10+: Scoped storage restrictions
2. Manual permission grant:
   - Settings → Apps → PlantDocAI → Permissions → Enable Camera
3. Check logs:
   ```bash
   adb logcat -s ReactNativeJS:V | grep -i camera
   ```

### Analysis Gives Wrong Results
1. Compare with Python prediction:
   ```python
   # Test same image in Python
   python run_new_notebook.py
   ```
2. Check preprocessing in debug logs:
   - Look for "First pixel RGB:" in logcat
   - Should be values [0-255], not [0-1]
3. Verify model outputs match:
   - Plant classifier should output 9 classes
   - Disease models should output 2-10 classes (varies by plant)

---

## ADB Logcat Commands

### View All Logs
```bash
adb logcat -s TFLiteModule:V ReactNativeJS:V
```

### View Only Errors
```bash
adb logcat -s TFLiteModule:E ReactNativeJS:E
```

### Save Logs to File
```bash
adb logcat -s TFLiteModule:V ReactNativeJS:V > plantdocai_logs.txt
```

### Clear Logs
```bash
adb logcat -c
```

---

## Expected Log Output (Successful Analysis)

```
=== STARTING INFERENCE ===
Step 1: Loading model...
Model path: models/plant_name_classifier/mobilenetv2.tflite
Model file size: 8 MB
✓ Model loaded successfully
✓ Interpreter created with 4 threads
Step 2: Getting model info...
Input shape: [1, 160, 160, 3]
Output shape: [1, 9]
Number of classes: 9
Step 3: Preprocessing image...
=== Resolving Image Path ===
Input path: /storage/emulated/0/DCIM/Camera/IMG_20261206_123456.jpg
✓ File exists: /storage/emulated/0/DCIM/Camera/IMG_20261206_123456.jpg
File size: 2345 KB
=== Preprocessing Image ===
Original image: 3024x4032
Scaled to: 160x160
First pixel RGB: [143.0, 178.0, 95.0]
Preprocessing complete - buffer size: 307200 bytes
✓ Input buffer prepared: 307200 bytes
Step 4: Allocating output buffer...
Step 5: Running inference...
✓ Inference completed in 234 ms
Step 6: Processing results...
Top 3 scores: 0.891, 0.067, 0.023
=== INFERENCE SUCCESS ===
```

---

## Success Criteria

✅ **All tests pass if:**
1. Debug console shows all models as **PASS**
2. Camera and gallery both work
3. Analysis correctly identifies plant (matches Python)
4. Analysis correctly identifies disease/healthy (matches Python)
5. App works completely offline (no internet needed)
6. No crashes or error alerts

---

## Troubleshooting

### "TFLite native module not available"
**Cause:** Native Java code didn't compile or link properly  
**Fix:** 
1. Clean build: `cd android && gradlew clean`
2. Rebuild: `gradlew assembleRelease`
3. Check TFLiteModule.java and TFLitePackage.java exist
4. Verify MainApplication.java registers TFLitePackage

### "Model not found in assets"
**Cause:** Models not copied to assets during build  
**Fix:**
1. Verify files in `android/app/src/main/assets/models/`
2. Check 10 models exist:
   - `models/plant_name_classifier/mobilenetv2.tflite`
   - `models/apple/mobilenetv2.tflite`
   - `models/tomato/mobilenetv2.tflite`
   - ... (7 more)
3. Rebuild APK

### "Failed to decode image"
**Cause:** Image file path not resolved correctly  
**Fix:**
1. Check logcat for actual path being used
2. Verify file exists at that path
3. Try different image source (camera vs gallery)

### Analysis gives wrong plant/disease
**Cause:** Preprocessing doesn't match Python  
**Fix:**
1. Check "First pixel RGB" in logs
2. Values should be [0-255], not [0-1]
3. Compare with Python preprocessing
4. Verify model is correct version (trained with [0-255] inputs)

---

## Next Steps

If all tests pass:
1. ✅ APK is production-ready
2. Test with 10+ different plant images
3. Compare accuracy with Python version
4. Deploy to users!

If any tests fail:
1. ❌ Open Debug Console
2. Read error messages in console logs
3. Check logcat for detailed Java logs
4. Report specific error to developer

---

## Support

For issues, provide:
1. Screenshot of Debug Console
2. Logcat output during failed analysis
3. Test image that failed
4. Android version and device model
