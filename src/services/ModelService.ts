import { Detection, BoundingBox, CameraFrame } from '../types/detection.types';
import { CLASS_NAMES, MODEL_CONFIG, getClassPriority, NAVIGATION_RELEVANT_CLASSES } from '../constants/classes';
import { calculateDirection, estimateDistance } from '../utils/distanceEstimation';
import { Asset } from 'expo-asset';
import * as FileSystem from 'expo-file-system';
import { InferenceSession, Tensor } from 'onnxruntime-react-native';
import { Buffer } from 'buffer';
import { decode as decodeJpeg } from 'jpeg-js';

class ModelService {
  private model: InferenceSession | null = null;
  private modelPath: string | null = null;
  private isInitialized: boolean = false;
  private isLoading: boolean = false;
  private useMockInference: boolean = false;
  // Letterbox metadata and last output dims for correct post-processing
  private lastLetterbox = { scale: 1, padX: 0, padY: 0, inputSize: MODEL_CONFIG.INPUT_SIZE };
  private lastOutputDims: number[] | null = null;

  async initialize(): Promise<void> {
    if (this.isInitialized || this.isLoading) {
      console.log('✅ Model already initialized or loading...');
      return;
    }

    try {
      this.isLoading = true;
      console.log('🔄 Loading ONNX model from assets...');

      // Change the file extension from .tflite to .onnx
      const modelAsset = Asset.fromModule(
        require('../../assets/models/navigation_model.onnx')
      );
      
      await modelAsset.downloadAsync();
      
      if (!modelAsset.localUri) {
        throw new Error('Failed to get local model URI');
      }

      this.modelPath = modelAsset.localUri;
      console.log('✅ Model file path:', this.modelPath);
      
      try {
        console.log('🔧 Loading ONNX model...');
        
        // Create ONNX inference session
        this.model = await InferenceSession.create(this.modelPath);
        
        console.log('✅ ONNX model loaded successfully!');
        console.log('📊 Input names:', this.model.inputNames);
        console.log('📊 Output names:', this.model.outputNames);
        
        this.useMockInference = false;
        
      } catch (onnxError) {
        console.warn('⚠️ ONNX loading failed:', onnxError);
        console.warn('⚠️ Falling back to MOCK inference mode');
        this.useMockInference = true;
        this.model = null;
      }
      
      this.isInitialized = true;
      console.log(`📊 Model ready (${this.useMockInference ? 'MOCK' : 'ONNX'} inference mode)`);
      
    } catch (error) {
      console.error('❌ Failed to initialize model:', error);
      this.isInitialized = false;
      throw new Error(`Model initialization failed: ${error}`);
    } finally {
      this.isLoading = false;
    }
  }

  private async preprocessImage(imageData: CameraFrame): Promise<Float32Array> {
    try {
      console.log('📸 Preprocessing (jpeg-js + letterbox)');
      const inputSize = MODEL_CONFIG.INPUT_SIZE; // 640
      const channels = 3;
      const totalSize = channels * inputSize * inputSize;
      const preprocessed = new Float32Array(totalSize);

      // 1) Obtain base64 JPEG string
      let base64: string | undefined = (imageData as any).base64;
      if (!base64) {
        const uri = (imageData as any).uri;
        if (!uri) throw new Error('No uri or base64 on imageData');
        base64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
      }

      // 2) Decode JPEG -> RGBA
      const buf = Buffer.from(base64, 'base64');
      const decoded = decodeJpeg(buf, { useTArray: true });
      const srcW = decoded.width;
      const srcH = decoded.height;
      const srcRGBA = decoded.data as Uint8Array; // RGBA

      // 3) Letterbox compute
      const scale = Math.min(inputSize / srcW, inputSize / srcH);
      const dstW = Math.max(1, Math.round(srcW * scale));
      const dstH = Math.max(1, Math.round(srcH * scale));
      const padX = Math.floor((inputSize - dstW) / 2);
      const padY = Math.floor((inputSize - dstH) / 2);

      // 4) Resize with nearest-neighbor
      const resizedRGBA = this.resizeNearestRGBA(srcRGBA, srcW, srcH, dstW, dstH);

      // 5) Fill background with 114/255 (YOLO convention)
      preprocessed.fill(114 / 255);
      const stride = inputSize * inputSize;
      for (let y = 0; y < dstH; y++) {
        for (let x = 0; x < dstW; x++) {
          const sIdx = (y * dstW + x) * 4;
          const r = resizedRGBA[sIdx + 0] / 255;
          const g = resizedRGBA[sIdx + 1] / 255;
          const b = resizedRGBA[sIdx + 2] / 255;
          const dx = x + padX;
          const dy = y + padY;
          const dIdx = dy * inputSize + dx;
          preprocessed[0 * stride + dIdx] = r;
          preprocessed[1 * stride + dIdx] = g;
          preprocessed[2 * stride + dIdx] = b;
        }
      }

      // Save meta for postprocess
      this.lastLetterbox = { scale, padX, padY, inputSize };

      console.log(`✅ Preprocess ok: src ${srcW}x${srcH} -> ${inputSize}x${inputSize}, scale=${scale.toFixed(3)}, padX=${padX}, padY=${padY}`);
      return preprocessed;
    } catch (error) {
      console.error('❌ Preprocessing failed:', error);
      throw error;
    }
  }

