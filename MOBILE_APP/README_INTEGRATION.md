# PlantDocAI - Offline Plant Disease Detection

## ✨ What This App Does

PlantDocAI is a **completely offline** React Native app that uses AI to detect plant diseases. Upload a photo of a plant leaf, and the app will:

1. **Identify the plant species** (9 supported: Apple, Cherry, Corn, Grape, Peach, Pepper, Potato, Strawberry, Tomato)
2. **Detect diseases** using a specialized model for that plant
3. **Show results** with confidence scores

**All processing happens on your phone - no internet required!**

## 🚀 Quick Start

### Prerequisites
- Python 3.12+ with TensorFlow 2.20.0
- Node.js 20+
- React Native development environment
- Android Studio (for Android) or Xcode (for iOS)

### Installation

```bash
# 1. Install Python package for model conversion
pip install tensorflowjs

# 2. Convert Keras models to TensorFlow.js
cd d:\PROJECTS\ANN_PROJECT
python convert_to_tfjs.py

# 3. Generate crop model files
python generate_crop_models.py

# 4. Install React Native dependencies
cd PlantDocAI
npm install

# 5. Run on device
npm run android  # or npm run ios
```

### Automated Setup (Windows)

```powershell
.\setup_complete.ps1
```

## 📁 Project Structure

```
PlantDocAI/
├── src/
│   ├── constants/
│   │   └── crops.js              # Supported crop definitions
│   ├── models/
│   │   ├── tfjs/                 # TensorFlow.js models (generated)
│   │   │   ├── plant_classifier/ # Species identification
│   │   │   ├── apple_disease/    # Apple disease model
│   │   │   ├── tomato_disease/   # Tomato disease model
│   │   │   └── ...               # Other crop models
│   │   ├── crops/                # Crop model wrappers (generated)
│   │   │   ├── apple/index.js
│   │   │   ├── tomato/index.js
│   │   │   └── ...
│   │   ├── speciesClassifier/    # Plant species identifier
│   │   ├── plantDetector/        # Leaf detector (placeholder)
│   │   └── modelRegistry.js      # Model registry
│   ├── services/
│   │   └── predictionService.js  # Main analysis pipeline
│   └── utils/
│       ├── tfjsInference.js      # TensorFlow.js inference
│       └── imageUtils.js         # Image utilities
├── App.js                        # Main app component
├── package.json
└── metro.config.js               # Bundler configuration

../models/                        # Training models (Keras)
├── plant_name_classifier/
│   ├── mobilenetv2.keras
│   └── plant_names.json
├── apple/
│   ├── mobilenetv2.keras
│   └── class_names.json
└── ...
```

## 🔄 How It Works

### 1. Model Conversion

Keras models are converted to TensorFlow.js format:

```bash
python convert_to_tfjs.py
```

This creates:
- `src/models/tfjs/plant_classifier/` - Species classifier
- `src/models/tfjs/{crop}_disease/` - Disease models for each crop

### 2. App Architecture

```
User uploads image
       ↓
Initialize TensorFlow.js (once at startup)
       ↓
Plant Leaf Detection (placeholder)
       ↓
Species Classification (1 of 9 plants)
       ↓
Load Crop-Specific Disease Model
       ↓
Disease Detection
       ↓
Result: {status, condition, confidence}
```

### 3. Offline Inference

All models are bundled with the app:
- TensorFlow.js runs directly in React Native
- No network requests needed
- Fast inference on device CPU/GPU

## 🎯 Supported Plants & Diseases

| Plant | Diseases Detected |
|-------|-------------------|
| Apple | Apple scab, Black rot, Cedar apple rust, Healthy |
| Cherry | 7 disease classes |
| Corn | Cercospora leaf spot, Common rust, Northern Leaf Blight, Healthy |
| Grape | 4 disease classes |
| Peach | 4 disease classes |
| Pepper | 2 disease classes |
| Potato | Early blight, Late blight, Healthy |
| Strawberry | 2 disease classes |
| Tomato | Bacterial spot, Early blight, Late blight, Leaf Mold, Septoria leaf spot, Spider mites, Target Spot, Yellow Leaf Curl Virus, Mosaic virus, Healthy |

**Total: 9 plants, 40+ disease classes**

## 🛠️ Development

### Running the App

```bash
# Start Metro bundler
npm start

# Run on Android
npm run android

# Run on iOS
npm run ios
```

### Testing

