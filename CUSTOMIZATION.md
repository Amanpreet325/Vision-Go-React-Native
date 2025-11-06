# 🎨 Customization Examples

Common customizations you might want to make to Vision GO.

## 1. Adding a New Object Class

### Step 1: Update the class list
Edit `src/constants/classes.ts`:

```typescript
export const CLASS_NAMES = [
  // ... existing 80 COCO classes
  'ascending_stairs',
  'descending_stairs',
  'zebra_crossing',
  // Add your new class
  'curb',                    // Class 83
  'door_handle',             // Class 84
];
```

### Step 2: Set priority for new class
```typescript
export const CLASS_PRIORITIES: Record<number, Priority> = {
  // ... existing priorities
  83: Priority.MEDIUM,  // curb
  84: Priority.LOW,     // door_handle
};
```

### Step 3: Add to navigation-relevant set
```typescript
export const NAVIGATION_RELEVANT_CLASSES = new Set([
  // ... existing classes
  83,  // curb
  84,  // door_handle
]);
```

### Step 4: Create audio guidance
```typescript
export const HAZARD_GUIDANCE: Record<string, string[]> = {
  // ... existing guidance
  'curb': [
    'Curb detected',
    'Step up or down carefully',
  ],
  'door_handle': [
    'Door handle detected',
    'Door is nearby',
  ],
};
```

### Step 5: Retrain your YOLOv8 model with the new class!

## 2. Customizing Audio Messages

### Make announcements more casual
Edit `src/utils/navigationGuidance.ts`:

```typescript
export function generateGuidanceMessage(detection: Detection, mode: string): string {
  // Original: "CAUTION! Descending stairs ahead on your right. Hold the handrail."
  // Casual: "Hey, stairs going down on your right. Be careful!"
  
  if (priority === Priority.HIGH) {
    message = 'Hey, '; // Instead of "CAUTION!"
  }
  
  // Add casual phrases
  const casualPhrases = {
    'descending_stairs': 'stairs going down',
    'ascending_stairs': 'stairs going up',
    'car': 'car coming',
  };
  
  message += casualPhrases[className] || className;
  // ... rest of logic
}
```

### Add different voices for different priorities
Edit `src/services/AudioService.ts`:

```typescript
private async speakMessage(message: string, priority: Priority): Promise<void> {
  const options: Speech.SpeechOptions = {
    language: 'en-US',
    pitch: priority === Priority.HIGH ? 1.2 : 1.0,  // Higher pitch for danger
    rate: priority === Priority.HIGH ? 1.3 : this.speechRate,  // Faster for danger
    volume: this.volume,
    
    // Use different voices (iOS specific)
    voice: priority === Priority.HIGH 
      ? 'com.apple.ttsbundle.Samantha-compact'  // Urgent voice
      : 'com.apple.ttsbundle.Alex-compact',      // Normal voice
  };
  
  Speech.speak(message, options);
}
```

## 3. Adding Custom Haptic Patterns

### Create unique vibrations for different hazards
Edit `src/services/AudioService.ts`:

```typescript
private async triggerHaptic(priority: Priority, className?: string): Promise<void> {
  if (!this.enableHaptics) return;

  try {
    // Custom pattern for stairs
    if (className?.includes('stairs')) {
      // Triple tap for stairs
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      await this.delay(100);
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      await this.delay(100);
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      return;
    }
    
    // Custom pattern for vehicles
    if (['car', 'truck', 'bus'].includes(className || '')) {
      // Long vibration for vehicles
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return;
    }
    
    // Default patterns
    switch (priority) {
      case Priority.HIGH:
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        break;
      // ... rest of defaults
    }
  } catch (error) {
    console.error('Haptic feedback error:', error);
  }
}

private delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
```

## 4. Adjusting Distance Estimation

### Fine-tune for your specific camera
Edit `src/utils/distanceEstimation.ts`:

```typescript
export function estimateDistance(bbox: BoundingBox, className: string): DistanceLevel {
  const area = bbox.width * bbox.height;
  
  // Calibrate these thresholds based on real-world testing
  // Test with objects at known distances and adjust
  
  // For iPhone 13 Pro (example - adjust for your device)
  const thresholds = {
    veryClose: 0.35,   // Was 0.3, increased for more accuracy
    close: 0.18,       // Was 0.15
    moderate: 0.06,    // Was 0.05
  };
  
  if (area > thresholds.veryClose) return DistanceLevel.VERY_CLOSE;
  if (area > thresholds.close) return DistanceLevel.CLOSE;
  if (area > thresholds.moderate) return DistanceLevel.MODERATE;
  return DistanceLevel.FAR;
}
```

