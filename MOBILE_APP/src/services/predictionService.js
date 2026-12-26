import {NativeModules, Platform} from 'react-native';
import {CROPS} from '../constants/crops';
import RNFS from 'react-native-fs';

const {TFLiteModule} = NativeModules;

// Plant name mapping (must match training order)
const PLANT_NAMES = [
  'Apple',
  'Cherry_(including_sour)',
  'Corn_(maize)',
  'Grape',
  'Peach',
  'Pepper,_bell',
  'Potato',
  'Strawberry',
  'Tomato',
];

const PLANT_SLUGS = {
  'Apple': 'apple',
  'Cherry_(including_sour)': 'cherry_including_sour',
  'Corn_(maize)': 'corn_maize',
  'Grape': 'grape',
  'Peach': 'peach',
  'Pepper,_bell': 'pepper_bell',
  'Potato': 'potato',
  'Strawberry': 'strawberry',
  'Tomato': 'tomato',
};

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

// TFLite paths in Android assets
const PLANT_CLASSIFIER_MODEL = 'models/plant_name_classifier/mobilenetv2.tflite';
const MODELS_DIR = 'models';

// Class names cache
let plantNames = [];

/**
 * Load plant names from JSON
 */
async function loadPlantNames() {
  if (plantNames.length > 0) return plantNames;
  
  console.log('Loading plant names...');
  
  try {
    const plantNamesPath = `${RNFS.MainBundlePath}/${MODELS_DIR}/plant_name_classifier/plant_names.json`;
    console.log('Plant names path:', plantNamesPath);
    
    const plantNamesContent = await RNFS.readFile(plantNamesPath, 'utf8');
    plantNames = JSON.parse(plantNamesContent);
    console.log(`✓ Loaded ${plantNames.length} plant names`);
  } catch (error) {
    console.warn('Could not load plant names, using fallback:', error.message);
    plantNames = Object.keys(PLANT_SLUGS);
    console.log(`✓ Using ${plantNames.length} fallback plant names`);
  }
  
  return plantNames;
}

/**
 * Run TFLite model inference using native module
 */
async function runTFLiteInference(imagePath, modelPath) {
  try {
    console.log(`Running inference: ${modelPath}`);
    console.log(`Image path: ${imagePath}`);
    
    if (!TFLiteModule) {
      throw new Error('TFLite native module not available');
    }
    
    const scores = await TFLiteModule.runInference(imagePath, modelPath);
    console.log(`✓ Inference complete: ${scores.length} classes`);
    return scores;
  } catch (error) {
    console.error('TFLite inference error:', error);
    throw new Error(`Inference failed: ${error.message}`);
  }
}

/**
 * Get top predictions from scores
 */
function topPredictions(scores, labels, limit = 3) {
  const indexed = scores.map((score, index) => ({
    score,
    label: labels[index] || `Class_${index}`,
    index,
  }));
  indexed.sort((a, b) => b.score - a.score);
  return indexed.slice(0, limit);
}

/**
 * Load specialist class names
 */
async function loadSpecialistClassNames(slug) {
  try {
    const classNamesPath = `${RNFS.MainBundlePath}/${MODELS_DIR}/${slug}/class_names.json`;
    console.log('Loading specialist classes from:', classNamesPath);
    
    const classNamesContent = await RNFS.readFile(classNamesPath, 'utf8');
    const classNames = JSON.parse(classNamesContent);
    console.log(`✓ Loaded ${classNames.length} specialist class names for ${slug}`);
    return classNames;
  } catch (error) {
    console.error(`Error loading specialist class names for ${slug}:`, error);
    throw new Error(`Could not load disease classes for this plant: ${error.message}`);
  }
}

/**
 * Analyze plant image using TFLite models
 * Two-stage cascade: plant classifier → disease classifier
 */
