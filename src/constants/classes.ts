import { Priority } from '../types/detection.types';

// 80 COCO classes + 3 custom classes (ascending_stairs, descending_stairs, zebra_crossing)
export const CLASS_NAMES = [
  // COCO Classes (0-79)
  'person', 'bicycle', 'car', 'motorcycle', 'airplane', 'bus', 'train', 'truck', 'boat',
  'traffic light', 'fire hydrant', 'stop sign', 'parking meter', 'bench', 'bird', 'cat',
  'dog', 'horse', 'sheep', 'cow', 'elephant', 'bear', 'zebra', 'giraffe', 'backpack',
  'umbrella', 'handbag', 'tie', 'suitcase', 'frisbee', 'skis', 'snowboard', 'sports ball',
  'kite', 'baseball bat', 'baseball glove', 'skateboard', 'surfboard', 'tennis racket',
  'bottle', 'wine glass', 'cup', 'fork', 'knife', 'spoon', 'bowl', 'banana', 'apple',
  'sandwich', 'orange', 'broccoli', 'carrot', 'hot dog', 'pizza', 'donut', 'cake',
  'chair', 'couch', 'potted plant', 'bed', 'dining table', 'toilet', 'tv', 'laptop',
  'mouse', 'remote', 'keyboard', 'cell phone', 'microwave', 'oven', 'toaster', 'sink',
  'refrigerator', 'book', 'clock', 'vase', 'scissors', 'teddy bear', 'hair drier',
  'toothbrush',
  // Custom Classes (80-82)
  'ascending_stairs',
  'descending_stairs',
  'zebra_crossing'
];

// Priority mapping for each class
export const CLASS_PRIORITIES: Record<number, Priority> = {
  // HIGH PRIORITY - Immediate hazards
  1: Priority.HIGH,   // bicycle (moving hazard)
  2: Priority.HIGH,   // car
  3: Priority.HIGH,   // motorcycle
  5: Priority.HIGH,   // bus
  6: Priority.HIGH,   // train
  7: Priority.HIGH,   // truck
  8: Priority.HIGH,   // boat
  11: Priority.HIGH,  // stop sign
  81: Priority.HIGH,  // descending_stairs (CRITICAL!)
  
  // MEDIUM PRIORITY - Important but not immediate danger
  0: Priority.MEDIUM,  // person
  9: Priority.MEDIUM,  // traffic light
  10: Priority.MEDIUM, // fire hydrant
  12: Priority.MEDIUM, // parking meter
  13: Priority.MEDIUM, // bench
  80: Priority.MEDIUM, // ascending_stairs
  82: Priority.MEDIUM, // zebra_crossing
  
  // LOW PRIORITY - Awareness only (default for all others)
};

export const getClassPriority = (classId: number): Priority => {
  return CLASS_PRIORITIES[classId] || Priority.LOW;
};

// Navigation-relevant classes that should trigger audio feedback
export const NAVIGATION_RELEVANT_CLASSES = new Set([
  0,   // person
  1,   // bicycle
  2,   // car
  3,   // motorcycle
  5,   // bus
  6,   // train
  7,   // truck
  9,   // traffic light
  11,  // stop sign
  80,  // ascending_stairs
  81,  // descending_stairs
  82,  // zebra_crossing
]);

// Hazard-specific guidance messages
export const HAZARD_GUIDANCE: Record<string, string[]> = {
  'descending_stairs': [
    'CAUTION! Descending stairs ahead',
    'Hold the handrail',
    'Watch your step going down',
  ],
  'ascending_stairs': [
    'Ascending stairs detected',
    'You need to go up',
    'Hold the handrail for support',
  ],
  'zebra_crossing': [
    'Zebra crossing ahead',
    'Wait for green signal',
    'Listen for traffic before crossing',
  ],
  'traffic light': [
    'Traffic light detected',
    'Check the signal before crossing',
  ],
  'car': [
    'Vehicle approaching',
    'Please wait',
    'Stay clear of the road',
  ],
  'truck': [
    'Large vehicle approaching',
    'Please wait',
    'Stay clear',
  ],
  'bus': [
    'Bus approaching',
    'Please wait',
  ],
  'motorcycle': [
    'Motorcycle approaching',
    'Be cautious',
  ],
  'bicycle': [
    'Bicycle approaching',
    'Stay alert',
  ],
  'person': [
    'Person detected',
  ],
  'stop sign': [
    'Stop sign detected',
    'This is a stop point',
  ],
};

// Color coding for bounding boxes (for visual users/developers)
export const PRIORITY_COLORS = {
  [Priority.HIGH]: '#FF3B30',     // Red
  [Priority.MEDIUM]: '#FF9500',   // Orange
  [Priority.LOW]: '#34C759',      // Green
};

// Model configuration constants
export const MODEL_CONFIG = {
  INPUT_SIZE: 640,
  NUM_CLASSES: 83,
  CONFIDENCE_THRESHOLD: 0.25,
  IOU_THRESHOLD: 0.45,
  MAX_DETECTIONS: 100,
};

// Audio settings presets
export const AUDIO_PRESETS = {
  detailed: {
    name: 'Detailed',
    description: 'Full descriptions with guidance',
    speechRate: 1.0,
  },
  brief: {
    name: 'Brief',
    description: 'Short announcements only',
    speechRate: 1.2,
  },
  'alerts-only': {
    name: 'Alerts Only',
    description: 'High priority warnings only',
    speechRate: 1.0,
  },
};

// Default app settings
export const DEFAULT_SETTINGS = {
  confidenceThreshold: 0.25,
  detectionFPS: 2,
  audioVolume: 1.0,
  speechRate: 1.0,
  cooldownSeconds: 3,
  enableHaptics: true,
  enableVoiceCommands: true,
  enableHighPriorityOnly: false,
  announcementMode: 'detailed' as const,
};
