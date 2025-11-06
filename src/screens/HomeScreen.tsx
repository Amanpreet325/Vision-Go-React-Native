import React, { useState, useEffect } from 'react';
import { View, StyleSheet, StatusBar, SafeAreaView } from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import CameraView from '../components/Camera/CameraView';
import DetectionOverlay from '../components/Camera/DetectionOverlay';
import AudioFeedback from '../components/Audio/AudioFeedback';
import VoiceControl from '../components/UI/VoiceControl';
import AccessibleButton from '../components/UI/AccessibleButton';
import { Detection, AppSettings } from '../types/detection.types';
import DetectionService from '../services/DetectionService';
import AudioService from '../services/AudioService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_SETTINGS } from '../constants/classes';

type RootStackParamList = {
  Home: undefined;
  Settings: undefined;
  History: undefined;
};

type HomeScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Home'>;

interface HomeScreenProps {
  navigation: HomeScreenNavigationProp;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({ navigation }) => {
  const [isDetectionActive, setIsDetectionActive] = useState(false);
  const [detections, setDetections] = useState<Detection[]>([]);
  const [previousDetections, setPreviousDetections] = useState<Detection[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  // Load settings from storage
  useEffect(() => {
    loadSettings();
  }, []);

  // Configure audio service when settings change
  useEffect(() => {
    AudioService.configure({
      volume: settings.audioVolume,
      speechRate: settings.speechRate,
      baseCooldown: settings.cooldownSeconds,
      enableHaptics: settings.enableHaptics,
    });
  }, [settings]);

  const loadSettings = async () => {
    try {
      const savedSettings = await AsyncStorage.getItem('app_settings');
      if (savedSettings) {
        setSettings(JSON.parse(savedSettings));
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  };

  const handleDetections = (rawDetections: Detection[]) => {
    // Process detections
    const { filtered, grouped, mostCritical, hasChanged } = DetectionService.processDetections(
      rawDetections,
      settings.confidenceThreshold,
      previousDetections
    );

    // Only update if significant change
    if (hasChanged || filtered.length > 0) {
      setDetections(filtered);
      setPreviousDetections(filtered);
    }
  };

  const toggleDetection = async () => {
    if (isDetectionActive) {
      // Stop detection
      setIsDetectionActive(false);
      await AudioService.stop();
      await AudioService.speakImmediate('Detection stopped');
    } else {
      // Start detection
      setIsDetectionActive(true);
      AudioService.resetCooldowns();
      await AudioService.speakImmediate('Detection started');
    }
  };

  const handleVoiceCommand = async (command: string) => {
    switch (command) {
      case 'START_DETECTION':
        if (!isDetectionActive) {
          setIsDetectionActive(true);
          AudioService.resetCooldowns();
        }
        break;
      case 'STOP_DETECTION':
      case 'PAUSE':
        if (isDetectionActive) {
          setIsDetectionActive(false);
          await AudioService.stop();
        }
        break;
      case 'RESUME':
        if (!isDetectionActive) {
          setIsDetectionActive(true);
        }
        break;
      case 'OPEN_SETTINGS':
        navigation.navigate('Settings');
        break;
      case 'OPEN_HISTORY':
        navigation.navigate('History');
        break;
      case 'HELP':
        await AudioService.speakImmediate(
          'Voice commands: Start detection, Stop detection, Settings, History. ' +
          'Tap the screen with two fingers to start or stop detection.'
        );
        break;
      case 'VOLUME_UP':
        const newVolumeUp = Math.min(1.0, settings.audioVolume + 0.1);
        setSettings({ ...settings, audioVolume: newVolumeUp });
        await AudioService.speakImmediate(`Volume ${Math.round(newVolumeUp * 100)} percent`);
        break;
      case 'VOLUME_DOWN':
        const newVolumeDown = Math.max(0.0, settings.audioVolume - 0.1);
        setSettings({ ...settings, audioVolume: newVolumeDown });
        await AudioService.speakImmediate(`Volume ${Math.round(newVolumeDown * 100)} percent`);
        break;
      case 'SPEECH_FASTER':
        const newRateUp = Math.min(2.0, settings.speechRate + 0.1);
        setSettings({ ...settings, speechRate: newRateUp });
        await AudioService.speakImmediate('Speech rate increased');
        break;
      case 'SPEECH_SLOWER':
        const newRateDown = Math.max(0.5, settings.speechRate - 0.1);
        setSettings({ ...settings, speechRate: newRateDown });
        await AudioService.speakImmediate('Speech rate decreased');
        break;
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Camera View */}
      <CameraView
        onDetections={handleDetections}
        isActive={isDetectionActive}
        detectionFPS={settings.detectionFPS}
        confidenceThreshold={settings.confidenceThreshold}
      />

      {/* Detection Overlay */}
      <DetectionOverlay detections={detections} showLabels={true} />

      {/* Audio Feedback */}
      <AudioFeedback
        detections={detections}
        announcementMode={settings.announcementMode}
        isEnabled={isDetectionActive}
      />

      {/* Voice Control */}
      <VoiceControl
        onCommand={handleVoiceCommand}
        isEnabled={settings.enableVoiceCommands && isDetectionActive}
      />

      {/* Control Buttons */}
      <View style={styles.controls}>
        <AccessibleButton
          title={isDetectionActive ? 'Stop Detection' : 'Start Detection'}
          onPress={toggleDetection}
          variant={isDetectionActive ? 'danger' : 'primary'}
          size="large"
          accessibilityLabel={isDetectionActive ? 'Stop detection' : 'Start detection'}
          accessibilityHint={
            isDetectionActive
              ? 'Double tap to stop object detection'
              : 'Double tap to start object detection'
          }
        />

        <View style={styles.buttonRow}>
          <AccessibleButton
            title="Settings"
            onPress={() => navigation.navigate('Settings')}
            variant="secondary"
            size="medium"
            style={styles.sideButton}
            accessibilityLabel="Settings"
            accessibilityHint="Double tap to open settings"
          />
          
          <AccessibleButton
            title="History"
            onPress={() => navigation.navigate('History')}
            variant="secondary"
            size="medium"
            style={styles.sideButton}
            accessibilityLabel="History"
            accessibilityHint="Double tap to view detection history"
          />
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  controls: {
    position: 'absolute',
    bottom: 40,
    left: 20,
    right: 20,
    gap: 16,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 16,
  },
  sideButton: {
    flex: 1,
  },
});

export default HomeScreen;
