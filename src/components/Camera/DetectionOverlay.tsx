import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { Detection } from '../../types/detection.types';
import { PRIORITY_COLORS } from '../../constants/classes';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface DetectionOverlayProps {
  detections: Detection[];
  showLabels?: boolean;
}

export const DetectionOverlay: React.FC<DetectionOverlayProps> = ({
  detections,
  showLabels = true,
}) => {
  return (
    <View style={styles.container} pointerEvents="none">
      {detections.map((detection, index) => {
        const { boundingBox, className, confidence, priority } = detection;
        
        // Convert normalized coordinates (0-1) to screen coordinates
        const left = boundingBox.x * SCREEN_WIDTH;
        const top = boundingBox.y * SCREEN_HEIGHT;
        const width = boundingBox.width * SCREEN_WIDTH;
        const height = boundingBox.height * SCREEN_HEIGHT;

        const boxColor = PRIORITY_COLORS[priority];

        return (
          <View
            key={`detection-${index}`}
            style={[
              styles.boundingBox,
              {
                left,
                top,
                width,
                height,
                borderColor: boxColor,
              },
            ]}
          >
            {showLabels && (
              <View style={[styles.label, { backgroundColor: boxColor }]}>
                <Text style={styles.labelText}>
                  {className} {Math.round(confidence * 100)}%
                </Text>
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 10,
  },
  boundingBox: {
    position: 'absolute',
    borderWidth: 3,
    borderStyle: 'solid',
  },
  label: {
    position: 'absolute',
    top: -25,
    left: 0,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  labelText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '700',
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
});

export default DetectionOverlay;
