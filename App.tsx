import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import HomeScreen from './src/screens/HomeScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import { StatusBar } from 'react-native';
import ModelService from './src/services/ModelService';

export type RootStackParamList = {
  Home: undefined;
  Settings: undefined;
  History: undefined;
};

const Stack = createStackNavigator<RootStackParamList>();

export default function App() {
  const [isReady, setIsReady] = React.useState(false);

  useEffect(() => {
    // Initialize TFLite Model
    const initTFLite = async () => {
      try {
        await ModelService.initialize();
        console.log('✅ ModelService initialized successfully');
        setIsReady(true);
      } catch (error) {
        console.error('❌ Error initializing ModelService:', error);
        setIsReady(true); // Continue anyway to show UI
      }
    };

    initTFLite();
  }, []);

  if (!isReady) {
    // Show loading screen while TFLite initializes
    return null;
  }

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#000" />
      <NavigationContainer>
        <Stack.Navigator
          initialRouteName="Home"
          screenOptions={{
            headerStyle: {
              backgroundColor: '#000',
              borderBottomWidth: 1,
              borderBottomColor: '#333',
            },
            headerTintColor: '#FFF',
            headerTitleStyle: {
              fontWeight: '700',
              fontSize: 20,
            },
            headerBackTitle: 'Back',
            cardStyle: {
              backgroundColor: '#000',
            },
          }}
        >
          <Stack.Screen
            name="Home"
            component={HomeScreen}
            options={{
              title: 'Vision GO',
              headerShown: true,
            }}
          />
          <Stack.Screen
            name="Settings"
            component={SettingsScreen}
            options={{
              title: 'Settings',
              headerShown: true,
            }}
          />
          <Stack.Screen
            name="History"
            component={HistoryScreen}
            options={{
              title: 'Detection History',
              headerShown: true,
            }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </>
  );
}
