import {Image} from 'react-native';

export function getImageExtension(fileName = '') {
  const parts = fileName.split('.');
  return parts.length > 1 ? parts.pop().toLowerCase() : '';
}

/**
 * Decode image from URI to raw pixel data
 * @param {string} imageUri - Image URI (file://, data:, or http://)
 * @returns {Promise<{data: Uint8Array, width: number, height: number}>}
 */
export async function decodeImageFromBase64(imageUri) {
  return new Promise((resolve, reject) => {
    Image.getSize(
      imageUri,
      (width, height) => {
        // For React Native, we'll need to use a canvas or native module
        // This is a simplified version - you may need react-native-canvas or similar
        // For now, we'll return a placeholder that should be replaced with actual implementation
        
        // TODO: Implement actual image decoding using react-native-canvas or native bridge
        // This requires platform-specific implementation
        
        reject(new Error('Image decoding requires platform-specific implementation. Use react-native-canvas or native module.'));
      },
      error => reject(error)
    );
  });
}

/**
 * Convert image URI to base64 data URL
 * @param {string} uri - Image URI
 * @returns {Promise<string>} - Base64 data URL
 */
export async function imageToBase64(uri) {
  const response = await fetch(uri);
  const blob = await response.blob();
  
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}
