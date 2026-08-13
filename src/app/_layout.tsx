import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from 'src/features/auth/authprovider';
import { ObjectDetectionProvider } from 'src/features/Object-detection/ObjectDetectionProvider';
import { SignRecognitionProvider } from 'src/features/Sign-Recognisation/SignRecognisationProvider';
import { LearningProvider } from 'src/features/learning/LearningProvider';
import { CommunityProvider } from 'src/features/community/CommunityProvider'; 
import { AppSettingsProvider } from '../context/AppSettingsContext';
import { useTheme } from 'src/constants/theme';

// Composant séparé pour accéder au thème
function RootLayoutContent() {
  const { isDark } = useTheme();

  return (
    <>
      <StatusBar
        style={isDark ? 'light' : 'dark'}
        translucent
        backgroundColor="transparent"
      />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(app)" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AuthProvider>
          <AppSettingsProvider>
            <ObjectDetectionProvider>
              <SignRecognitionProvider>
                <LearningProvider>
                  <CommunityProvider>  
                    <RootLayoutContent />
                  </CommunityProvider>
                </LearningProvider>
              </SignRecognitionProvider>
            </ObjectDetectionProvider>
          </AppSettingsProvider>
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}