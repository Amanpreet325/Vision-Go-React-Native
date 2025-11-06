import { Asset } from 'expo-asset';
import * as FileSystem from 'expo-file-system';
import { Detection, BoundingBox } from '../types/detection.types';
import { CLASS_NAMES, getClassPriority } from '../constants/classes';
import { calculateDirection, estimateDistance } from '../utils/distanceEstimation';

// TFLite Plugin Interface (placeholder for now)
interface TFLiteDetection {
  bbox: number[];      // [x, y, width, height]
  confidence: number;
  classId: number;
}

class TFLiteModelService {
  private modelLoaded: boolean = false;
  private modelPath: string = '';
  private model: any = null;

  /**
   * Initialize TFLite model
   */
  async initialize(): Promise<void> {
    if (this.modelLoaded) {
      console.log('Model already loaded');
      return;
    }

    try {
      console.log('Initializing TFLite Model Service...');
      
      // Load model from assets
      await this.loadModelFromAssets();
      
      // TODO: Initialize TFLite with actual library
      // For now, just mark as loaded for testing
      this.model = { loaded: true };
      
      this.modelLoaded = true;
      console.log('✅ TFLite model loaded successfully from:', this.modelPath);
    } catch (error) {
      console.error('Failed to initialize TFLite model:', error);
      throw error;
    }
  }

  /**
   * Load model file from assets to file system
   */
  private async loadModelFromAssets(): Promise<void> {
    try {
      // Load model asset
      const modelAsset = Asset.fromModule(
        require('../../assets/models/navigation_model.tflite')
      );
      
      await modelAsset.downloadAsync();
      
      if (!modelAsset.localUri) {
        throw new Error('Failed to download model asset');
      }

      // Define destination path in document directory
      const destPath = `${FileSystem.documentDirectory}navigation_model.tflite`;
      
      // Check if model already exists
      const fileInfo = await FileSystem.getInfoAsync(destPath);
      
      if (!fileInfo.exists) {
        // Copy model to file system
        await FileSystem.copyAsync({
          from: modelAsset.localUri,
          to: destPath
        });
        console.log('Model copied to:', destPath);
      } else {
        console.log('Model already exists at:', destPath);
      }

      this.modelPath = destPath;
    } catch (error) {
      console.error('Error loading model from assets:', error);
      throw error;
    }
  }

  /**
   * Run detection on an image URI
   */
  async detectFromImage(imageUri: string, confidenceThreshold: number = 0.25): Promise<Detection[]> {
    if (!this.modelLoaded || !this.model) {
      throw new Error('Model not loaded. Call initialize() first.');
    }

    try {
      const startTime = Date.now();

      // TODO: Run actual TFLite inference
      // For now, return empty detections array
      console.log('Running detection on image:', imageUri);
      
      const rawDetections: TFLiteDetection[] = [];

      // Process detections
      const detections = this.processDetections(rawDetections, confidenceThreshold);
      
      const inferenceTime = Date.now() - startTime;
      console.log(`Inference time: ${inferenceTime}ms, Detections: ${detections.length}`);

      return detections;
    } catch (error) {
      console.error('Detection error:', error);
      return [];
    }
  }

  /**
   * Process raw TFLite detections into our Detection format
   */
  private processDetections(
    rawDetections: TFLiteDetection[],
    confidenceThreshold: number
  ): Detection[] {
    const detections: Detection[] = [];

    for (const raw of rawDetections) {
      if (raw.confidence < confidenceThreshold) continue;

      // Convert bbox from [x, y, width, height] to normalized coordinates
      const [x, y, width, height] = raw.bbox;
      
      const boundingBox: BoundingBox = {
        x: Math.max(0, Math.min(1, x)),
        y: Math.max(0, Math.min(1, y)),
        width: Math.max(0, Math.min(1, width)),
        height: Math.max(0, Math.min(1, height)),
      };

      const className = CLASS_NAMES[raw.classId] || 'unknown';

      const detection: Detection = {
        classId: raw.classId,
        className,
        confidence: raw.confidence,
        boundingBox,
        priority: getClassPriority(raw.classId),
        direction: calculateDirection(boundingBox),
        distanceLevel: estimateDistance(boundingBox, className),
        estimatedDistance: this.estimateDistanceMeters(boundingBox, className),
      };

      detections.push(detection);
    }

    return detections;
  }

  /**
   * Estimate distance in meters
   */
  private estimateDistanceMeters(bbox: BoundingBox, className: string): number {
    const objectHeights: Record<string, number> = {
      'person': 1.7,
      'car': 1.5,
      'truck': 2.5,
      'bus': 3.0,
      'bicycle': 1.2,
      'motorcycle': 1.2,
      'traffic light': 3.5,
      'stop sign': 2.0,
      'descending_stairs': 2.5,
      'ascending_stairs': 2.5,
    };

    const realHeight = objectHeights[className] || 1.5;
    const distance = realHeight / (bbox.height + 0.01);
    
    return Math.min(10, Math.max(0.5, distance));
  }

  /**
   * Get model path
   */
  getModelPath(): string {
    return this.modelPath;
  }

  /**
   * Check if model is ready
   */
  isReady(): boolean {
    return this.modelLoaded;
  }

  /**
   * Cleanup resources
   */
  async dispose(): Promise<void> {
    this.model = null;
    this.modelLoaded = false;
    console.log('TFLite model disposed');
  }

  /**
   * Get model status
   */
  getStatus(): { isLoaded: boolean; modelPath: string } {
    return {
      isLoaded: this.modelLoaded,
      modelPath: this.modelPath,
    };
  }
}

export default new TFLiteModelService();
