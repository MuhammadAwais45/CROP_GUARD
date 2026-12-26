package com.plantdocai;

import android.content.ContentResolver;
import android.content.res.AssetFileDescriptor;
import android.content.res.AssetManager;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.provider.MediaStore;
import android.util.Log;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.WritableArray;
import com.facebook.react.bridge.WritableMap;
import com.facebook.react.bridge.WritableNativeArray;
import com.facebook.react.bridge.WritableNativeMap;

import org.tensorflow.lite.Interpreter;

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.MappedByteBuffer;
import java.nio.channels.FileChannel;
import java.util.Arrays;

public class TFLiteModule extends ReactContextBaseJavaModule {
    private static final String TAG = "TFLiteModule";
    private static final int IMAGE_SIZE = 160;
    private static final int PIXEL_SIZE = 3;
    // NO NORMALIZATION - Models expect [0-255] float32 values
    
    private ReactApplicationContext reactContext;

    public TFLiteModule(ReactApplicationContext reactContext) {
        super(reactContext);
        this.reactContext = reactContext;
    }

    @Override
    public String getName() {
        return "TFLiteModule";
    }

    /**
     * Load TFLite model from assets with detailed logging
     */
    private MappedByteBuffer loadModelFile(String modelPath) throws IOException {
        Log.d(TAG, "=== Loading Model ===");
        Log.d(TAG, "Model path: " + modelPath);
        
        try {
            AssetManager assetManager = reactContext.getAssets();
            AssetFileDescriptor fileDescriptor = assetManager.openFd(modelPath);
            long fileSize = fileDescriptor.getDeclaredLength();
            Log.d(TAG, "Model file size: " + (fileSize / 1024 / 1024) + " MB");
            
            FileInputStream inputStream = new FileInputStream(fileDescriptor.getFileDescriptor());
            FileChannel fileChannel = inputStream.getChannel();
            long startOffset = fileDescriptor.getStartOffset();
            
            MappedByteBuffer buffer = fileChannel.map(FileChannel.MapMode.READ_ONLY, startOffset, fileSize);
            Log.d(TAG, "✓ Model loaded successfully");
            return buffer;
        } catch (IOException e) {
            Log.e(TAG, "✗ Failed to load model: " + modelPath, e);
            throw new IOException("Model not found in assets: " + modelPath + " - " + e.getMessage());
        }
    }
    
    /**
     * Convert various URI formats to absolute file path
     */
    private String resolveImagePath(String imagePath) {
        Log.d(TAG, "=== Resolving Image Path ===");
        Log.d(TAG, "Input path: " + imagePath);
        
        // Remove file:// prefix if present
        if (imagePath.startsWith("file://")) {
            imagePath = imagePath.substring(7);
            Log.d(TAG, "Removed file:// prefix: " + imagePath);
        }
        
        // Handle content:// URIs
        if (imagePath.startsWith("content://")) {
            try {
                Uri uri = Uri.parse(imagePath);
                imagePath = getRealPathFromURI(uri);
                Log.d(TAG, "Resolved content:// URI to: " + imagePath);
            } catch (Exception e) {
                Log.e(TAG, "Failed to resolve content:// URI", e);
            }
        }
        
        // Verify file exists
        File file = new File(imagePath);
        if (file.exists()) {
            Log.d(TAG, "✓ File exists: " + imagePath);
            Log.d(TAG, "File size: " + (file.length() / 1024) + " KB");
        } else {
            Log.e(TAG, "✗ File does not exist: " + imagePath);
        }
        
        return imagePath;
    }
    
    /**
     * Get real file path from content:// URI
     */
    private String getRealPathFromURI(Uri contentUri) {
        String[] proj = {MediaStore.Images.Media.DATA};
        Cursor cursor = reactContext.getContentResolver().query(contentUri, proj, null, null, null);
        if (cursor == null) {
            return contentUri.getPath();
        }
        int column_index = cursor.getColumnIndexOrThrow(MediaStore.Images.Media.DATA);
        cursor.moveToFirst();
        String path = cursor.getString(column_index);
        cursor.close();
        return path;
    }

