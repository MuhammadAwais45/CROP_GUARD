/**
 * Plant Species Classifier
 * Identifies which of 9 supported plant species using TensorFlow.js
 * Works completely offline once bundled
 */

import {inferImageTF} from '../../utils/tfjsInference';

// Plant names loaded from bundled JSON (must match training order)
const PLANT_NAMES = require('../tfjs/plant_classifier/plant_names.json');

// Model path - bundled with app for offline use
const MODEL_PATH = require('../tfjs/plant_classifier/model.json');

// Mapping from plant name to crop ID used in app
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

/**
 * Identify plant species from image
 * @param {Object} image - Image object with uri property
 * @returns {Promise<{cropId: string, confidence: number, plantName: string}>}
 */
export async function identifySpecies(image) {
  try {
    console.log('Identifying plant species...');
    
    // Run TensorFlow.js inference (completely offline)
    const result = await inferImageTF(image.uri, MODEL_PATH, PLANT_NAMES);
    
    const plantName = result.className;
    const cropId = PLANT_TO_CROP_ID[plantName];
    
    console.log(
      `Detected plant: ${plantName} (${cropId}) ` +
      `with confidence ${(result.confidence * 100).toFixed(1)}%`
    );
    
    if (!cropId) {
      throw new Error(`Unknown plant species: ${plantName}`);
    }
    
    return {
      cropId,
      plantName,
      confidence: result.confidence,
      allProbabilities: result.allProbabilities,
    };
  } catch (error) {
    console.error('Error identifying species:', error);
    throw new Error(`Failed to identify plant species: ${error.message}`);
  }
}
