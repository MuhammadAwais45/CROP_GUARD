import {CROPS} from '../constants/crops';
import appleModel from './crops/apple';
import cherryModel from './crops/cherry';
import cornModel from './crops/corn';
import grapeModel from './crops/grape';
import peachModel from './crops/peach';
import pepperModel from './crops/pepper';
import potatoModel from './crops/potato';
import strawberryModel from './crops/strawberry';
import tomatoModel from './crops/tomato';

// Registry of all trained crop disease models
// Only includes crops with actual trained models
export const MODEL_REGISTRY = {
  apple: appleModel,
  cherry: cherryModel,
  corn: cornModel,
  grape: grapeModel,
  peach: peachModel,
  pepper: pepperModel,
  potato: potatoModel,
  strawberry: strawberryModel,
  tomato: tomatoModel,
};

export function getCropModel(cropId) {
  if (!CROPS.some(crop => crop.id === cropId)) {
    console.warn(`Crop ${cropId} is not supported`);
    return null;
  }
  
  const model = MODEL_REGISTRY[cropId];
  if (!model) {
    console.error(`No disease model found for crop: ${cropId}`);
    return null;
  }
  
  return model;
}
