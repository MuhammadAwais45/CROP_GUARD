/**
 * ONNX Runtime inference utilities for React Native
 * Handles model loading, preprocessing, and inference
 */

import {InferenceSession, Tensor} from 'onnxruntime-react-native';
import {Image as RNImage} from 'react-native';
import {decodeImageFromBase64} from './imageUtils';

const MODEL_CACHE = new Map();
const IMAGE_SIZE = 224;

/**
 * Load an ONNX model from app bundle
 * @param {string} modelPath - Path to .onnx file in app bundle
 * @returns {Promise<InferenceSession>}
 */
export async function loadONNXModel(modelPath) {
  if (MODEL_CACHE.has(modelPath)) {
    return MODEL_CACHE.get(modelPath);
  }

  console.log(`Loading ONNX model: ${modelPath}`);
  const session = await InferenceSession.create(modelPath);
  MODEL_CACHE.set(modelPath, session);
  console.log(`✓ Model loaded: ${modelPath}`);
  
  return session;
}

/**
 * Preprocess image to tensor format expected by MobileNetV2
 * Input: RGB image data
 * Output: Float32 tensor [1, 224, 224, 3] with values in [0, 255]
 */
export function preprocessImageToTensor(imageData, width, height) {
  const targetSize = IMAGE_SIZE;
  
  // Resize image data to 224x224
  const resized = resizeImageData(imageData, width, height, targetSize, targetSize);
  
  // Convert to Float32Array (keep values in 0-255 range, as trained)
  const float32Data = new Float32Array(targetSize * targetSize * 3);
  
  for (let i = 0; i < resized.length; i += 4) {
    const pixelIndex = i / 4;
    const tensorIndex = pixelIndex * 3;
    
    float32Data[tensorIndex] = resized[i];         // R
    float32Data[tensorIndex + 1] = resized[i + 1]; // G
    float32Data[tensorIndex + 2] = resized[i + 2]; // B
  }
  
  // Create tensor with shape [1, 224, 224, 3]
  return new Tensor('float32', float32Data, [1, targetSize, targetSize, 3]);
}

/**
 * Simple bilinear image resize
 */
function resizeImageData(imageData, srcWidth, srcHeight, dstWidth, dstHeight) {
  const result = new Uint8Array(dstWidth * dstHeight * 4);
  const xRatio = srcWidth / dstWidth;
  const yRatio = srcHeight / dstHeight;
  
  for (let y = 0; y < dstHeight; y++) {
    for (let x = 0; x < dstWidth; x++) {
      const srcX = Math.floor(x * xRatio);
      const srcY = Math.floor(y * yRatio);
      
      const srcIndex = (srcY * srcWidth + srcX) * 4;
      const dstIndex = (y * dstWidth + x) * 4;
      
      result[dstIndex] = imageData[srcIndex];         // R
      result[dstIndex + 1] = imageData[srcIndex + 1]; // G
      result[dstIndex + 2] = imageData[srcIndex + 2]; // B
      result[dstIndex + 3] = imageData[srcIndex + 3]; // A
    }
  }
  
  return result;
}

/**
 * Run inference on preprocessed tensor
 * @param {InferenceSession} session - ONNX model session
 * @param {Tensor} inputTensor - Preprocessed image tensor
 * @returns {Promise<Float32Array>} - Model output logits/probabilities
 */
export async function runInference(session, inputTensor) {
  const feeds = {input: inputTensor};
  const results = await session.run(feeds);
  
  // Get output tensor (name varies, but typically first output)
  const outputName = session.outputNames[0];
  const outputTensor = results[outputName];
  
  return outputTensor.data;
}

/**
 * Get top prediction from model output
 * @param {Float32Array} probabilities - Model output
 * @param {Array<string>} classNames - Class label names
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
 * Complete inference pipeline: load image -> preprocess -> infer -> decode
 * @param {string} imageUri - URI of image to analyze
 * @param {string} modelPath - Path to ONNX model
 * @param {Array<string>} classNames - Class labels
 * @returns {Promise<{className: string, confidence: number, allProbabilities: Float32Array}>}
 */
export async function inferImage(imageUri, modelPath, classNames) {
  // Load model
  const session = await loadONNXModel(modelPath);
  
  // For React Native, we need to use a different approach for image processing
  // Option 1: Use react-native-image-to-tensor (recommended)
  // Option 2: Use @tensorflow/tfjs-react-native for image preprocessing
  // Option 3: Create native module for image decoding
  
  // For now, using a simplified approach with fetch + canvas (requires polyfill)
  // In production, use react-native-image-to-tensor or similar
  
  try {
    // Fetch image as blob
    const response = await fetch(imageUri);
    const blob = await response.blob();
    
    // Convert to base64
    const base64 = await blobToBase64(blob);
    
    // This is where you'd normally decode to pixels
    // For now, creating a mock tensor (REPLACE THIS IN PRODUCTION)
    console.warn('Using mock tensor - implement proper image decoding!');
    const inputTensor = createMockTensor();
    
    // Run inference
    const probabilities = await runInference(session, inputTensor);
    
    // Get top prediction
    const prediction = getTopPrediction(probabilities, classNames);
    
    return {
      ...prediction,
      allProbabilities: probabilities,
    };
  } catch (error) {
    console.error('Error in inference pipeline:', error);
    throw error;
  }
}

/**
 * Convert blob to base64
 */
function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * Create a mock tensor for testing
 * TODO: Replace with actual image preprocessing
 */
function createMockTensor() {
  const size = 224;
  const data = new Float32Array(size * size * 3);
  
  // Fill with random values for testing
  for (let i = 0; i < data.length; i++) {
    data[i] = Math.random() * 255;
  }
  
  return new Tensor('float32', data, [1, size, size, 3]);
}

/**
 * Clear model cache (useful for memory management)
 */
export function clearModelCache() {
  MODEL_CACHE.clear();
}