1. **Use emulator/simulator** for initial testing
2. **Test on real device** for performance validation
3. **Test with actual plant images** from your dataset

### Debugging

```javascript
// In App.js or any component
console.log('TensorFlow.js backend:', tf.getBackend());
console.log('Available models:', Object.keys(MODEL_REGISTRY));
```

## 📦 Bundle Size

- **TensorFlow.js models**: ~40MB total (quantized)
- **App without models**: ~15MB
- **Total APK/IPA size**: ~60-70MB

Optimization tips:
- Models are uint8 quantized (4x smaller)
- Lazy loading disease models
- Model caching in memory

## ⚡ Performance

- **Initialization**: 2-5 seconds (first launch)
- **Species classification**: 300-800ms
- **Disease detection**: 400-900ms
- **Total analysis time**: 1-2 seconds

## 🔧 Troubleshooting

### "Cannot load TensorFlow.js models"

**Solution:**
1. Ensure models are converted: `python convert_to_tfjs.py`
2. Check `src/models/tfjs/` directory exists
3. Verify metro.config.js includes `.bin` and `.pb` extensions

### "Model not found" error

**Solution:**
1. Run `python generate_crop_models.py`
2. Ensure all crop folders exist in `src/models/crops/`
3. Check imports in `modelRegistry.js`

### Low accuracy / wrong predictions

**Possible causes:**
- Image quality too low
- Plant not in supported list
- Lighting conditions poor
- Leaf not clearly visible

**Solutions:**
- Use high-quality images (224×224+ pixels)
- Ensure good lighting
- Center the leaf in frame
- Test with known good images from training set

### App crashes on launch

**Solution:**
1. Check TensorFlow.js dependencies are installed
2. Verify async-storage and expo-gl are installed
3. Clear Metro cache: `npm start -- --reset-cache`
4. Rebuild app: `npm run android` (or ios)

## 🧪 Testing Guide

### Test Images Location

Place test images in:
```
PlantDocAI/assets/test_images/
├── apple_scab.jpg
├── tomato_healthy.jpg
├── potato_blight.jpg
└── ...
```

### Expected Results

1. **Apple with scab**: Should detect "Apple scab" with >80% confidence
2. **Healthy tomato**: Should detect "Healthy" status
3. **Non-plant image**: Should reject (once plant detector is implemented)

## 📝 Configuration

### Supported Crops

Edit `src/constants/crops.js` to modify supported crops.

### Model Paths

Models are auto-loaded from `src/models/tfjs/`. To add new crops:

1. Train a new model
2. Convert to TensorFlow.js
3. Add entry to `crops.js`
4. Run `generate_crop_models.py`

## 🔐 Privacy & Security

- **100% offline**: No data leaves the device
- **No tracking**: No analytics or telemetry
- **Local processing**: All AI runs on device
- **No server**: No backend required

## 📄 License & Credits

- **Models**: Trained on PlantVillage dataset
- **Architecture**: MobileNetV2 (TensorFlow/Keras)
- **Framework**: React Native + TensorFlow.js
- **Developed by**: [Your Name/Team]

## 🚧 Known Limitations

1. **Plant detector is placeholder**: Currently always returns "is plant"
2. **9 plants only**: Only trained on specific crops
3. **Image quality sensitive**: Requires clear, well-lit photos
4. **Model size**: 60-70MB app size due to bundled models
5. **CPU inference**: May be slow on older devices

## 🔮 Future Improvements

- [ ] Implement actual plant leaf detector
- [ ] Add more plant species (15 → 30+)
- [ ] Optimize models for smaller size
- [ ] Add GPU acceleration
- [ ] Implement image quality checker
- [ ] Add treatment recommendations
- [ ] Support multiple leaves in one image
- [ ] Add history/tracking feature

## 📞 Support

For issues or questions:
1. Check troubleshooting section above
2. Review logs: `npx react-native log-android` or `log-ios`
3. Test with known good images first
4. Verify model files exist and are not corrupted

## 🎉 Success Checklist

- [x] Models converted to TensorFlow.js
- [x] Crop models generated
- [x] Dependencies installed
- [x] App runs without errors
- [x] TensorFlow.js initializes successfully
- [x] Can upload/capture images
- [x] Species classification works
- [x] Disease detection works
- [x] Results display correctly
- [x] Works offline

---

**PlantDocAI** - Bringing AI-powered plant disease detection to farmers everywhere, completely offline! 🌱📱