### Use object-specific distance formulas
```typescript
export function estimateDistanceMeters(bbox: BoundingBox, className: string): number {
  // Real-world object heights in meters (calibrate these!)
  const objectHeights: Record<string, number> = {
    'person': 1.7,
    'car': 1.5,
    'truck': 2.8,      // Increased from 2.5
    'bus': 3.2,        // Increased from 3.0
    'bicycle': 1.0,    // Decreased from 1.2
    'traffic light': 4.0,  // Increased from 3.5
    'descending_stairs': 2.5,  // Height of staircase
  };
  
  const realHeight = objectHeights[className] || 1.5;
  
  // Your camera's focal length (get from device specs)
  const focalLength = 4.25; // iPhone 13 example, in mm
  const sensorHeight = 5.76; // Sensor height in mm
  
  // More accurate formula
  const imageHeight = 640; // pixels
  const bboxHeightPixels = bbox.height * imageHeight;
  
  const distance = (realHeight * focalLength * imageHeight) / 
                   (bboxHeightPixels * sensorHeight);
  
  return Math.min(10, Math.max(0.5, distance));
}
```

## 5. Adding New Voice Commands

### Add custom commands
Edit `src/components/UI/VoiceControl.tsx`:

```typescript
const VOICE_COMMANDS = {
  // ... existing commands
  'read time': 'READ_TIME',
  'battery level': 'BATTERY_LEVEL',
  'what do you see': 'DESCRIBE_SCENE',
  'emergency': 'EMERGENCY_MODE',
};
```

### Handle new commands
Edit `src/screens/HomeScreen.tsx`:

```typescript
const handleVoiceCommand = async (command: string) => {
  switch (command) {
    // ... existing cases
    
    case 'READ_TIME':
      const time = new Date().toLocaleTimeString();
      await AudioService.speakImmediate(`The time is ${time}`);
      break;
      
    case 'BATTERY_LEVEL':
      // Note: Need to add expo-battery package
      // const batteryLevel = await Battery.getBatteryLevelAsync();
      // await AudioService.speakImmediate(`Battery at ${Math.round(batteryLevel * 100)} percent`);
      await AudioService.speakImmediate('Battery level feature coming soon');
      break;
      
    case 'DESCRIBE_SCENE':
      if (detections.length === 0) {
        await AudioService.speakImmediate('No objects detected');
      } else {
        const description = detections
          .slice(0, 3)
          .map(d => d.className)
          .join(', ');
        await AudioService.speakImmediate(`I see ${description}`);
      }
      break;
      
    case 'EMERGENCY_MODE':
      // High FPS, high priority only
      setSettings({
        ...settings,
        detectionFPS: 5,
        enableHighPriorityOnly: true,
        announcementMode: 'alerts-only',
      });
      await AudioService.speakImmediate('Emergency mode activated');
      break;
  }
};
```

## 6. Changing UI Colors and Theme

### Create a dark theme with custom accent color
Create `src/constants/theme.ts`:

```typescript
export const COLORS = {
  // Background
  background: '#000000',
  surface: '#1C1C1E',
  surfaceVariant: '#2C2C2E',
  
  // Text
  textPrimary: '#FFFFFF',
  textSecondary: '#ACACAC',
  textDisabled: '#666666',
  
  // Accent (change these!)
  primary: '#00D4FF',      // Cyan instead of blue
  secondary: '#FF00D4',    // Magenta instead of purple
  danger: '#FF453A',       // Bright red
  success: '#32D74B',      // Bright green
  warning: '#FFD60A',      // Bright yellow
  
  // Priority colors
  priorityHigh: '#FF453A',
  priorityMedium: '#FFD60A',
  priorityLow: '#32D74B',
  
  // Borders
  border: '#38383A',
  borderFocus: '#00D4FF',
};
```

### Apply theme to buttons
Edit `src/components/UI/AccessibleButton.tsx`:

```typescript
import { COLORS } from '../../constants/theme';

const styles = StyleSheet.create({
  primaryButton: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  secondaryButton: {
    backgroundColor: COLORS.secondary,
    borderColor: COLORS.secondary,
  },
  // ... rest of styles
});
```

## 7. Adding Detection Filters

### Only detect specific classes
Edit `src/services/DetectionService.ts`:

