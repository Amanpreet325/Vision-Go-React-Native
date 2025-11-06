import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, StatusBar } from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import AccessibleButton from '../components/UI/AccessibleButton';
import { DetectionHistory } from '../types/detection.types';
import AsyncStorage from '@react-native-async-storage/async-storage';
import AudioService from '../services/AudioService';

type RootStackParamList = {
  Home: undefined;
  Settings: undefined;
  History: undefined;
};

type HistoryScreenNavigationProp = StackNavigationProp<RootStackParamList, 'History'>;

interface HistoryScreenProps {
  navigation: HistoryScreenNavigationProp;
}

export const HistoryScreen: React.FC<HistoryScreenProps> = ({ navigation }) => {
  const [history, setHistory] = useState<DetectionHistory[]>([]);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      const savedHistory = await AsyncStorage.getItem('detection_history');
      if (savedHistory) {
        setHistory(JSON.parse(savedHistory));
      }
    } catch (error) {
      console.error('Error loading history:', error);
    }
  };

  const clearHistory = async () => {
    try {
      await AsyncStorage.removeItem('detection_history');
      setHistory([]);
      await AudioService.speakImmediate('History cleared');
    } catch (error) {
      console.error('Error clearing history:', error);
    }
  };

  const formatTimestamp = (timestamp: number): string => {
    const date = new Date(timestamp);
    return date.toLocaleString();
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      <View style={styles.header}>
        <Text style={styles.title} accessible={true}>
          Detection History
        </Text>
      </View>

      <ScrollView style={styles.scrollView} accessible={true}>
        {history.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText} accessible={true}>
              No detection history yet.{'\n'}
              Start detecting to see your history here.
            </Text>
          </View>
        ) : (
          history.map((entry) => (
            <View
              key={entry.id}
              style={styles.historyCard}
              accessible={true}
              accessibilityLabel={`Detection from ${formatTimestamp(entry.timestamp)}`}
            >
              <Text style={styles.timestamp}>{formatTimestamp(entry.timestamp)}</Text>
              
              <View style={styles.detectionList}>
                <Text style={styles.detectionCount} accessible={true}>
                  {entry.detections.length} object{entry.detections.length !== 1 ? 's' : ''} detected
                </Text>
                
                {entry.detections.slice(0, 5).map((detection, index) => (
                  <Text key={index} style={styles.detectionItem}>
                    • {detection.className} ({Math.round(detection.confidence * 100)}%)
                  </Text>
                ))}
                
                {entry.detections.length > 5 && (
                  <Text style={styles.moreText}>
                    + {entry.detections.length - 5} more
                  </Text>
                )}
              </View>

              {entry.audioMessages.length > 0 && (
                <View style={styles.messagesSection}>
                  <Text style={styles.messagesTitle}>Announcements:</Text>
                  {entry.audioMessages.map((message, index) => (
                    <Text key={index} style={styles.messageText}>
                      "{message}"
                    </Text>
                  ))}
                </View>
              )}
            </View>
          ))
        )}
      </ScrollView>

      <View style={styles.controls}>
        {history.length > 0 && (
          <AccessibleButton
            title="Clear History"
            onPress={clearHistory}
            variant="danger"
            size="medium"
          />
        )}
        
        <AccessibleButton
          title="Back to Home"
          onPress={() => navigation.goBack()}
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
  header: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#FFF',
  },
  scrollView: {
    flex: 1,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
    minHeight: 300,
  },
  emptyText: {
    fontSize: 18,
    color: '#AAA',
    textAlign: 'center',
    lineHeight: 28,
  },
  historyCard: {
    backgroundColor: '#1C1C1E',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#333',
  },
  timestamp: {
    fontSize: 14,
    color: '#AAA',
    marginBottom: 12,
  },
  detectionList: {
    marginBottom: 12,
  },
  detectionCount: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFF',
    marginBottom: 8,
  },
  detectionItem: {
    fontSize: 16,
    color: '#DDD',
    marginLeft: 8,
    marginVertical: 2,
  },
  moreText: {
    fontSize: 14,
    color: '#AAA',
    fontStyle: 'italic',
    marginLeft: 8,
    marginTop: 4,
  },
  messagesSection: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#333',
  },
  messagesTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
    marginBottom: 8,
  },
  messageText: {
    fontSize: 14,
    color: '#AAA',
    fontStyle: 'italic',
    marginLeft: 8,
    marginVertical: 2,
  },
  controls: {
    padding: 20,
    gap: 16,
    backgroundColor: '#000',
    borderTopWidth: 1,
    borderTopColor: '#333',
  },
});

export default HistoryScreen;
