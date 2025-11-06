import React from 'react';
import { View, Text, StyleSheet, Switch, ScrollView } from 'react-native';
import { AppSettings } from '../../types/detection.types';
import { DEFAULT_SETTINGS } from '../../constants/classes';

interface SettingsPanelProps {
  settings: AppSettings;
  onSettingsChange: (settings: AppSettings) => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  settings,
  onSettingsChange,
}) => {
  const updateSetting = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    onSettingsChange({ ...settings, [key]: value });
  };

  return (
    <ScrollView style={styles.container} accessible={true}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Detection Settings</Text>
        
        <View style={styles.settingRow}>
          <Text style={styles.settingLabel}>
            Confidence Threshold: {Math.round(settings.confidenceThreshold * 100)}%
          </Text>
          <Text style={styles.settingHint} accessibilityHint="Swipe to adjust">
            Minimum confidence for detections
          </Text>
        </View>

        <View style={styles.settingRow}>
          <Text style={styles.settingLabel}>
            Detection Speed: {settings.detectionFPS} FPS
          </Text>
          <Text style={styles.settingHint}>
            Higher is faster but uses more battery
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Audio Settings</Text>
        
        <View style={styles.settingRow}>
          <Text style={styles.settingLabel}>
            Volume: {Math.round(settings.audioVolume * 100)}%
          </Text>
        </View>

        <View style={styles.settingRow}>
          <Text style={styles.settingLabel}>
            Speech Rate: {settings.speechRate.toFixed(1)}x
          </Text>
          <Text style={styles.settingHint}>
            1.0 is normal speed
          </Text>
        </View>

        <View style={styles.settingRow}>
          <Text style={styles.settingLabel}>
            Cooldown: {settings.cooldownSeconds}s
          </Text>
          <Text style={styles.settingHint}>
            Time between repeated announcements
          </Text>
        </View>

        <View style={styles.settingRow}>
          <View style={styles.switchRow}>
            <Text style={styles.settingLabel}>High Priority Only</Text>
            <Switch
              value={settings.enableHighPriorityOnly}
              onValueChange={(value) => updateSetting('enableHighPriorityOnly', value)}
              accessibilityLabel="High priority only toggle"
              accessibilityHint="Only announce critical hazards"
            />
          </View>
          <Text style={styles.settingHint}>
            Only announce critical hazards
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Feedback</Text>
        
        <View style={styles.settingRow}>
          <View style={styles.switchRow}>
            <Text style={styles.settingLabel}>Haptic Feedback</Text>
            <Switch
              value={settings.enableHaptics}
              onValueChange={(value) => updateSetting('enableHaptics', value)}
              accessibilityLabel="Haptic feedback toggle"
              accessibilityHint="Enable vibration for alerts"
            />
          </View>
          <Text style={styles.settingHint}>
            Vibration alerts for detections
          </Text>
        </View>

        <View style={styles.settingRow}>
          <View style={styles.switchRow}>
            <Text style={styles.settingLabel}>Voice Commands</Text>
            <Switch
              value={settings.enableVoiceCommands}
              onValueChange={(value) => updateSetting('enableVoiceCommands', value)}
              accessibilityLabel="Voice commands toggle"
              accessibilityHint="Control app with voice"
            />
          </View>
          <Text style={styles.settingHint}>
            Control app with voice commands
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Announcement Mode</Text>
        
        <Text style={styles.settingLabel}>
          Current: {settings.announcementMode.replace('-', ' ')}
        </Text>
        <Text style={styles.settingHint}>
          Detailed: Full guidance with directions{'\n'}
          Brief: Short announcements{'\n'}
          Alerts Only: Critical warnings only
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  section: {
    paddingVertical: 20,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFF',
    marginBottom: 16,
  },
  settingRow: {
    marginBottom: 20,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  settingLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFF',
    marginBottom: 4,
  },
  settingHint: {
    fontSize: 14,
    color: '#AAA',
    lineHeight: 20,
  },
});

export default SettingsPanel;