  // Nearest-neighbor RGBA resize helper
  private resizeNearestRGBA(src: Uint8Array, sw: number, sh: number, dw: number, dh: number): Uint8Array {
    const dst = new Uint8Array(dw * dh * 4);
    for (let y = 0; y < dh; y++) {
      const sy = Math.min(sh - 1, Math.floor((y + 0.5) * (sh / dh)));
      for (let x = 0; x < dw; x++) {
        const sx = Math.min(sw - 1, Math.floor((x + 0.5) * (sw / dw)));
        const sIdx = (sy * sw + sx) * 4;
        const dIdx = (y * dw + x) * 4;
        dst[dIdx + 0] = src[sIdx + 0];
        dst[dIdx + 1] = src[sIdx + 1];
        dst[dIdx + 2] = src[sIdx + 2];
        dst[dIdx + 3] = 255;
      }
    }
    return dst;
  }
  
  /**
   * Helper: Find JPEG data start in Buffer
   */
  private findJPEGDataStart(buffer: Buffer): number {
    // JPEG marker: 0xFF 0xDA (Start of Scan)
    for (let i = 0; i < buffer.length - 1; i++) {
      if (buffer[i] === 0xFF && buffer[i + 1] === 0xDA) {
        return i + 2;
      }
    }
    return 100; // Default offset if marker not found
  }

  private async runInference(input: Float32Array): Promise<Float32Array> {
    // MOCK INFERENCE FALLBACK
    if (this.useMockInference || !this.model) {
      console.log('⚠️ Using MOCK inference (ONNX not available)');
      const outputSize = 88 * 8400;
      const mockOutput = new Float32Array(outputSize);
      mockOutput.fill(0.01); // Low confidence = no detections
      console.log('✅ Mock inference complete (returns 0 detections)');
      return mockOutput;
    }

    console.log('🔮 Running ONNX inference...');
    console.log('📊 Input data size:', input.length);
    
    try {
      // Create input tensor for ONNX
      // Shape: [batch_size, channels, height, width] = [1, 3, 640, 640]
      const inputTensor = new Tensor('float32', input, [1, 3, 640, 640]);
      
      // Get the input name from the model
      const inputName = this.model.inputNames[0]; // Usually 'images' for YOLO
      
      // Run inference
      const feeds: Record<string, Tensor> = {};
      feeds[inputName] = inputTensor;
      
      const results = await this.model.run(feeds);
      
  // Get output tensor (usually named 'output0' or 'output')
      const outputName = this.model.outputNames[0];
      const outputTensor = results[outputName];
      
      console.log('✅ ONNX inference complete');
  console.log('📊 Output shape:', outputTensor.dims);
  this.lastOutputDims = Array.from(outputTensor.dims);
      console.log('📊 Output data size:', outputTensor.data.length);
      
      return outputTensor.data as Float32Array;
      
    } catch (inferenceError) {
      console.error('❌ ONNX inference failed:', inferenceError);
      console.warn('⚠️ Falling back to mock inference');
      
      const outputSize = 88 * 8400;
      return new Float32Array(outputSize).fill(0.01);
    }
  }

