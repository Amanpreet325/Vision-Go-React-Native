# Vision GO - AI-Powered Blind Navigation Assistant

A React Native mobile app that uses custom TensorFlow Lite object detection to help visually impaired users navigate safely. The app detects 83 object classes including stairs, vehicles, people, and zebra crossings, providing real-time audio guidance.

## 🌟 Features

### Core Functionality
- **Real-time Object Detection**: Custom YOLOv8 model running on-device
- **83 Object Classes**: 80 COCO classes + 3 custom (ascending stairs, descending stairs, zebra crossing)
- **Audio Guidance**: Text-to-speech announcements with priority-based alerts
- **Voice Commands**: Hands-free control with voice recognition
- **Accessibility First**: Designed for VoiceOver/TalkBack compatibility

### Smart Detection Features
- **Priority-Based Alerts**: High priority for hazards (stairs, vehicles), medium for navigation aids
- **Smart Cooldown**: Prevents repeated announcements of the same object
- **Distance Estimation**: Uses bounding box size to estimate object distance
- **Direction Guidance**: Tells user if object is left, center, or right
- **Contextual Messages**: Combines multiple detections for better guidance

### Audio Announcements Examples
- *"CAUTION! Descending stairs ahead on your right. Hold the handrail."*
- *"Vehicle approaching from the left. Please wait."*
- *"Zebra crossing ahead with traffic light detected. Wait for green signal."*
- *"3 people walking towards you in the center."*

## 📋 Prerequisites

- Node.js 16+ and npm/yarn
- Expo CLI: `npm install -g expo-cli`
- iOS: Xcode 14+ (macOS only)
- Android: Android Studio with SDK 33+
- A trained YOLOv8 model in TFLite format (.tflite)

## 🚀 Installation

### 1. Clone or Navigate to Project

```bash
cd "c:\Users\AMANPREET\web dev\React_Native\Vision_GO"
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Add Your TensorFlow Lite Model

**IMPORTANT**: You need to add your trained YOLOv8 model:

1. Place your `navigation_model.tflite` file in `assets/models/`
2. Convert to TensorFlow.js format (if not already done):

```bash
# Install converter
pip install tensorflowjs

# Convert TFLite to TFJS (run this in Python)
# This creates model.json and weights.bin
tensorflowjs_converter \
  --input_format=tf_saved_model \
  --output_format=tfjs_graph_model \
  path/to/your/saved_model \
  assets/models/
```

3. Ensure you have both files:
   - `assets/models/model.json`
   - `assets/models/weights.bin`

### 4. Start the Development Server

```bash
npm start
```

Then:
- Press `i` for iOS simulator
- Press `a` for Android emulator
- Scan QR code with Expo Go app for physical device

## 📱 Usage Guide

### Starting Detection

1. **Launch App**: Opens to camera view
2. **Grant Permissions**: Camera and microphone access required
3. **Tap "Start Detection"**: Begins real-time object detection
4. **Listen**: Audio guidance plays automatically

### Voice Commands

Say these commands while detection is active:

- *"Start detection"* - Begin detection
- *"Stop detection"* / *"Pause"* - Stop detection
- *"Settings"* - Open settings
- *"History"* - View detection history
- *"Help"* - List available commands
- *"Increase volume"* / *"Decrease volume"*
- *"Faster speech"* / *"Slower speech"*

### Settings

Adjust these in the Settings screen:

- **Confidence Threshold**: Minimum confidence (default 25%)
- **Detection FPS**: 1-5 frames per second
- **Audio Volume**: 0-100%
- **Speech Rate**: 0.5x - 2.0x speed
- **Cooldown**: Seconds between repeated alerts
- **Announcement Mode**: 
  - *Detailed*: Full guidance with directions
  - *Brief*: Short announcements
  - *Alerts Only*: High priority warnings only
- **Haptic Feedback**: Vibration for alerts
- **Voice Commands**: Enable/disable voice control

## 🏗️ Project Structure

```
Vision_GO/
├── assets/
│   ├── models/
│   │   ├── model.json           # YOUR TFLITE MODEL (required)
│   │   └── weights.bin          # YOUR MODEL WEIGHTS (required)
│   ├── sounds/
│   └── images/
├── src/
│   ├── components/
│   │   ├── Camera/
│   │   │   ├── CameraView.tsx          # Camera & ML inference
│   │   │   └── DetectionOverlay.tsx    # Bounding box display
│   │   ├── UI/
│   │   │   ├── AccessibleButton.tsx    # Accessible button component
│   │   │   ├── VoiceControl.tsx        # Voice command handler
│   │   │   └── SettingsPanel.tsx       # Settings UI
│   │   └── Audio/
│   │       ├── AudioFeedback.tsx       # Audio announcement manager
│   │       └── PriorityQueue.ts        # Priority-based queue
│   ├── screens/
│   │   ├── HomeScreen.tsx              # Main detection screen
│   │   ├── SettingsScreen.tsx          # Settings screen
│   │   └── HistoryScreen.tsx           # Detection history
│   ├── services/
│   │   ├── ModelService.ts             # TFLite model loading & inference
│   │   ├── DetectionService.ts         # Detection processing & filtering
│   │   └── AudioService.ts             # TTS & audio management
│   ├── utils/
│   │   ├── navigationGuidance.ts       # Message generation
│   │   ├── distanceEstimation.ts       # Distance & direction calculation
│   │   └── priorities.ts               # Priority management
│   ├── types/
│   │   └── detection.types.ts          # TypeScript interfaces
│   └── constants/
│       └── classes.ts                  # Class names & priorities
├── App.tsx                              # Main app entry
├── package.json
├── tsconfig.json
└── README.md
```

## 🎯 Custom Model Requirements

Your YOLOv8 model must:

1. **Input**: 640x640 RGB image (normalized 0-1)
2. **Output**: [1, 88, 8400] tensor
   - 4 bbox coordinates (cx, cy, w, h)
   - 83 class scores
   - 8400 predictions from 3 detection heads
3. **Classes**: 83 total
   - Classes 0-79: Standard COCO classes
   - Class 80: `ascending_stairs`
   - Class 81: `descending_stairs`
   - Class 82: `zebra_crossing`

### Training Your Own Model

If you need to train a custom YOLOv8 model:

```python
# Example using Ultralytics YOLOv8
from ultralytics import YOLO

