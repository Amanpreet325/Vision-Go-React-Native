import { BoundingBox, Direction, DistanceLevel } from '../types/detection.types';

/**
 * Calculate the direction of an object based on its position in the frame
 * LEFT: x + width/2 < 0.33
 * CENTER: 0.33 <= x + width/2 <= 0.67
 * RIGHT: x + width/2 > 0.67
 */
export function calculateDirection(bbox: BoundingBox): Direction {
  const centerX = bbox.x + bbox.width / 2;
  
  if (centerX < 0.33) {
    return Direction.LEFT;
  } else if (centerX > 0.67) {
    return Direction.RIGHT;
  } else {
    return Direction.CENTER;
  }
}

/**
 * Estimate distance level based on bounding box size
 * Larger bbox = closer object
 * This is a heuristic approach - calibrate based on real-world testing
 */
export function estimateDistance(bbox: BoundingBox, className: string): DistanceLevel {
  // Use area as a proxy for distance
  const area = bbox.width * bbox.height;
  
  // Special handling for stairs and crossings (usually on ground, use height more)
  if (className.includes('stairs') || className.includes('crossing')) {
    if (bbox.height > 0.4) return DistanceLevel.VERY_CLOSE;
    if (bbox.height > 0.25) return DistanceLevel.CLOSE;
    if (bbox.height > 0.15) return DistanceLevel.MODERATE;
    return DistanceLevel.FAR;
  }
  
  // For vehicles and people
  if (area > 0.3) {
    return DistanceLevel.VERY_CLOSE;  // < 1.5m
  } else if (area > 0.15) {
    return DistanceLevel.CLOSE;        // 1.5m - 3m
  } else if (area > 0.05) {
    return DistanceLevel.MODERATE;     // 3m - 5m
  } else {
    return DistanceLevel.FAR;          // > 5m
  }
}

/**
 * Calculate relative size change for distance tracking
 * Returns percentage change (-1 to 1, where positive means getting closer)
 */
export function calculateSizeChange(
  previousBbox: BoundingBox,
  currentBbox: BoundingBox
): number {
  const previousArea = previousBbox.width * previousBbox.height;
  const currentArea = currentBbox.width * currentBbox.height;
  
  if (previousArea === 0) return 0;
  
  return (currentArea - previousArea) / previousArea;
}

/**
 * Check if object is moving (based on position change)
 */
export function isMoving(
  previousBbox: BoundingBox,
  currentBbox: BoundingBox,
  threshold: number = 0.05
): boolean {
  const prevCenterX = previousBbox.x + previousBbox.width / 2;
  const prevCenterY = previousBbox.y + previousBbox.height / 2;
  const currCenterX = currentBbox.x + currentBbox.width / 2;
  const currCenterY = currentBbox.y + currentBbox.height / 2;
  
  const dx = Math.abs(currCenterX - prevCenterX);
  const dy = Math.abs(currCenterY - prevCenterY);
  const distance = Math.sqrt(dx * dx + dy * dy);
  
  return distance > threshold;
}

/**
 * Get direction text for audio feedback
 */
export function getDirectionText(direction: Direction): string {
  switch (direction) {
    case Direction.LEFT:
      return 'on your left';
    case Direction.CENTER:
      return 'ahead';
    case Direction.RIGHT:
      return 'on your right';
    default:
      return '';
  }
}

/**
 * Get distance text for audio feedback
 */
export function getDistanceText(distanceLevel: DistanceLevel): string {
  switch (distanceLevel) {
    case DistanceLevel.VERY_CLOSE:
      return 'very close';
    case DistanceLevel.CLOSE:
      return 'nearby';
    case DistanceLevel.MODERATE:
      return 'ahead';
    case DistanceLevel.FAR:
      return 'in the distance';
    default:
      return '';
  }
}
