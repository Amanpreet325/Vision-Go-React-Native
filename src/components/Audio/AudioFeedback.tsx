import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Detection } from '../../types/detection.types';
import AudioService from '../../services/AudioService';
import { generateGuidanceMessage } from '../../utils/navigationGuidance';

interface AudioFeedbackProps {
  detections: Detection[];
  announcementMode: 'detailed' | 'brief' | 'alerts-only';
  isEnabled: boolean;
}

/**
 * Component that manages audio feedback for detections
 * Converts detections to speech announcements
 */
export const AudioFeedback: React.FC<AudioFeedbackProps> = ({
  detections,
  announcementMode,
  isEnabled,
}) => {
  useEffect(() => {
    if (!isEnabled || detections.length === 0) {
      return;
    }

    // Generate and announce messages for each detection
    detections.forEach((detection) => {
      const message = generateGuidanceMessage(detection, announcementMode);
      
      if (message) {
        AudioService.announceAlert(
          message,
          detection.className,
          detection.priority,
          detection.direction,
          detection.distanceLevel
        );
      }
    });
  }, [detections, announcementMode, isEnabled]);

  // This component doesn't render anything visible
  return null;
};

const styles = StyleSheet.create({
  // No visual styles needed for audio-only component
});

export default AudioFeedback;
