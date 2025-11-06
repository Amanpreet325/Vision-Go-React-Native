import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Dimensions, Text, TouchableOpacity } from 'react-native';
import { Camera, CameraType } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import * as FileSystem from 'expo-file-system';
import DetectionService from '../../services/DetectionService';
import AudioService from '../../services/AudioService';
import { Detection } from '../../types/detection.types';
import DetectionOverlay from './DetectionOverlay';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface CameraViewProps {
  onDetections: (detections: Detection[]) => void;
  isActive: boolean;
  detectionFPS: number;
  confidenceThreshold: number;
}

export const CameraView: React.FC<CameraViewProps> = ({
  onDetections,
  isActive,
  detectionFPS,
  confidenceThreshold,
}) => {
  const cameraRef = useRef<Camera>(null);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [isModelReady, setIsModelReady] = useState(false);
  const [modelStatus, setModelStatus] = useState('Initializing...');
  const [detections, setDetections] = useState<Detection[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [fps, setFps] = useState(0);
  const processingInterval = useRef<NodeJS.Timeout | null>(null);
  const frameCount = useRef(0);
  const lastFpsUpdate = useRef(Date.now());

  // Request camera permission
  useEffect(() => {
    (async () => {
      const { status } = await Camera.requestCameraPermissionsAsync();
      setHasPermission(status === 'granted');
    })();
  }, []);

  // Initialize DetectionService
  useEffect(() => {
    const initModel = async () => {
      try {
        setModelStatus('Initializing detection service...');
        console.log('🔄 Initializing DetectionService...');
        
        await DetectionService.initialize();
        
        if (DetectionService.isReady()) {
          setIsModelReady(true);
          setModelStatus('✅ Model ready');
          console.log('✅ DetectionService initialized successfully');
        } else {
          setIsModelReady(false);
          setModelStatus('⚠️ Model not loaded');
          console.warn('⚠️ DetectionService initialized but model not ready');
        }
      } catch (error) {
        console.error('❌ Failed to initialize DetectionService:', error);
        setIsModelReady(false);
        setModelStatus('❌ Initialization failed');
      }
    };

    initModel();

    return () => {
      console.log('🧹 Cleaning up DetectionService...');
      DetectionService.dispose();
    };
  }, []);

  // Start/stop detection
  useEffect(() => {
    if (isActive && isModelReady) {
      startDetection();
    } else {
      stopDetection();
    }

    return () => stopDetection();
  }, [isActive, isModelReady, detectionFPS]);

  const startDetection = () => {
    if (processingInterval.current) return;

    const intervalMs = 1000 / detectionFPS;
    console.log(`🎬 Starting detection at ${detectionFPS} FPS (${intervalMs}ms interval)`);
    
    frameCount.current = 0;
    lastFpsUpdate.current = Date.now();
    
    processingInterval.current = setInterval(async () => {
      await captureAndDetect();
    }, intervalMs);
  };

  const stopDetection = () => {
    if (processingInterval.current) {
      clearInterval(processingInterval.current);
      processingInterval.current = null;
      setFps(0);
      console.log('⏸️ Detection stopped');
    }
  };

  const captureAndDetect = async () => {
    if (!cameraRef.current || isProcessing || !isActive || !isModelReady) return;

    try {
      setIsProcessing(true);
      const startTime = Date.now();

      // Capture photo
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.5,
        base64: true, // ✅ Enable base64 for image data
        skipProcessing: true,
      });

      console.log('📸 Image captured:', photo.uri);

      // Read image file and convert to required format
      // ModelService.detect expects CameraFrame with Uint8Array data
      const imageBase64 = photo.base64 || await FileSystem.readAsStringAsync(photo.uri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      // For now, we'll use a simplified approach - pass the URI
      // and let DetectionService handle the conversion
      // TODO: Implement proper image-to-tensor conversion
      const imageData = {
        width: photo.width || 640,
        height: photo.height || 640,
        uri: photo.uri,
        base64: imageBase64,
      } as any; // Temporary type assertion until we implement proper conversion

      // Run detection
      const newDetections = await DetectionService.processImage(
        imageData,
        confidenceThreshold
      );
      
      const processingTime = Date.now() - startTime;
      
      // Update FPS
      frameCount.current++;
      const timeSinceLastUpdate = Date.now() - lastFpsUpdate.current;
      if (timeSinceLastUpdate >= 1000) {
        setFps(Math.round((frameCount.current / timeSinceLastUpdate) * 1000));
        frameCount.current = 0;
        lastFpsUpdate.current = Date.now();
      }

      console.log(`✅ Detection complete: ${newDetections.length} objects found in ${processingTime}ms`);
      
      setDetections(newDetections);
      onDetections(newDetections);

      // Audio announcement
      if (newDetections.length > 0) {
        try {
          await AudioService.announceDetections(newDetections);
        } catch (audioError) {
          console.warn('⚠️ Audio announcement failed:', audioError);
        }
        
        // Haptic feedback
        const hasHighPriority = newDetections.some(d => 
          ['descending_stairs', 'ascending_stairs', 'car', 'truck', 'bus', 'motorcycle'].includes(d.className)
        );
        
        if (hasHighPriority) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        } else {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
      }
    } catch (error) {
      console.error('❌ Error during detection:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  // ...existing permission handling code...

  return (
    <View style={styles.container}>
      <Camera
        ref={cameraRef}
        style={styles.camera}
        type={CameraType.back}
        ratio="16:9"
      >
        <DetectionOverlay 
          detections={detections}
        />
        
        {/* Status Indicators */}
        <View style={styles.statusBar}>
          <View style={[
            styles.statusBadge,
            { backgroundColor: isModelReady ? '#4CAF50' : '#FF9800' }
          ]}>
            <Text style={styles.statusText}>{modelStatus}</Text>
          </View>
          
          {isActive && isModelReady && (
            <View style={styles.fpsBadge}>
              <Text style={styles.fpsText}>{fps} FPS</Text>
            </View>
          )}
        </View>
        
        {/* Processing Indicator */}
        {isProcessing && isModelReady && (
          <View style={styles.processingIndicator}>
            <Text style={styles.processingText}>🔍 Detecting...</Text>
          </View>
        )}
        
        {/* Detection Count */}
        {detections.length > 0 && (
          <View style={styles.detectionCount}>
            <Text style={styles.detectionCountText}>
              {detections.length} object{detections.length > 1 ? 's' : ''} detected
            </Text>
          </View>
        )}
      </Camera>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  camera: {
    flex: 1,
    width: '100%',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  messageText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  button: {
    backgroundColor: '#2196F3',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  statusBar: {
    position: 'absolute',
    top: 20,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  fpsBadge: {
    backgroundColor: 'rgba(33, 150, 243, 0.9)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  fpsText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  processingIndicator: {
    position: 'absolute',
    top: 60,
    right: 20,
    backgroundColor: 'rgba(156, 39, 176, 0.9)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  processingText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  detectionCount: {
    position: 'absolute',
    bottom: 100,
    alignSelf: 'center',
    backgroundColor: 'rgba(76, 175, 80, 0.9)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  detectionCountText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default CameraView;
