# 🚀 Quick Start Guide - Vision GO

## Step-by-Step Setup

### 1️⃣ Install Dependencies

Open PowerShell in the project directory and run:

```powershell
npm install
```

This will install all required packages including:
- React Native and Expo
- TensorFlow.js for React Native
- Camera and audio libraries
- Navigation components

### 2️⃣ Add Your Model Files

**CRITICAL STEP**: The app won't work without your trained model!

1. Convert your YOLOv8 `.tflite` model to TensorFlow.js format:

```bash
# Install converter (requires Python)
pip install tensorflowjs

# Convert your model
tensorflowjs_converter `
  --input_format=tf_saved_model `
  --output_format=tfjs_graph_model `
  path\to\your\saved_model `
  assets\models\
```

2. Verify these files exist in `assets/models/`:
   - `model.json`
   - `weights.bin`

### 3️⃣ Install Expo CLI (if not already installed)

```powershell
npm install -g expo-cli
```

### 4️⃣ Start the Development Server

```powershell
npm start
```

This opens Expo Dev Tools in your browser.

### 5️⃣ Run on Device/Emulator

**Option A: Physical Device (Recommended for testing camera)**

1. Install "Expo Go" app from App Store (iOS) or Play Store (Android)
2. Scan the QR code shown in terminal/browser
3. Grant camera and microphone permissions

**Option B: iOS Simulator (macOS only)**

```powershell
npm run ios
```

**Option C: Android Emulator**

```powershell
npm run android
```

## 🧪 Testing the App

### First Launch Checklist

1. ✅ Camera permission granted?
2. ✅ Microphone permission granted (for voice commands)?
3. ✅ Model loads without errors?
4. ✅ Camera feed shows?
5. ✅ "Start Detection" button responds?

### Test Detection

1. Tap "Start Detection"
2. Point camera at objects (person, chair, car, etc.)
3. Listen for audio announcements
4. Check if bounding boxes appear

### Test Voice Commands

1. While detection is active, say:
   - "Stop detection"
   - "Help"
   - "Settings"
2. Verify commands are recognized

### Test Settings

1. Tap "Settings" button
2. Adjust speech rate, volume
3. Toggle haptic feedback
4. Go back and verify changes applied

## 🐛 Common Issues & Fixes

### Issue: "Cannot find module '@tensorflow/tfjs'"

**Fix**:
```powershell
npm install @tensorflow/tfjs @tensorflow/tfjs-react-native
```

### Issue: "Model not found" or "Failed to load model"

**Fix**:
1. Check `assets/models/model.json` exists
2. Verify file format is correct (see assets/models/README.md)
3. Ensure model was converted properly

### Issue: Camera shows black screen

**Fix**:
1. Check camera permission in device settings
2. Restart the app
3. Try physical device instead of emulator

### Issue: No audio announcements

**Fix**:
1. Increase volume in settings
2. Check device volume is not muted
3. Verify detections are appearing (check console logs)
4. Ensure confidence threshold isn't too high

### Issue: TypeScript errors

**Fix**:
```powershell
npm install --save-dev @types/react @types/react-native
```

## 📝 Development Tips

### Viewing Logs

```powershell
# View all logs
npm start

# Then press 'j' to open debugger
```

### Hot Reload

- Shake device or press `Ctrl+M` (Android) / `Cmd+D` (iOS)
- Select "Enable Fast Refresh"
- Changes apply automatically

### Testing Without Model

If you don't have a model yet, you can:
1. Comment out model loading in `ModelService.ts`
2. Return mock detections for UI testing
3. Focus on building UI/UX first

### Debugging Detection

Add console logs in `HomeScreen.tsx`:

```typescript
const handleDetections = (rawDetections: Detection[]) => {
  console.log('Detections received:', rawDetections.length);
  // ... rest of code
};
```

## 🎯 Next Steps

1. **Calibrate Distance Estimation**: Adjust formulas in `distanceEstimation.ts` based on real-world testing
2. **Customize Audio Messages**: Edit `HAZARD_GUIDANCE` in `constants/classes.ts`
3. **Add More Classes**: Train model with additional custom classes
4. **Optimize Performance**: Reduce FPS or model size if too slow
5. **Add Vibration Patterns**: Customize haptic feedback in `AudioService.ts`

## 🚢 Building for Production

### iOS (requires macOS and Apple Developer account)

```powershell
expo build:ios
```

### Android

```powershell
expo build:android
```

Follow Expo's prompts to generate APK or AAB.

## 📞 Need Help?

1. Check README.md for detailed documentation
2. Review code comments in source files
3. Check Expo documentation: https://docs.expo.dev
4. Test on physical device (emulators have limitations)

---

**Happy building! 🎉**

Remember: This app can genuinely help visually impaired users navigate safely. Test thoroughly and consider feedback from the community.
