/**
 * TensorFlow.js inference utilities for React Native
 * Alternative to ONNX Runtime with better React Native image support
 * 
 * Usage:
 * 1. Convert models: tensorflowjs_converter --input_format=keras model.keras output_dir/
 * 2. Install: npm install @tensorflow/tfjs @tensorflow/tfjs-react-native @react-native-async-storage/async-storage expo-gl
 * 3. Use this file instead of onnxInference.js
 */

import * as tf from '@tensorflow/tfjs';
import '@tensorflow/tfjs-react-native';
import {decodeJpeg} from '@tensorflow/tfjs-react-native';
import {fetch as rnFetch} from 'react-native';

let tfReady = false;

/**
 * Initialize TensorFlow.js (call once at app startup)
 */
export async function initializeTF() {
  if (tfReady) return;
  
  try {
    await tf.ready();
    tfReady = true;
    console.log('TensorFlow.js ready');
    console.log('Backend:', tf.getBackend());
  } catch (error) {
    console.error('Failed to initialize TensorFlow.js:', error);
    throw error;
  }
}

/**
 * Load a TensorFlow.js model
 * @param {string} modelPath - Path to model.json file
 * @returns {Promise<tf.LayersModel>}
 */
export async function loadTFModel(modelPath) {
  await initializeTF();
  
  console.log(`Loading TF model: ${modelPath}`);
  const model = await tf.loadLayersModel(modelPath);
  console.log(`✓ Model loaded`);
  
  return model;
}

/**
 * Preprocess image for MobileNetV2
 * @param {string} imageUri - Image URI (file:// or http://)
 * @returns {Promise<tf.Tensor>} - Preprocessed tensor [1, 224, 224, 3]
 */
export async function preprocessImage(imageUri) {
  try {
    // Fetch image as array buffer
    const response = await rnFetch(imageUri, {}, {isBinary: true});
    const rawImageData = await response.arrayBuffer();
    const imageData = new Uint8Array(rawImageData);
    
    // Decode JPEG to tensor
    const imageTensor = decodeJpeg(imageData);
    
    // Resize to 224x224
    const resized = tf.image.resizeBilinear(imageTensor, [224, 224]);
    
    // Convert to float32 and keep in range [0, 255]
    // (Our models were trained without normalization)
    const preprocessed = resized.toFloat();
    
    // Add batch dimension: [224, 224, 3] -> [1, 224, 224, 3]
    const batched = preprocessed.expandDims(0);
    
    // Clean up intermediate tensors
    imageTensor.dispose();
    resized.dispose();
    preprocessed.dispose();
    
    return batched;
  } catch (error) {
    console.error('Error preprocessing image:', error);
    throw error;
  }
}

/**
 * Run inference on preprocessed tensor
 * @param {tf.LayersModel} model - TensorFlow.js model
 * @param {tf.Tensor} inputTensor - Preprocessed image tensor
 * @returns {Promise<Float32Array>} - Model output probabilities
 */
export async function runTFInference(model, inputTensor) {
  try {
    const outputTensor = model.predict(inputTensor);
    const probabilities = await outputTensor.data();
    
    // Clean up
    outputTensor.dispose();
    
    return probabilities;
  } catch (error) {
    console.error('Error running inference:', error);
    throw error;
  }
}

/**
 * Get top prediction from probabilities
 * @param {Float32Array} probabilities - Model output
 * @param {Array<string>} classNames - Class labels
 * @returns {{index: number, className: string, confidence: number}}
 */
export function getTopPrediction(probabilities, classNames) {
  let maxIndex = 0;
  let maxValue = probabilities[0];
  
  for (let i = 1; i < probabilities.length; i++) {
    if (probabilities[i] > maxValue) {
      maxValue = probabilities[i];
      maxIndex = i;
    }
  }
  
  return {
    index: maxIndex,
    className: classNames[maxIndex],
    confidence: maxValue,
  };
}

/**
 * Complete inference pipeline with TensorFlow.js
 * @param {string} imageUri - Image URI
 * @param {string} modelPath - Path to model.json
 * @param {Array<string>} classNames - Class labels
 * @returns {Promise<{className: string, confidence: number, allProbabilities: Float32Array}>}
 */
export async function inferImageTF(imageUri, modelPath, classNames) {
  let inputTensor = null;
  
  try {
    // Load model
    const model = await loadTFModel(modelPath);
    
    // Preprocess image
    inputTensor = await preprocessImage(imageUri);
    
    // Run inference
    const probabilities = await runTFInference(model, inputTensor);
    
    // Get prediction
    const prediction = getTopPrediction(probabilities, classNames);
    
    return {
      ...prediction,
      allProbabilities: probabilities,
    };
  } finally {
    // Clean up
    if (inputTensor) {
      inputTensor.dispose();
    }
  }
}

/**
 * Memory management - dispose all tensors and clear backend
 */
export function cleanupTF() {
  tf.disposeVariables();
  console.log('TensorFlow.js cleaned up');
}
