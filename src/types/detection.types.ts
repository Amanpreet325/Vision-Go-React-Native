// Detection types and interfaces

export enum Priority {
  HIGH = 'HIGH',
  MEDIUM = 'MEDIUM',
  LOW = 'LOW',
}

export enum Direction {
  LEFT = 'LEFT',
  CENTER = 'CENTER',
  RIGHT = 'RIGHT',
}

export enum DistanceLevel {
  VERY_CLOSE = 'VERY_CLOSE',    // < 1.5m
  CLOSE = 'CLOSE',                // 1.5m - 3m
  MODERATE = 'MODERATE',          // 3m - 5m
  FAR = 'FAR',                    // > 5m
}

export interface BoundingBox {
  x: number;        // Top-left x coordinate (0-1)
  y: number;        // Top-left y coordinate (0-1)
  width: number;    // Width (0-1)
  height: number;   // Height (0-1)
}

export interface Detection {
  classId: number;
  className: string;
  confidence: number;
  boundingBox: BoundingBox;
  priority: Priority;
  direction: Direction;
  distanceLevel: DistanceLevel;
  estimatedDistance?: number;  // in meters
}

export interface ProcessedDetectionGroup {
  className: string;
  count: number;
  priority: Priority;
  direction: Direction;
  distanceLevel: DistanceLevel;
  averageConfidence: number;
}

export interface AudioAlert {
  message: string;
  priority: Priority;
  timestamp: number;
  className: string;
  cooldownKey: string;  // Unique key for cooldown tracking
}

export interface DetectionHistory {
  id: string;
  timestamp: number;
  detections: Detection[];
  audioMessages: string[];
}

export interface AppSettings {
  confidenceThreshold: number;      // 0.0 - 1.0 (default: 0.25)
  detectionFPS: number;              // 1-5 (default: 2)
  audioVolume: number;               // 0.0 - 1.0 (default: 1.0)
  speechRate: number;                // 0.5 - 2.0 (default: 1.0)
  cooldownSeconds: number;           // seconds (default: 3)
  enableHaptics: boolean;            // default: true
  enableVoiceCommands: boolean;      // default: true
  enableHighPriorityOnly: boolean;   // default: false
  announcementMode: 'detailed' | 'brief' | 'alerts-only';  // default: 'detailed'
}

export interface ModelMetadata {
  inputSize: number;          // 640 for YOLOv8
  numClasses: number;         // 83
  confidenceThreshold: number;
  iouThreshold: number;
}

export interface CameraFrame {
  width: number;
  height: number;
  data?: Uint8Array | number[][][];
  base64?: string;  // Base64 encoded image from camera
  uri?: string;     // File URI from camera
}

export interface VoiceCommand {
  command: string;
  action: () => void;
  description: string;
}
