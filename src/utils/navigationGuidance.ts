import { Detection, Priority, ProcessedDetectionGroup } from '../types/detection.types';
import { HAZARD_GUIDANCE } from '../constants/classes';
import { getDirectionText, getDistanceText } from './distanceEstimation';

/**
 * Generate audio guidance message for a detection
 */
export function generateGuidanceMessage(detection: Detection, mode: 'detailed' | 'brief' | 'alerts-only'): string {
  const { className, direction, distanceLevel, priority } = detection;
  
  // Alerts-only mode: only high priority
  if (mode === 'alerts-only' && priority !== Priority.HIGH) {
    return '';
  }
  
  const directionText = getDirectionText(direction);
  const distanceText = getDistanceText(distanceLevel);
  
  // Get hazard-specific guidance
  const guidanceTemplates = HAZARD_GUIDANCE[className] || [];
  
  if (mode === 'brief') {
    // Brief mode: just class name and direction
    return `${formatClassName(className)} ${directionText}`;
  }
  
  // Detailed mode: full guidance
  let message = '';
  
  if (priority === Priority.HIGH) {
    message = 'CAUTION! ';
  }
  
  // Add primary detection info
  message += `${formatClassName(className)} `;
  
  if (distanceLevel === 'VERY_CLOSE' || distanceLevel === 'CLOSE') {
    message += `${distanceText} `;
  }
  
  message += `${directionText}`;
  
  // Add hazard-specific guidance
  if (guidanceTemplates.length > 0 && mode === 'detailed') {
    const guidance = guidanceTemplates[Math.min(1, guidanceTemplates.length - 1)];
    message += `. ${guidance}`;
  }
  
  return message;
}

/**
 * Generate message for a group of similar detections
 */
export function generateGroupMessage(group: ProcessedDetectionGroup, mode: 'detailed' | 'brief' | 'alerts-only'): string {
  const { className, count, direction, distanceLevel, priority } = group;
  
  // Alerts-only mode: only high priority
  if (mode === 'alerts-only' && priority !== Priority.HIGH) {
    return '';
  }
  
  const directionText = getDirectionText(direction);
  const distanceText = getDistanceText(distanceLevel);
  
  if (mode === 'brief') {
    if (count > 1) {
      return `${count} ${formatClassName(className, true)} ${directionText}`;
    }
    return `${formatClassName(className)} ${directionText}`;
  }
  
  // Detailed mode
  let message = '';
  
  if (priority === Priority.HIGH) {
    message = 'CAUTION! ';
  }
  
  if (count > 1) {
    message += `${count} ${formatClassName(className, true)} `;
  } else {
    message += `${formatClassName(className)} `;
  }
  
  if (distanceLevel === 'VERY_CLOSE' || distanceLevel === 'CLOSE') {
    message += `${distanceText} `;
  }
  
  message += directionText;
  
  // Add specific guidance for high priority items
  if (priority === Priority.HIGH && HAZARD_GUIDANCE[className]) {
    const guidance = HAZARD_GUIDANCE[className][Math.min(1, HAZARD_GUIDANCE[className].length - 1)];
    message += `. ${guidance}`;
  }
  
  return message;
}

/**
 * Format class name for speech (handle underscores, plurals, etc.)
 */
function formatClassName(className: string, plural: boolean = false): string {
  // Replace underscores with spaces
  let formatted = className.replace(/_/g, ' ');
  
  // Handle plurals
  if (plural) {
    // Special cases
    if (formatted === 'person') {
      formatted = 'people';
    } else if (formatted === 'zebra crossing') {
      formatted = 'zebra crossings';
    } else if (!formatted.endsWith('s')) {
      formatted += 's';
    }
  }
  
  return formatted;
}

/**
 * Prioritize and combine multiple detection messages
 * Returns up to 3 most important messages to avoid overwhelming the user
 */
export function prioritizeMessages(messages: string[], maxMessages: number = 3): string[] {
  // Filter empty messages
  const filtered = messages.filter(msg => msg.trim().length > 0);
  
  // Sort by priority (CAUTION messages first)
  const sorted = filtered.sort((a, b) => {
    const aHasCaution = a.startsWith('CAUTION');
    const bHasCaution = b.startsWith('CAUTION');
    
    if (aHasCaution && !bHasCaution) return -1;
    if (!aHasCaution && bHasCaution) return 1;
    return 0;
  });
  
  // Return top N messages
  return sorted.slice(0, maxMessages);
}

/**
 * Generate contextual guidance based on multiple detections
 * e.g., "Zebra crossing ahead with traffic light on the left"
 */
export function generateContextualGuidance(detections: Detection[]): string | null {
  if (detections.length < 2) return null;
  
  // Look for common scenarios
  const hasZebraCrossing = detections.some(d => d.className === 'zebra_crossing');
  const hasTrafficLight = detections.some(d => d.className === 'traffic light');
  const hasVehicles = detections.some(d => 
    ['car', 'truck', 'bus', 'motorcycle'].includes(d.className)
  );
  
  if (hasZebraCrossing && hasTrafficLight) {
    return 'Zebra crossing with traffic light detected. Wait for green signal.';
  }
  
  if (hasZebraCrossing && hasVehicles) {
    return 'Zebra crossing detected. Vehicles nearby. Listen carefully before crossing.';
  }
  
  const hasStairs = detections.some(d => d.className.includes('stairs'));
  const hasPeople = detections.some(d => d.className === 'person');
  
  if (hasStairs && hasPeople) {
    const stairsType = detections.find(d => d.className.includes('stairs'))?.className || '';
    return `${stairsType.replace(/_/g, ' ')} with people nearby. Proceed carefully.`;
  }
  
  return null;
}