```typescript
// Create a whitelist of classes you care about
const ALLOWED_CLASSES = new Set([
  'person',
  'car', 'truck', 'bus', 'motorcycle', 'bicycle',
  'traffic light', 'stop sign',
  'ascending_stairs', 'descending_stairs', 'zebra_crossing',
]);

filterByAllowedClasses(detections: Detection[]): Detection[] {
  return detections.filter(d => ALLOWED_CLASSES.has(d.className));
}
```

### Filter by distance
```typescript
filterByDistance(detections: Detection[], maxDistance: DistanceLevel): Detection[] {
  const distanceOrder = {
    VERY_CLOSE: 0,
    CLOSE: 1,
    MODERATE: 2,
    FAR: 3,
  };
  
  const threshold = distanceOrder[maxDistance];
  
  return detections.filter(d => 
    distanceOrder[d.distanceLevel] <= threshold
  );
}
```

## 8. Saving Detection Logs

### Auto-save detections to history
Edit `src/screens/HomeScreen.tsx`:

```typescript
import { DetectionHistory } from '../types/detection.types';

const saveToHistory = async (detections: Detection[]) => {
  if (detections.length === 0) return;
  
  try {
    // Load existing history
    const savedHistory = await AsyncStorage.getItem('detection_history');
    const history: DetectionHistory[] = savedHistory ? JSON.parse(savedHistory) : [];
    
    // Create new entry
    const newEntry: DetectionHistory = {
      id: `${Date.now()}-${Math.random()}`,
      timestamp: Date.now(),
      detections: detections,
      audioMessages: detections.map(d => 
        generateGuidanceMessage(d, settings.announcementMode)
      ),
    };
    
    // Add to beginning of history
    history.unshift(newEntry);
    
    // Keep only last 50 entries
    const trimmedHistory = history.slice(0, 50);
    
    // Save
    await AsyncStorage.setItem('detection_history', JSON.stringify(trimmedHistory));
  } catch (error) {
    console.error('Error saving to history:', error);
  }
};

// Call in handleDetections
const handleDetections = (rawDetections: Detection[]) => {
  // ... existing code
  
  // Save to history every 5 seconds
  if (Date.now() - lastSaveTime > 5000) {
    saveToHistory(filtered);
    setLastSaveTime(Date.now());
  }
};
```

## 9. Performance Optimization

### Reduce model size
```typescript
// In ModelService.ts, use model quantization
// When exporting from YOLOv8:
// model.export(format='tflite', int8=True, imgsz=640)

// Or use a smaller model variant
// yolov8n.pt -> yolov8n-lite.pt (if available)
```

### Implement frame skipping
```typescript
// In CameraView.tsx
let frameCount = 0;
const SKIP_FRAMES = 2; // Process every 3rd frame

const runDetection = async () => {
  frameCount++;
  if (frameCount % (SKIP_FRAMES + 1) !== 0) {
    return; // Skip this frame
  }
  
  // Process frame
  // ... existing code
};
```

## 10. Multi-Language Support

### Add Spanish language support
Create `src/constants/i18n.ts`:

```typescript
const translations = {
  en: {
    startDetection: 'Start Detection',
    stopDetection: 'Stop Detection',
    settings: 'Settings',
    messages: {
      car: 'Vehicle approaching',
      person: 'Person detected',
      stairs: 'Stairs ahead',
    },
  },
  es: {
    startDetection: 'Iniciar Detección',
    stopDetection: 'Detener Detección',
    settings: 'Configuración',
    messages: {
      car: 'Vehículo aproximándose',
      person: 'Persona detectada',
      stairs: 'Escaleras adelante',
    },
  },
};

export const t = (key: string, lang: string = 'en') => {
  // Simple translation lookup
  return translations[lang][key] || translations.en[key];
};
```

### Use in components
```typescript
import { t } from '../constants/i18n';

<AccessibleButton
  title={t('startDetection', currentLanguage)}
  onPress={toggleDetection}
/>
```

---

## 🎯 Testing Your Customizations

After making changes:

1. **Clear cache**: `npm start -- --clear`
2. **Restart app**: Force close and reopen
3. **Test thoroughly**: Try all affected features
4. **Check logs**: Look for console errors
5. **Test accessibility**: Use VoiceOver/TalkBack

## 📝 Best Practices

- Always keep backup of working code
- Test on real devices, not just emulators
- Comment your customizations
- Update documentation when adding features
- Get feedback from visually impaired users

Happy customizing! 🚀
