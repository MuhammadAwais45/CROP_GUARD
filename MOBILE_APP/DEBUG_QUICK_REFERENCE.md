# Debug Console Quick Reference

## Access Debug Console
Tap the **⚙ (gear)** icon in the app header

---

## Debug Console Sections

### 1. System Diagnostics
Shows core system information:

| Field | What It Means | Expected Value |
|-------|--------------|----------------|
| **Plant Model Exists** | Plant classifier found in assets | ✓ Yes |
| **Image Size** | Input image dimensions | 160x160 |
| **Input Shape** | Model input tensor shape | [1, 160, 160, 3] |
| **Preprocessing** | Image preprocessing method | RGB [0-255] float32, no normalization |

### 2. Model Tests
Tests each model loads and runs:

| Model | Purpose | Expected Classes |
|-------|---------|-----------------|
| **Plant Classifier** | Identifies plant species | 9 classes |
| **Apple** | Apple disease detection | 4 classes |
| **Tomato** | Tomato disease detection | 10 classes |

**Status Badges:**
- 🟢 **PASS** = Model works correctly
- 🔴 **FAIL** = Model has errors (see error message)

### 3. Console Logs
Real-time system logs with timestamps

**Log Colors:**
- **White** = Info message
- **Green** = Success (✓)
- **Red** = Error (✗)

---

## Common Error Messages

### ✗ TFLite native module not found
**What it means:** Java native code didn't load  
**Fix:** Rebuild APK, ensure TFLiteModule compiled

### ✗ Model not found in assets: models/...
**What it means:** .tflite model file missing from APK  
**Fix:** Check assets folder, rebuild APK

### ✗ Failed to decode image: ...
**What it means:** Image file couldn't be loaded  
**Fix:** Check file path, try different image source

### ✗ Inference failed: Input shape mismatch
**What it means:** Image preprocessing wrong size  
**Fix:** Should be 160x160x3, check preprocessing code

---

## Quick Troubleshooting

### All Models Show PASS but Analysis Fails
1. Check image file path in logs
2. Verify image loads correctly
3. Try a different image

### Plant Classifier PASS, Others FAIL
1. Plant classifier works
2. Disease models have issues
3. Check specific model's error message

### All Models FAIL
1. TFLite not loading correctly
2. Assets folder empty
3. Native module not linked
4. Rebuild APK from scratch

---

## Buttons

| Button | Action |
|--------|--------|
| **← Back** | Return to main screen |
| **↻ Refresh** | Re-run all diagnostics and tests |
| **Clear** | Clear console logs |

---

## What "Success" Looks Like

```
System Diagnostics:
  Plant Model Exists: ✓ Yes
  Image Size: 160x160
  Input Shape: [1, 160, 160, 3]
  Preprocessing: RGB [0-255] float32, no normalization

Model Tests:
  ✅ Plant Classifier - PASS - 9 classes
  ✅ Apple - PASS - 4 classes  
  ✅ Tomato - PASS - 10 classes

Console Logs:
  12:34:56 ✓ TFLite native module found
  12:34:57 ✓ Plant classifier test passed: 9 classes
  12:34:58 ✓ Loaded 9 plant names
  12:34:58 ✓ TFLite initialization complete
```

---

## Export Logs

To share logs with developer:
1. Take screenshot of Debug Console
2. Or use `adb logcat` to save complete logs:
   ```bash
   adb logcat -s TFLiteModule:V ReactNativeJS:V > debug.txt
   ```

---

## Tips

- **Refresh often** - Re-run tests after changing anything
- **Read top-to-bottom** - Errors early = bigger problems
- **Check timestamps** - See order of events
- **Screenshot everything** - Helps with bug reports
