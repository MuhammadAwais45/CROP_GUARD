# PlantDocAI - Quick Start 🚀

## APK Ready!
**Location:** `android/app/build/outputs/apk/release/app-release.apk`  
**Size:** 124.27 MB

---

## 3-Step Quick Test

### Step 1: Install (2 minutes)
1. Copy `app-release.apk` to your Android phone
2. Tap to install (enable "Unknown Sources" if needed)
3. Open "PlantDocAI" app

### Step 2: Check Debug Console (1 minute)
1. Tap **⚙ (gear icon)** in top-right
2. Wait for tests to complete
3. Verify all models show **PASS** ✅

**Expected:**
```
✅ Plant Classifier - PASS - 9 classes
✅ Apple - PASS - 4 classes
✅ Tomato - PASS - 10 classes
```

### Step 3: Test Analysis (2 minutes)
1. Tap "Back" to return home
2. Tap "Choose photo" or "Camera"
3. Select/capture a plant leaf image
4. Tap "Analyze image →"
5. Wait for results

**Expected:**
```
PLANT IDENTIFIED
Tomato
95% confidence

CONDITION DETECTED  
Early blight
89% confidence
```

---

## ✅ Success = All 3 Steps Work

---

## ❌ If Something Fails

### Models Show "FAIL"
→ Check error message in debug console  
→ Read `TESTING_GUIDE.md` for details

### Camera Doesn't Open
→ Enable camera permission in Android Settings  
→ Try "Choose photo" instead

### Analysis Gives Wrong Results
→ Check logcat: `adb logcat -s TFLiteModule:V`  
→ Compare with Python prediction

---

## Full Documentation

- **`TESTING_GUIDE.md`** - Complete testing checklist
- **`DEBUG_QUICK_REFERENCE.md`** - Debug console guide
- **Implementation Summary** - All technical details

---

## Need Help?

1. Open Debug Console (⚙ icon)
2. Screenshot the entire screen
3. Run: `adb logcat -s TFLiteModule:V ReactNativeJS:V > logs.txt`
4. Share screenshot + logs.txt

---

**That's it! The app should work offline with 90%+ accuracy matching Python. 🎉**
