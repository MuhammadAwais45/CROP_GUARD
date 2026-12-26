// TODO: Replace this mock with a trained plant/leaf verification model.
export async function detectPlantLeaf(_image) {
  return {isPlantLeaf: true, confidence: 0.97, mock: true};
}