# Load pretrained model
model = YOLO('yolov8n.pt')

# Train with your custom dataset
model.train(
    data='your_dataset.yaml',  # Dataset config with 83 classes
    epochs=100,
    imgsz=640,
    device=0
)

# Export to TFLite
model.export(format='tflite', imgsz=640)
```

## ⚙️ Configuration

### Adjusting Detection Performance

Edit `src/constants/classes.ts`:

```typescript
export const MODEL_CONFIG = {
  INPUT_SIZE: 640,              // Model input size
  NUM_CLASSES: 83,              // Number of classes
  CONFIDENCE_THRESHOLD: 0.25,   // Min confidence
  IOU_THRESHOLD: 0.45,          // NMS threshold
  MAX_DETECTIONS: 100,          // Max detections per frame
};
```

### Customizing Priority Levels

```typescript
export const CLASS_PRIORITIES: Record<number, Priority> = {
  81: Priority.HIGH,     // descending_stairs (CRITICAL)
  2: Priority.HIGH,      // car
  0: Priority.MEDIUM,    // person
  // Add your custom priorities
};
```

### Audio Guidance Messages

Edit `src/constants/classes.ts` -> `HAZARD_GUIDANCE`:

```typescript
export const HAZARD_GUIDANCE: Record<string, string[]> = {
  'descending_stairs': [
    'CAUTION! Descending stairs ahead',
    'Hold the handrail',
  ],
  // Add custom messages for your classes
};
```

## 🐛 Troubleshooting

### Model Not Loading

```
Error: Model initialization failed
```

**Solution**:
1. Verify `assets/models/model.json` and `weights.bin` exist
2. Check model format is TensorFlow.js compatible
3. Ensure model was exported correctly from YOLOv8

### Camera Permission Denied

**Solution**:
- iOS: Settings → Vision GO → Camera → Enable
- Android: Settings → Apps → Vision GO → Permissions → Camera → Allow

### Voice Commands Not Working

**Solution**:
1. Enable microphone permission
2. Check voice commands setting is enabled
3. Speak clearly and close to microphone
4. Ensure language is set to English (en-US)

### Low Detection Performance

**Solution**:
1. Reduce Detection FPS in settings (lower = better battery)
2. Increase confidence threshold (fewer false positives)
3. Use good lighting conditions
4. Keep camera steady

## 📊 Performance Tips

- **Battery Optimization**: Use 2 FPS (default) for best battery life
- **Accuracy**: Use confidence threshold 0.3-0.4 for fewer false positives
- **Speed**: Increase FPS to 4-5 for faster response (drains battery)
- **Audio**: Use "Brief" mode to reduce audio clutter

## 🔒 Privacy & Data

- **All processing is on-device**: No data sent to servers
- **No tracking**: App doesn't collect usage data
- **History is local**: Stored only on your device
- **Camera**: Only used for real-time detection, not recorded

## 📄 License

MIT License - Feel free to modify and use for your projects.

## 🤝 Contributing

Contributions welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly with accessibility tools
5. Submit a pull request

## 🙏 Acknowledgments

- **TensorFlow.js** - On-device ML inference
- **Ultralytics YOLOv8** - Object detection model
- **Expo** - React Native development platform
- **React Navigation** - Navigation framework

## 📞 Support

For issues or questions:
- Check the [Troubleshooting](#-troubleshooting) section
- Review existing issues in the repository
- Create a new issue with detailed information

## 🎓 Learn More

- [TensorFlow Lite Guide](https://www.tensorflow.org/lite)
- [YOLOv8 Documentation](https://docs.ultralytics.com/)
- [Expo Documentation](https://docs.expo.dev/)
- [Accessibility Best Practices](https://reactnative.dev/docs/accessibility)

---

**Made with ❤️ for the visually impaired community**

Happy coding! 🚀