export async function analyzeImage(image, onStage = () => {}) {
  console.log('=== Starting Plant Analysis ===');
  console.log('Image URI:', image.uri);
  
  try {
    // Convert file:// URI to regular path
    let imagePath = image.uri;
    if (imagePath.startsWith('file://')) {
      imagePath = imagePath.replace('file://', '');
    }
    console.log('Processed image path:', imagePath);
    
    // Stage 1: Load plant names
    onStage('Loading plant classifier...');
    await loadPlantNames();
    await wait(300);
    
    // Stage 2: Run plant classifier to identify the plant species
    onStage('Identifying plant species...');
    console.log('Running plant classifier model...');
    
    const plantScores = await runTFLiteInference(imagePath, PLANT_CLASSIFIER_MODEL);
    const plantResults = topPredictions(plantScores, plantNames, 3);
    
    console.log('Plant classifier results:');
    plantResults.forEach((r, i) => {
      console.log(`  ${i + 1}. ${r.label}: ${(r.score * 100).toFixed(1)}%`);
    });
    
    // Get the detected plant name
    const detectedPlant = plantResults[0].label;
    console.log(`Detected plant: ${detectedPlant} (${(plantResults[0].score * 100).toFixed(1)}% confidence)`);
    
    // Find crop info
    const slug = PLANT_SLUGS[detectedPlant];
    if (!slug) {
      throw new Error(`Unsupported plant: ${detectedPlant}. Please upload a supported plant leaf.`);
    }
    
    const crop = CROPS.find(c => c.id === slug);
    if (!crop) {
      throw new Error(`Plant "${detectedPlant}" is not configured.`);
    }
    
    // Stage 3: Load disease class names for this specific plant
    onStage(`Loading ${crop.displayName} disease model...`);
    const diseaseClassNames = await loadSpecialistClassNames(slug);
    await wait(300);
    
    // Stage 4: Run disease classifier for the detected plant
    onStage(`Analyzing ${crop.displayName} diseases...`);
    console.log(`Running disease classifier for ${crop.displayName}...`);
    
    const diseaseModelPath = `${MODELS_DIR}/${slug}/mobilenetv2.tflite`;
    const diseaseScores = await runTFLiteInference(imagePath, diseaseModelPath);
    const diseaseResults = topPredictions(diseaseScores, diseaseClassNames, 5);
    
    console.log('Disease classifier results:');
    diseaseResults.forEach((r, i) => {
      console.log(`  ${i + 1}. ${r.label}: ${(r.score * 100).toFixed(1)}%`);
    });
    
    // Parse disease name from top prediction
    const topDisease = diseaseResults[0].label;
    const diseaseName = topDisease.split('___').pop();
    const isHealthy = diseaseName.toLowerCase().includes('healthy');
    
    onStage('Analysis complete!');
    await wait(200);
    
    const result = {
      status: isHealthy ? 'healthy' : 'diseased',
      cropName: crop.name,
      cropDisplayName: crop.displayName,
      condition: diseaseName.replace(/_/g, ' '),
      confidence: diseaseResults[0].score,
      plantClassification: {
        detectedPlant: detectedPlant,
        confidence: plantResults[0].score,
        topPredictions: plantResults.map(r => ({
          label: r.label,
          confidence: r.score,
        })),
      },
      diseaseClassification: {
        topPredictions: diseaseResults.map(r => ({
          label: r.label.split('___').pop().replace(/_/g, ' '),
          confidence: r.score,
        })),
      },
    };
    
    console.log('=== Analysis Complete ===');
    console.log('Plant:', detectedPlant, `(${(plantResults[0].score * 100).toFixed(1)}%)`);
    console.log('Disease:', diseaseName, `(${(diseaseResults[0].score * 100).toFixed(1)}%)`);
    console.log('Status:', result.status);
    
    return result;
    
  } catch (error) {
    console.error('=== Analysis Error ===');
    console.error('Error:', error);
    console.error('Stack:', error.stack);
    throw error;
  }
}

/**
 * Initialize models (called on app start)
 */
export async function initializeTF() {
  console.log('=== Initializing TFLite ===');
  console.log('Platform:', Platform.OS);
  
  try {
    // Check if native module is available
    if (!TFLiteModule) {
      console.warn('TFLite native module not found!');
      throw new Error('TFLite native module not available. Please rebuild the app.');
    }
    
    console.log('✓ TFLite native module found');
    console.log('Available methods:', Object.keys(TFLiteModule));
    
    // Test plant classifier model
    try {
      console.log('Testing plant classifier model...');
      const testResult = await TFLiteModule.testModel('models/plant_name_classifier/mobilenetv2.tflite');
      if (testResult.success) {
        console.log(`✓ Plant classifier test passed: ${testResult.numClasses} classes`);
      } else {
        console.error('✗ Plant classifier test failed:', testResult.error);
      }
    } catch (error) {
      console.error('✗ Could not test plant classifier:', error.message);
    }
    
    // Load plant names
    await loadPlantNames();
    
    console.log('✓ TFLite initialization complete');
    console.log('✓ Two-stage inference ready: Plant Classifier → Disease Classifier');
    return true;
    
  } catch (error) {
    console.error('TFLite initialization error:', error);
    throw error;
  }
}
