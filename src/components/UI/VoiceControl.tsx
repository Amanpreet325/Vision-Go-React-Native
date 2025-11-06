import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import Voice, { SpeechResultsEvent, SpeechErrorEvent } from '@react-native-voice/voice';
import AudioService from '../../services/AudioService';

interface VoiceControlProps {
  onCommand: (command: string) => void;
  isEnabled: boolean;
}

const VOICE_COMMANDS = {
  'start detection': 'START_DETECTION',
  'stop detection': 'STOP_DETECTION',
  'pause': 'PAUSE',
  'resume': 'RESUME',
  'settings': 'OPEN_SETTINGS',
  'history': 'OPEN_HISTORY',
  'help': 'HELP',
  'increase volume': 'VOLUME_UP',
  'decrease volume': 'VOLUME_DOWN',
  'faster speech': 'SPEECH_FASTER',
  'slower speech': 'SPEECH_SLOWER',
};

export const VoiceControl: React.FC<VoiceControlProps> = ({ onCommand, isEnabled }) => {
  const [isListening, setIsListening] = useState(false);
  const [recognizedText, setRecognizedText] = useState('');

  useEffect(() => {
    // Set up voice recognition handlers
    Voice.onSpeechStart = onSpeechStart;
    Voice.onSpeechEnd = onSpeechEnd;
    Voice.onSpeechResults = onSpeechResults;
    Voice.onSpeechError = onSpeechError;

    return () => {
      Voice.destroy().then(Voice.removeAllListeners);
    };
  }, []);

  useEffect(() => {
    if (isEnabled) {
      startListening();
    } else {
      stopListening();
    }
  }, [isEnabled]);

  const onSpeechStart = () => {
    setIsListening(true);
    console.log('Voice recognition started');
  };

  const onSpeechEnd = () => {
    setIsListening(false);
    console.log('Voice recognition ended');
    
    // Restart listening if still enabled
    if (isEnabled) {
      setTimeout(() => startListening(), 500);
    }
  };

  const onSpeechResults = (event: SpeechResultsEvent) => {
    const results = event.value || [];
    if (results.length > 0) {
      const spokenText = results[0].toLowerCase();
      setRecognizedText(spokenText);
      processCommand(spokenText);
    }
  };

  const onSpeechError = (event: SpeechErrorEvent) => {
    console.error('Speech recognition error:', event.error);
    setIsListening(false);
    
    // Retry listening
    if (isEnabled) {
      setTimeout(() => startListening(), 1000);
    }
  };

  const processCommand = (spokenText: string) => {
    // Find matching command
    for (const [phrase, commandAction] of Object.entries(VOICE_COMMANDS)) {
      if (spokenText.includes(phrase)) {
        console.log(`Voice command detected: ${phrase} -> ${commandAction}`);
        
        // Provide audio feedback
        AudioService.speakImmediate(`${phrase} activated`);
        
        // Execute command
        onCommand(commandAction);
        return;
      }
    }

    // No command matched
    console.log('No matching command:', spokenText);
  };

  const startListening = async () => {
    try {
      await Voice.start('en-US');
      console.log('Started listening for voice commands');
    } catch (error) {
      console.error('Error starting voice recognition:', error);
    }
  };

  const stopListening = async () => {
    try {
      await Voice.stop();
      setIsListening(false);
      console.log('Stopped listening for voice commands');
    } catch (error) {
      console.error('Error stopping voice recognition:', error);
    }
  };

  // This component doesn't render UI (voice is background functionality)
  return null;
};

export default VoiceControl;
