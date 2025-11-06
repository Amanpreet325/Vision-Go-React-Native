import React, { useState, useEffect } from 'react';
import { View, StyleSheet, SafeAreaView, StatusBar } from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import SettingsPanel from '../components/UI/SettingsPanel';
import AccessibleButton from '../components/UI/AccessibleButton';
import { AppSettings } from '../types/detection.types';
import AsyncStorage from '@react-native-async-storage/async-storage';
import AudioService from '../services/AudioService';
import { DEFAULT_SETTINGS } from '../constants/classes';

type RootStackParamList = {
  Home: undefined;
  Settings: undefined;
  History: undefined;
};

type SettingsScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Settings'>;

interface SettingsScreenProps {
  navigation: SettingsScreenNavigationProp;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ navigation }) => {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  // Load settings on mount
  useEffect(() => {
    loadSettings();
  }, []);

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

  const saveSettings = async (newSettings: AppSettings) => {
    try {
      await AsyncStorage.setItem('app_settings', JSON.stringify(newSettings));
      setSettings(newSettings);
      await AudioService.speakImmediate('Settings saved');
    } catch (error) {
      console.error('Error saving settings:', error);
      await AudioService.speakImmediate('Error saving settings');
    }
  };

  const handleReset = async () => {
    await saveSettings(DEFAULT_SETTINGS);
    await AudioService.speakImmediate('Settings reset to default');
  };

  const handleBack = () => {
    navigation.goBack();
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      <SettingsPanel settings={settings} onSettingsChange={saveSettings} />

      <View style={styles.controls}>
        <AccessibleButton
          title="Reset to Default"
          onPress={handleReset}
          variant="danger"
          size="medium"
        />
        
        <AccessibleButton
          title="Back to Home"
          onPress={handleBack}
          variant="primary"
          size="large"
        />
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
    padding: 20,
    gap: 16,
    backgroundColor: '#000',
  },
});

export default SettingsScreen;
