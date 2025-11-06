# Model Setup Instructions - TFLite Version

## 📦 Required File

Place your trained YOLOv8 TensorFlow Lite model in this directory:

**`navigation_model.tflite`** - Your trained YOLOv8 model file

## ✅ Setup Steps

### 1. Rename Your Model

Rename your `.tflite` file to exactly: **`navigation_model.tflite`**

### 2. Copy to This Folder

```powershell
# Windows PowerShell
copy "path\to\your\model.tflite" "assets\models\navigation_model.tflite"

# Example
copy "C:\Users\YourName\Downloads\best.tflite" "assets\models\navigation_model.tflite"
```

### 3. Verify File Exists

```powershell
ls assets\models\
# Should show: navigation_model.tflite
```

### 4. Install Dependencies & Run

```powershell
npm install
npx expo prebuild
npm run android   # For Android
npm run ios       # For iOS (macOS only)
```

That's it! No conversion needed. 🎉

## 📋 Model Requirements

Your `.tflite` model should meet these specifications:

### Input
- **Shape**: [1, 640, 640, 3] (batch, height, width, channels)
- **Type**: Float32 or UInt8 (quantized)
- **Format**: RGB image normalized to 0-1 (float) or 0-255 (uint8)

### Output
- **Format**: YOLOv8 detection format
- **Shape**: [1, 88, 8400] or [1, 8400, 88]
  - 88 = 4 bbox coords + 83 class scores + 1 objectness
  - 8400 = number of anchor predictions
- **Classes**: 83 total
  - 0-79: COCO classes (person, car, dog, etc.)
  - 80: ascending_stairs
  - 81: descending_stairs  
  - 82: zebra_crossing

## 🔍 Verify Your Model

Check model details using Python:

```python
import tensorflow as tf

# Load interpreter
interpreter = tf.lite.Interpreter(model_path='navigation_model.tflite')
interpreter.allocate_tensors()

# Check input details
input_details = interpreter.get_input_details()
print("Input shape:", input_details[0]['shape'])
print("Input type:", input_details[0]['dtype'])

# Check output details
output_details = interpreter.get_output_details()
print("Output shape:", output_details[0]['shape'])
print("Output type:", output_details[0]['dtype'])

# Expected output:
# Input shape: [1, 640, 640, 3]
# Output shape: [1, 88, 8400] or [1, 8400, 88]
```

## 📱 Advantages of TFLite

✅ **Smaller file size** (~10-20MB vs 50-100MB for TensorFlow.js)  
✅ **Faster inference** (~100-300ms vs 500-1000ms)  
✅ **Lower battery consumption** (optimized for mobile)  
✅ **Better memory usage** (lower RAM footprint)  
✅ **Native mobile performance** (hardware acceleration)  
✅ **No conversion needed** (use .tflite directly)

## 🎯 Model Export Reference

If you need to export your YOLOv8 model to TFLite:

```python
from ultralytics import YOLO

# Load your trained model
model = YOLO('path/to/best.pt')

# Export to TFLite
model.export(
    format='tflite',
    imgsz=640,
    int8=False,     # Set True for quantized model (smaller, faster)
    optimize=True
)

# This creates: best_saved_model/best_float32.tflite
# Rename it to: navigation_model.tflite
```

### Quantized Model (Recommended for Performance)

```python
model.export(
    format='tflite',
    imgsz=640,
    int8=True,      # INT8 quantization
    optimize=True
)
# Results in ~3-5MB model with faster inference!
```

## 🚨 Troubleshooting

### "Model not found" Error

```powershell
# Check if file exists
ls assets\models\navigation_model.tflite

# Check file size (should be 5-50 MB)
(Get-Item assets\models\navigation_model.tflite).length / 1MB
```

**Solution**: Ensure file name is exactly `navigation_model.tflite`

### "Invalid model format" Error

**Cause**: Model is not YOLOv8 TFLite format  
**Solution**: Re-export from YOLOv8 using the command above

### "Wrong input shape" Error

**Cause**: Model trained with different image size  
**Solution**: Re-export with `imgsz=640`

```python
model.export(format='tflite', imgsz=640)
```

### Performance Too Slow

**Solutions**:
1. Use quantized (int8) model
2. Reduce detection FPS in settings (default: 2 FPS)
3. Use smaller YOLOv8 variant (yolov8n is smallest)

```python
# Use nano model for best performance
from ultralytics import YOLO
model = YOLO('yolov8n.pt')  # Nano variant
model.train(data='your_data.yaml', epochs=50)
model.export(format='tflite', imgsz=640, int8=True)
```

## 📚 Additional Resources

- [YOLOv8 Export Guide](https://docs.ultralytics.com/modes/export/)
- [TFLite Optimization](https://www.tensorflow.org/lite/performance/best_practices)
- [Vision Camera Docs](https://react-native-vision-camera.com/)

---

## ✨ Quick Start

```powershell
# 1. Copy your model
copy "your_model.tflite" "assets\models\navigation_model.tflite"

# 2. Install dependencies
npm install

# 3. Build native code
npx expo prebuild

# 4. Run on Android
npm run android

# Or iOS (macOS only)
npm run ios
```

**Your TFLite model is ready to use!** 🚀

---

**Note**: The model file is NOT included in version control due to size. You must provide your own trained YOLOv8 .tflite model.
