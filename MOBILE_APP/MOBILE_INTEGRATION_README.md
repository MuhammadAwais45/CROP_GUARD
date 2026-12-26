# Plant Disease Detection - Mobile Integration

## Overview

This app uses a two-stage AI pipeline to identify plant diseases:

1. **Plant Species Classifier**: Identifies which of 9 plant species (Apple, Cherry, Corn, Grape, Peach, Pepper, Potato, Strawberry, Tomato)
2. **Disease Classifier**: For the detected species, identifies the specific disease or confirms health status

## Two Implementation Options

### Option A: ONNX Runtime (Recommended for Production)

**Pros:**
- Faster inference
- Smaller model sizes
- Lower memory usage

**Cons:**
- Requires image preprocessing native module
- More setup complexity

**Setup:**
```bash
# 1. Convert models
python ../convert_to_onnx.py

# 2. Install dependencies
npm install onnxruntime-react-native

# 3. Generate model wrappers
python ../generate_crop_models.py
```

### Option B: TensorFlow.js (Easier Setup)

**Pros:**
- Built-in image preprocessing
- Easier to set up and test
- Better documented for React Native

**Cons:**
- Larger model sizes
- Slower inference
- Higher memory usage

**Setup:**
```bash
# 1. Convert models
pip install tensorflowjs
python ../convert_to_tfjs.py

# 2. Install dependencies
npm install @tensorflow/tfjs @tensorflow/tfjs-react-native
npm install @react-native-async-storage/async-storage expo-gl

# 3. Update imports to use tfjsInference.js
```

## Quick Start (Option B - TensorFlow.js)

This is the recommended approach for getting started quickly:

### 1. Convert Models

```bash
cd d:\PROJECTS\ANN_PROJECT
pip install tensorflowjs
python convert_to_tfjs.py
```

### 2. Install Dependencies

```bash
cd PlantDocAI
npm install
```

### 3. Update package.json

Add these dependencies:
```json
{
  "dependencies": {
    "@tensorflow/tfjs": "^4.20.0",
    "@tensorflow/tfjs-react-native": "^0.8.0",
    "@react-native-async-storage/async-storage": "^1.23.1",
    "expo-gl": "^14.0.0"
  }
}
```

### 4. Initialize TensorFlow.js in App.js

```javascript
import {initializeTF} from './src/utils/tfjsInference';

// In your App component
useEffect(() => {
  initializeTF().then(() => {
    console.log('TensorFlow.js ready');
  });
}, []);
```

### 5. Update Model Files

Modify crop model files to use TensorFlow.js instead of ONNX:

```javascript
// src/models/crops/tomato/index.js
import {Asset} from 'react-native';
import {inferImageTF} from '../../../utils/tfjsInference';

const MODEL_PATH = Asset.fromModule(
  require('../../../assets/models/tomato_disease/model.json')
).uri;

// Load classes
const DISEASE_CLASSES = require('../../../assets/models/tomato_disease/classes.json');

async function predict(image) {
  const result = await inferImageTF(image.uri, MODEL_PATH, DISEASE_CLASSES);
  
  const diseaseName = result.className.split('___')[1] || result.className;
  const isHealthy = diseaseName.toLowerCase() === 'healthy';
  
  return {
    status: isHealthy ? 'healthy' : 'diseased',
    condition: diseaseName.replace(/_/g, ' '),
    confidence: result.confidence,
    message: isHealthy 
      ? 'The plant appears healthy!' 
      : `Detected: ${diseaseName.replace(/_/g, ' ')}`,
  };
}

export default {predict, cropId: 'tomato', cropName: 'Tomato'};
```

### 6. Update Species Classifier

