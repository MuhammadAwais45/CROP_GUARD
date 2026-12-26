/**
 * API Service - Calls Hugging Face Spaces API
 * Replaces native TFLite inference
 */

// Hugging Face Space API URL
const HF_SPACE_URL = 'https://awaisdeveloper1-plantproject.hf.space';
const API_ENDPOINT = `${HF_SPACE_URL}/api/predict`;

// Timeout for API requests (30 seconds)
const API_TIMEOUT = 30000;

/**
 * Upload image to Hugging Face API and get prediction
 * @param {object} image - Image object with uri
 * @returns {Promise<object>} Prediction result
 */
export async function analyzeImageAPI(image) {
  console.log('=== Calling Hugging Face API ===');
  console.log('Image URI:', image.uri);
  console.log('API Endpoint:', API_ENDPOINT);

  try {
    // Convert file:// URI to path
    let imagePath = image.uri;
    if (imagePath.startsWith('file://')) {
      imagePath = imagePath.substring(7);
    }

    // Create FormData
    const formData = new FormData();
    formData.append('data', {
      uri: image.uri,
      type: image.type || 'image/jpeg',
      name: image.fileName || 'photo.jpg',
    });

    console.log('Uploading image to API...');

    // Call API with timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT);

    const response = await fetch(API_ENDPOINT, {
      method: 'POST',
      body: formData,
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    console.log('API Response Status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('API Error Response:', errorText);
      throw new Error(`API returned ${response.status}: ${errorText}`);
    }

    const result = await response.json();
    console.log('API Result:', JSON.stringify(result, null, 2));

    // Transform API result to match app format
    return {
      status: result.status, // 'healthy', 'diseased', or 'error'
      cropName: result.plant_scientific || result.plant,
      cropDisplayName: result.plant,
      condition: result.disease || 'Unknown',
      confidence: result.disease_confidence || 0,
      isHealthy: result.is_healthy || false,
      plantClassification: {
        detectedPlant: result.plant,
        confidence: result.plant_confidence || 0,
        topPredictions: result.plant_predictions || [],
      },
      diseaseClassification: {
        topPredictions: result.disease_predictions || [],
      },
      message: result.message, // Error message if status === 'error'
    };

  } catch (error) {
    console.error('=== API Call Failed ===');
    console.error('Error:', error);

    if (error.name === 'AbortError') {
      throw new Error('Request timed out. Please check your internet connection and try again.');
    }

    throw new Error(`Failed to analyze image: ${error.message}`);
  }
}

/**
 * Check if API is reachable
 * @returns {Promise<boolean>} True if API is up
 */
export async function checkAPIStatus() {
  console.log('Checking API status...');
  
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    const response = await fetch(HF_SPACE_URL, {
      method: 'HEAD',
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    console.log('API Status:', response.ok ? 'Online' : 'Offline');
    return response.ok;

  } catch (error) {
    console.error('API Status Check Failed:', error.message);
    return false;
  }
}

/**
 * Get API info for debugging
 * @returns {object} API configuration
 */
export function getAPIInfo() {
  return {
    endpoint: API_ENDPOINT,
    spaceURL: HF_SPACE_URL,
    timeout: `${API_TIMEOUT / 1000}s`,
  };
}