  private postprocessOutput(
    output: Float32Array,
    confidenceThreshold: number,
    frameWidth: number,
    frameHeight: number
  ): Detection[] {
    const detections: Detection[] = [];

    // Determine layout
    let dims = this.lastOutputDims;
    let channelsGuess = 88; // default (4 + 1 + 83)
    let numPredictions = 8400;
    if (dims && dims.length === 3) {
      const a = dims[1];
      const b = dims[2];
      // YOLOv8 typical: [1, C, N] or [1, N, C]
      if (a > b) {
        channelsGuess = a; numPredictions = b;
      } else {
        channelsGuess = b; numPredictions = a;
      }
    }
    const numClasses = channelsGuess - 5; // 4 box + 1 obj + classes

    const getVal = (i: number, ch: number): number => {
      if (!dims || dims.length !== 3) return output[i * channelsGuess + ch];
      const a = dims[1];
      const b = dims[2];
      // [1, C, N]
      if (a === channelsGuess && b === numPredictions) {
        return output[ch * numPredictions + i];
      }
      // [1, N, C]
      return output[i * channelsGuess + ch];
    };

    const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));
    const { scale, padX, padY, inputSize } = this.lastLetterbox;

    console.log('🔍 Post-processing with sigmoid+obj, letterbox undo. thr=', confidenceThreshold);

    for (let i = 0; i < numPredictions; i++) {
      const cx = getVal(i, 0);
      const cy = getVal(i, 1);
      const w = getVal(i, 2);
      const h = getVal(i, 3);
      const obj = sigmoid(getVal(i, 4));

      let bestScore = 0;
      let bestId = -1;
      for (let c = 0; c < numClasses; c++) {
        const cls = sigmoid(getVal(i, 5 + c));
        const score = cls * obj;
        if (score > bestScore) { bestScore = score; bestId = c; }
      }
      if (bestId < 0 || bestScore < confidenceThreshold) continue;
      if (!NAVIGATION_RELEVANT_CLASSES.has(bestId)) continue;

      // Convert from center xywh (input space) to top-left
      const bx = cx - w / 2;
      const by = cy - h / 2;

      // Undo letterbox back to original frame pixels
      const xNoPad = (bx - padX) / scale;
      const yNoPad = (by - padY) / scale;
      const wNoPad = w / scale;
      const hNoPad = h / scale;

      // Normalize to [0,1] relative to frame
      const nx = Math.max(0, Math.min(1, xNoPad / frameWidth));
      const ny = Math.max(0, Math.min(1, yNoPad / frameHeight));
      const nw = Math.max(0, Math.min(1, wNoPad / frameWidth));
      const nh = Math.max(0, Math.min(1, hNoPad / frameHeight));

      const boundingBox: BoundingBox = { x: nx, y: ny, width: nw, height: nh };
      const className = CLASS_NAMES[bestId] || 'unknown';

      detections.push({
        classId: bestId,
        className,
        confidence: bestScore,
        boundingBox,
        priority: getClassPriority(bestId),
        direction: calculateDirection(boundingBox),
        distanceLevel: estimateDistance(boundingBox, className),
        estimatedDistance: this.estimateDistanceMeters(boundingBox, className),
      });
    }

    console.log(`🎯 Found ${detections.length} raw detections`);
    const finalDetections = this.applyNMS(detections, MODEL_CONFIG.IOU_THRESHOLD);
    console.log(`✅ After NMS: ${finalDetections.length} detections`);
    return finalDetections;
  }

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
    };

    const realHeight = objectHeights[className] || 1.5;
    const distance = realHeight / (bbox.height + 0.01);
    
    return Math.min(10, Math.max(0.5, distance));
  }

  private applyNMS(detections: Detection[], iouThreshold: number): Detection[] {
    const sorted = [...detections].sort((a, b) => b.confidence - a.confidence);
    const keep: Detection[] = [];

    while (sorted.length > 0) {
      const current = sorted.shift()!;
      keep.push(current);

      for (let i = sorted.length - 1; i >= 0; i--) {
        const iou = this.calculateIoU(current.boundingBox, sorted[i].boundingBox);
        if (iou > iouThreshold && current.classId === sorted[i].classId) {
          sorted.splice(i, 1);
        }
      }
    }

    return keep;
  }

  private calculateIoU(box1: BoundingBox, box2: BoundingBox): number {
    const x1 = Math.max(box1.x, box2.x);
    const y1 = Math.max(box1.y, box2.y);
    const x2 = Math.min(box1.x + box1.width, box2.x + box2.width);
    const y2 = Math.min(box1.y + box1.height, box2.y + box2.height);

    const intersection = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
    const area1 = box1.width * box1.height;
    const area2 = box2.width * box2.height;
    const union = area1 + area2 - intersection;

    return intersection / union;
  }

  async detect(
    imageData: CameraFrame,
    confidenceThreshold: number = MODEL_CONFIG.CONFIDENCE_THRESHOLD
  ): Promise<Detection[]> {
    if (!this.isInitialized || !this.modelPath) {
      throw new Error('Model not initialized. Call initialize() first.');
    }

    try {
      const startTime = Date.now();
      console.log('🚀 Starting detection pipeline...');
      
      // ✅ DEBUG: Check what image data we received
      console.log('🔍 DEBUG - Received imageData:', {
        hasUri: !!(imageData as any).uri,
        hasBase64: !!(imageData as any).base64,
        hasData: !!imageData.data,
        width: imageData.width,
        height: imageData.height,
        base64Length: (imageData as any).base64?.length || 0,
      });
      
      // ❌ CHECK: If no valid data, return empty
      if (!(imageData as any).uri && !(imageData as any).base64 && !imageData.data) {
        console.error('❌ NO VALID IMAGE DATA! Camera is not providing frames!');
        return [];
      }

      const inputData = await this.preprocessImage(imageData);
      const outputData = await this.runInference(inputData);
      const detections = this.postprocessOutput(
        outputData,
        confidenceThreshold,
        imageData.width,
        imageData.height
      );

      const inferenceTime = Date.now() - startTime;
      console.log(`✅ Detection complete: ${inferenceTime}ms, ${detections.length} objects found`);

      return detections;
    } catch (error) {
      console.error('❌ Detection failed:', error);
      return [];
    }
  }

  dispose(): void {
    if (this.model) {
      try {
        // ONNX sessions don't have a dispose method, just set to null
        this.model = null;
      } catch (error) {
        console.warn('Model dispose warning:', error);
      }
    }
    if (this.modelPath) {
      this.modelPath = null;
      this.isInitialized = false;
      console.log('✅ Model disposed');
    }
  }

  getStatus(): { isInitialized: boolean; isLoading: boolean } {
    return {
      isInitialized: this.isInitialized,
      isLoading: this.isLoading,
    };
  }
}

export default new ModelService();