```javascript
// src/models/speciesClassifier/index.js
import {Asset} from 'react-native';
import {inferImageTF} from '../../utils/tfjsInference';

const MODEL_PATH = Asset.fromModule(
  require('../../assets/models/plant_classifier/model.json')
).uri;

const PLANT_NAMES = require('../../assets/models/plant_classifier/plant_names.json');

const PLANT_TO_CROP_ID = {
  'Apple': 'apple',
  'Cherry_(including_sour)': 'cherry',
  'Corn_(maize)': 'corn',
  'Grape': 'grape',
  'Peach': 'peach',
  'Pepper,_bell': 'pepper',
  'Potato': 'potato',
  'Strawberry': 'strawberry',
  'Tomato': 'tomato',
};

export async function identifySpecies(image) {
  const result = await inferImageTF(image.uri, MODEL_PATH, PLANT_NAMES);
  const cropId = PLANT_TO_CROP_ID[result.className];
  
  return {
    cropId,
    plantName: result.className,
    confidence: result.confidence,
  };
}
```

## Model Details

### Input Requirements
- **Size**: 224×224 pixels
- **Format**: RGB (3 channels)
- **Type**: Float32
- **Range**: 0-255 (not normalized)
- **Shape**: [1, 224, 224, 3]

### Supported Plants (9 species)
1. Apple (4 disease classes)
2. Cherry (7 disease classes)
3. Corn (4 disease classes)
4. Grape (4 disease classes)
5. Peach (4 disease classes)
6. Pepper (2 disease classes)
7. Potato (3 disease classes)
8. Strawberry (2 disease classes)
9. Tomato (10 disease classes)

### Model Architecture
- **Base**: MobileNetV2 (optimized for mobile)
- **Training Framework**: TensorFlow/Keras 2.20.0
- **Input Size**: 224×224
- **Quantization**: uint8 (for TensorFlow.js)

## Usage Example

```javascript
import {analyzeImage} from './src/services/predictionService';

// User selects image
const result = await analyzeImage(
  {uri: imageUri, fileName: 'plant.jpg'},
  (stage) => console.log(`Stage: ${stage}`)
);

// Result structure:
// {
//   status: 'diseased' | 'healthy' | 'not_plant',
//   condition: 'Early blight',
//   confidence: 0.95,
//   message: 'Detected: Early blight',
//   cropName: 'Tomato'
// }
```

## Testing

### Test on Device

```bash
# Android
npm run android

# iOS  
npm run ios
```

### Test Images

Place test images in `assets/test_images/`:
- `apple_scab.jpg`
- `tomato_healthy.jpg`
- `potato_blight.jpg`
- etc.

## Troubleshooting

### "Cannot find module '@tensorflow/tfjs-react-native'"

**Solution:**
```bash
npm install @tensorflow/tfjs-react-native @react-native-async-storage/async-storage expo-gl
cd ios && pod install && cd ..
```

### "Module not found: Can't resolve 'fs'"

**Solution:** Add to `metro.config.js`:
```javascript
resolver: {
  extraNodeModules: {
    fs: require.resolve('react-native-fs'),
  },
},
```

### Models not loading

**Solution:**
1. Verify models exist in `assets/models/`
2. Check Asset paths are correct
3. Ensure `model.json` files are present
4. Check metro bundler is including .json and .bin files

### Low accuracy

**Possible causes:**
- Image preprocessing incorrect
- Model input range wrong (should be 0-255, not 0-1)
- Image size wrong (should be 224×224)
- Different plant than trained on

## Performance Optimization

### 1. Model Caching
Models are loaded once and cached in memory.

### 2. Lazy Loading
Disease models load only when needed.

### 3. Memory Management
```javascript
import {cleanupTF} from './src/utils/tfjsInference';

// When app goes to background
cleanupTF();
```

### 4. Quantization
Models are quantized to uint8 for smaller size:
- Original: ~15 MB per model
- Quantized: ~4 MB per model

## Next Steps

- [ ] Convert all models to TensorFlow.js or ONNX
- [ ] Generate all crop model files
- [ ] Test on physical Android device
- [ ] Test on physical iOS device
- [ ] Optimize bundle size
- [ ] Add offline support
- [ ] Add model update mechanism
- [ ] Implement actual plant leaf detector
- [ ] Add image quality validation
- [ ] Create user feedback system

## Resources

- [TensorFlow.js React Native Guide](https://www.tensorflow.org/js/guide/react_native)
- [ONNX Runtime React Native](https://github.com/microsoft/onnxruntime)
- [Model Training Notebook](../full.ipynb)
- [Integration Guide](../INTEGRATION_GUIDE.md)
