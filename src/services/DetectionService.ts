import { Detection, ProcessedDetectionGroup, Priority, CameraFrame } from '../types/detection.types';
import { comparePriority } from '../utils/priorities';
import ModelService from './ModelService';

class DetectionService {
  private previousDetections: Detection[] = [];
  private isInitialized: boolean = false;

  /**
   * Initialize the detection service and underlying model
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) return;
    
    try {
      await ModelService.initialize();
      this.isInitialized = true;
      console.log('DetectionService initialized successfully');
    } catch (error) {
      console.error('Failed to initialize DetectionService:', error);
      throw error;
    }
  }
  /**
   * Process image using ModelService and return detections
   */
  async processImage(
    imageData: CameraFrame,
    confidenceThreshold: number = 0.5
  ): Promise<Detection[]> {
    if (!this.isInitialized) {
      console.warn('DetectionService not initialized. Call initialize() first.');
      return [];
    }

    try {
      // Use ModelService to run detection
      const detections = await ModelService.detect(imageData, confidenceThreshold);
      
      // Filter and process detections
      const filtered = this.filterByConfidence(detections, confidenceThreshold);
      const deduplicated = this.deduplicateDetections(filtered);
      const priorityFiltered = this.filterByPriorityContext(deduplicated);
      
      // Update previous detections for change tracking
      this.previousDetections = priorityFiltered;
      
      return priorityFiltered;
    } catch (error) {
      console.error('Error processing image:', error);
      throw error;
    }
  }
  
  /**
   * Filter detections by confidence threshold
   */
  filterByConfidence(detections: Detection[], threshold: number): Detection[] {
    return detections.filter(d => d.confidence >= threshold);
  }

  /**
   * Group similar detections (same class, same direction, same distance)
   * This prevents "person, person, person" and instead says "3 people"
   */
  groupDetections(detections: Detection[]): ProcessedDetectionGroup[] {
    const groups = new Map<string, Detection[]>();

    // Group by class + direction + distance
    detections.forEach(detection => {
      const key = `${detection.className}_${detection.direction}_${detection.distanceLevel}`;
      
      if (!groups.has(key)) {
        groups.set(key, []);
      }
      groups.get(key)!.push(detection);
    });

    // Convert to ProcessedDetectionGroup
    const result: ProcessedDetectionGroup[] = [];
    
    groups.forEach((detectionList, key) => {
      const first = detectionList[0];
      const avgConfidence = detectionList.reduce((sum, d) => sum + d.confidence, 0) / detectionList.length;
      
      result.push({
        className: first.className,
        count: detectionList.length,
        priority: first.priority,
        direction: first.direction,
        distanceLevel: first.distanceLevel,
        averageConfidence: avgConfidence,
      });
    });

    // Sort by priority (high to low)
    return result.sort((a, b) => -comparePriority(a.priority, b.priority));
  }

  /**
   * Filter out low-priority detections if there are high-priority ones
   * This prevents cluttering audio with "chair" when there's a "car approaching"
   */
  filterByPriorityContext(detections: Detection[]): Detection[] {
    const hasHigh = detections.some(d => d.priority === Priority.HIGH);
    const hasMedium = detections.some(d => d.priority === Priority.MEDIUM);

    if (hasHigh) {
      // If high priority exists, keep high and medium only
      return detections.filter(d => d.priority !== Priority.LOW);
    }

    if (hasMedium) {
      // If medium priority exists but no high, keep medium and ignore low
      return detections.filter(d => d.priority === Priority.MEDIUM);
    }

    // No high or medium, keep all
    return detections;
  }

  /**
   * Get the most critical detection (highest priority + closest)
   */
  getMostCritical(detections: Detection[]): Detection | null {
    if (detections.length === 0) return null;

    // Sort by priority first, then by distance
    const sorted = [...detections].sort((a, b) => {
      const priorityCompare = -comparePriority(a.priority, b.priority);
      if (priorityCompare !== 0) return priorityCompare;

      // If same priority, closer objects are more critical
      const distanceOrder = { VERY_CLOSE: 0, CLOSE: 1, MODERATE: 2, FAR: 3 };
      return distanceOrder[a.distanceLevel] - distanceOrder[b.distanceLevel];
    });

    return sorted[0];
  }

  /**
   * Check if detections have changed significantly from previous frame
   * This helps avoid redundant processing
   */
  hasSignificantChange(
    current: Detection[],
    previous: Detection[],
    changeThreshold: number = 0.3
  ): boolean {
    // If count changed significantly
    if (Math.abs(current.length - previous.length) > 2) {
      return true;
    }

    // Check if class distribution changed
    const currentClasses = new Set(current.map(d => d.className));
    const previousClasses = new Set(previous.map(d => d.className));

    const newClasses = [...currentClasses].filter(c => !previousClasses.has(c));
    const removedClasses = [...previousClasses].filter(c => !currentClasses.has(c));

    // New or removed classes indicate change
    if (newClasses.length > 0 || removedClasses.length > 0) {
      return true;
    }

    return false;
  }

  /**
   * Deduplicate detections (remove very similar ones)
   * Useful when same object detected multiple times due to overlapping anchors
   */
  deduplicateDetections(detections: Detection[]): Detection[] {
    const result: Detection[] = [];

    detections.forEach(detection => {
      const isDuplicate = result.some(existing => 
        existing.className === detection.className &&
        existing.direction === detection.direction &&
        existing.distanceLevel === detection.distanceLevel &&
        Math.abs(existing.boundingBox.x - detection.boundingBox.x) < 0.1 &&
        Math.abs(existing.boundingBox.y - detection.boundingBox.y) < 0.1
      );

      if (!isDuplicate) {
        result.push(detection);
      }
    });

    return result;
  }

  /**
   * Process raw detections: filter, deduplicate, and prepare for audio feedback
   */
  processDetections(
    rawDetections: Detection[],
    confidenceThreshold: number,
    previousDetections: Detection[] = []
  ): {
    filtered: Detection[];
    grouped: ProcessedDetectionGroup[];
    mostCritical: Detection | null;
    hasChanged: boolean;
  } {
    // Step 1: Filter by confidence
    let filtered = this.filterByConfidence(rawDetections, confidenceThreshold);

    // Step 2: Deduplicate
    filtered = this.deduplicateDetections(filtered);

    // Step 3: Filter by priority context
    filtered = this.filterByPriorityContext(filtered);

    // Step 4: Group similar detections
    const grouped = this.groupDetections(filtered);

    // Step 5: Find most critical
    const mostCritical = this.getMostCritical(filtered);

    // Step 6: Check if changed
    const hasChanged = this.hasSignificantChange(filtered, previousDetections);
    
    return {
      filtered,
      grouped,
      mostCritical,
      hasChanged,
    };
  }

  /**
   * Cleanup resources
   */
  dispose(): void {
    if (this.isInitialized) {
      ModelService.dispose();
      this.isInitialized = false;
      this.previousDetections = [];
      console.log('DetectionService disposed');
    }
  }

  /**
   * Check if service is ready
   */
  isReady(): boolean {
    return this.isInitialized;
  }
}

export default new DetectionService();