    /**
     * Load and preprocess image - matches Python preprocessing exactly
     * Python: image_array = np.asarray(image, dtype=np.float32)
     *         image_array = tf.image.resize(image_array, (160, 160))
     * NO normalization - models expect [0-255] float32 values
     */
    private ByteBuffer preprocessImage(String imagePath) throws IOException {
        Log.d(TAG, "=== Preprocessing Image ===");
        
        // Resolve path (handle file://, content://, etc.)
        String resolvedPath = resolveImagePath(imagePath);
        
        // Load bitmap
        BitmapFactory.Options options = new BitmapFactory.Options();
        options.inPreferredConfig = Bitmap.Config.ARGB_8888;
        Bitmap bitmap = BitmapFactory.decodeFile(resolvedPath, options);
        
        if (bitmap == null) {
            throw new IOException("Failed to decode image: " + resolvedPath);
        }
        
        Log.d(TAG, "Original image: " + bitmap.getWidth() + "x" + bitmap.getHeight());
        
        // Resize to 160x160 (matching Python tf.image.resize)
        Bitmap scaledBitmap = Bitmap.createScaledBitmap(bitmap, IMAGE_SIZE, IMAGE_SIZE, true);
        Log.d(TAG, "Scaled to: " + IMAGE_SIZE + "x" + IMAGE_SIZE);
        
        // Allocate buffer for input (NHWC format: [1, 160, 160, 3])
        ByteBuffer byteBuffer = ByteBuffer.allocateDirect(4 * IMAGE_SIZE * IMAGE_SIZE * PIXEL_SIZE);
        byteBuffer.order(ByteOrder.nativeOrder());
        
        // Extract pixels
        int[] intValues = new int[IMAGE_SIZE * IMAGE_SIZE];
        scaledBitmap.getPixels(intValues, 0, scaledBitmap.getWidth(), 0, 0, 
                              scaledBitmap.getWidth(), scaledBitmap.getHeight());
        
        // Convert to float32 RGB values [0-255] - NO normalization
        int pixel = 0;
        float[] firstPixels = new float[9]; // Log first 3 pixels (RGB)
        for (int i = 0; i < IMAGE_SIZE; ++i) {
            for (int j = 0; j < IMAGE_SIZE; ++j) {
                final int val = intValues[pixel];
                float r = (float)((val >> 16) & 0xFF);
                float g = (float)((val >> 8) & 0xFF);
                float b = (float)(val & 0xFF);
                
                // Store first few pixel values for debugging
                if (pixel < 3) {
                    firstPixels[pixel * 3] = r;
                    firstPixels[pixel * 3 + 1] = g;
                    firstPixels[pixel * 3 + 2] = b;
                }
                
                byteBuffer.putFloat(r);
                byteBuffer.putFloat(g);
                byteBuffer.putFloat(b);
                pixel++;
            }
        }
        
        Log.d(TAG, "First pixel RGB: [" + firstPixels[0] + ", " + firstPixels[1] + ", " + firstPixels[2] + "]");
        Log.d(TAG, "Preprocessing complete - buffer size: " + byteBuffer.capacity() + " bytes");
        
        // Clean up
        bitmap.recycle();
        scaledBitmap.recycle();
        
        return byteBuffer;
    }

    /**
     * Run TFLite inference with comprehensive logging
     * @param imagePath - Path to image file
     * @param modelPath - Path to .tflite model in assets
     * @param promise - React Native promise
     */
    @ReactMethod
    public void runInference(String imagePath, String modelPath, Promise promise) {
        Log.d(TAG, "");
        Log.d(TAG, "========================================");
        Log.d(TAG, "=== STARTING INFERENCE ===");
        Log.d(TAG, "========================================");
        
        try {
            // Step 1: Load model
            Log.d(TAG, "Step 1: Loading model...");
            MappedByteBuffer tfliteModel = loadModelFile(modelPath);
            
            Interpreter.Options options = new Interpreter.Options();
            options.setNumThreads(4);
            Interpreter interpreter = new Interpreter(tfliteModel, options);
            Log.d(TAG, "✓ Interpreter created with 4 threads");
            
            // Step 2: Get model info
            Log.d(TAG, "Step 2: Getting model info...");
            int[] inputShape = interpreter.getInputTensor(0).shape();
            int[] outputShape = interpreter.getOutputTensor(0).shape();
            int numClasses = outputShape[1];
            
            Log.d(TAG, "Input shape: " + Arrays.toString(inputShape));
            Log.d(TAG, "Output shape: " + Arrays.toString(outputShape));
            Log.d(TAG, "Number of classes: " + numClasses);
            
            // Step 3: Preprocess image
            Log.d(TAG, "Step 3: Preprocessing image...");
            ByteBuffer inputBuffer = preprocessImage(imagePath);
            Log.d(TAG, "✓ Input buffer prepared: " + inputBuffer.capacity() + " bytes");
            
            // Step 4: Allocate output
            Log.d(TAG, "Step 4: Allocating output buffer...");
            float[][] output = new float[1][numClasses];
            
            // Step 5: Run inference
            Log.d(TAG, "Step 5: Running inference...");
            long startTime = System.currentTimeMillis();
            interpreter.run(inputBuffer, output);
            long inferenceTime = System.currentTimeMillis() - startTime;
            Log.d(TAG, "✓ Inference completed in " + inferenceTime + " ms");
            
            // Step 6: Process results
            Log.d(TAG, "Step 6: Processing results...");
            float[] scores = output[0];
            
            // Log top 3 predictions
            float[] scoresCopy = Arrays.copyOf(scores, scores.length);
            Arrays.sort(scoresCopy);
            float top1 = scoresCopy[scoresCopy.length - 1];
            float top2 = scoresCopy[scoresCopy.length - 2];
            float top3 = scoresCopy[scoresCopy.length - 3];
            Log.d(TAG, "Top 3 scores: " + top1 + ", " + top2 + ", " + top3);
            
            // Convert to WritableArray for React Native
            WritableArray result = new WritableNativeArray();
            for (int i = 0; i < numClasses; i++) {
                result.pushDouble((double) scores[i]);
            }
            
            // Cleanup
            interpreter.close();
            
            Log.d(TAG, "========================================");
            Log.d(TAG, "=== INFERENCE SUCCESS ===");
            Log.d(TAG, "========================================");
            Log.d(TAG, "");
            
            promise.resolve(result);
            
        } catch (Exception e) {
            Log.e(TAG, "========================================");
            Log.e(TAG, "=== INFERENCE FAILED ===");
            Log.e(TAG, "Error: " + e.getMessage(), e);
            Log.e(TAG, "========================================");
            promise.reject("INFERENCE_ERROR", "Failed to run inference: " + e.getMessage(), e);
        }
    }
    
    /**
     * Test model loading and basic inference
     */
    @ReactMethod
    public void testModel(String modelPath, Promise promise) {
        Log.d(TAG, "");
        Log.d(TAG, "========================================");
        Log.d(TAG, "=== TESTING MODEL ===");
        Log.d(TAG, "========================================");
        
        try {
            // Load model
            MappedByteBuffer tfliteModel = loadModelFile(modelPath);
            Interpreter interpreter = new Interpreter(tfliteModel);
            
            // Get shapes
            int[] inputShape = interpreter.getInputTensor(0).shape();
            int[] outputShape = interpreter.getOutputTensor(0).shape();
            
            Log.d(TAG, "Input shape: " + Arrays.toString(inputShape));
            Log.d(TAG, "Output shape: " + Arrays.toString(outputShape));
            
            // Create dummy input (all pixels = 128.0)
            ByteBuffer inputBuffer = ByteBuffer.allocateDirect(4 * IMAGE_SIZE * IMAGE_SIZE * PIXEL_SIZE);
            inputBuffer.order(ByteOrder.nativeOrder());
            for (int i = 0; i < IMAGE_SIZE * IMAGE_SIZE * PIXEL_SIZE; i++) {
                inputBuffer.putFloat(128.0f);
            }
            
            // Run test inference
            float[][] output = new float[1][outputShape[1]];
            interpreter.run(inputBuffer, output);
            
            // Create result
            WritableMap result = new WritableNativeMap();
            result.putBoolean("success", true);
            result.putString("modelPath", modelPath);
            result.putString("inputShape", Arrays.toString(inputShape));
            result.putString("outputShape", Arrays.toString(outputShape));
            result.putInt("numClasses", outputShape[1]);
            result.putDouble("inferenceTime", 0);
            
            interpreter.close();
            
            Log.d(TAG, "✓ Model test passed: " + outputShape[1] + " classes");
            Log.d(TAG, "========================================");
            
            promise.resolve(result);
            
        } catch (Exception e) {
            Log.e(TAG, "✗ Model test failed: " + e.getMessage(), e);
            Log.e(TAG, "========================================");
            
            WritableMap result = new WritableNativeMap();
            result.putBoolean("success", false);
            result.putString("error", e.getMessage());
            result.putString("modelPath", modelPath);
            
            promise.resolve(result);
        }
    }
    
    /**
     * Get diagnostic info
     */
    @ReactMethod
    public void getDiagnostics(Promise promise) {
        try {
            WritableMap diagnostics = new WritableNativeMap();
            
            // Check if assets exist
            AssetManager assets = reactContext.getAssets();
            boolean plantModelExists = false;
            try {
                assets.openFd("models/plant_name_classifier/mobilenetv2.tflite");
                plantModelExists = true;
            } catch (IOException e) {
                diagnostics.putString("plantModelError", e.getMessage());
            }
            
            diagnostics.putBoolean("plantModelExists", plantModelExists);
            diagnostics.putString("imageSize", IMAGE_SIZE + "x" + IMAGE_SIZE);
            diagnostics.putString("expectedInputShape", "[1, 160, 160, 3]");
            diagnostics.putString("preprocessing", "RGB [0-255] float32, no normalization");
            
            promise.resolve(diagnostics);
            
        } catch (Exception e) {
            promise.reject("DIAGNOSTICS_ERROR", e.getMessage(), e);
        }
    }
}
