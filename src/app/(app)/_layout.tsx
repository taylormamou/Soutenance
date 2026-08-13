// src/app/(app)/_layout.tsx
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Platform } from 'react-native';
import { useFonts, Sora_400Regular, Sora_600SemiBold } from '@expo-google-fonts/sora';
import { useTheme } from 'src/constants/theme';

export default function AppLayout() {
  const { theme, isDark } = useTheme();
  const [fontsLoaded] = useFonts({ Sora_400Regular, Sora_600SemiBold });

  if (!fontsLoaded) return null;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          position: 'absolute',
          bottom: Platform.OS === 'ios' ? 2 : 8,
          left: 16,
          right: 16,
          height: 70,
          borderRadius: 10,
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: theme.border + '80',
          backgroundColor: theme.background,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 10 },
          shadowOpacity: isDark ? 0.45 : 0.18,
          shadowRadius: 20,
          elevation: 12,
        },
        tabBarLabelStyle: {
          fontFamily: 'Sora_600SemiBold',
          fontSize: 11,
          marginTop: 2,
        },
        tabBarActiveTintColor: '#a78bfa',
        tabBarInactiveTintColor: theme.textSecondary,
        tabBarHideOnKeyboard: true,
      }}
    >
      {/* ── Onglets visibles ── */}
      <Tabs.Screen
        name="index"
        options={{
          title: 'Accueil',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'home' : 'home-outline'} size={focused ? 26 : 22} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="scan/index"
        options={{
          title: 'Détection',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'eye' : 'eye-outline'} size={focused ? 26 : 22} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="mirror/index"
        options={{
          title: 'Miroir',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'hand-left' : 'hand-left-outline'} size={focused ? 26 : 22} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="chat/index"
        options={{
          title: 'Chat',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'chatbubbles' : 'chatbubbles-outline'} size={focused ? 26 : 22} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="apprentissage"
        options={{
          title: 'Apprendre',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'school' : 'school-outline'} size={focused ? 26 : 22} color={color} />
          ),
        }}
      />

      {/* ── Routes cachées ── */}
      <Tabs.Screen name="settings/index" options={{ href: null }} />
      <Tabs.Screen name="settings/appearance" options={{ href: null }} />
      <Tabs.Screen name="settings/language" options={{ href: null }} />
      <Tabs.Screen name="settings/privacy" options={{ href: null }} />
      <Tabs.Screen name="settings/help" options={{ href: null }} />
      <Tabs.Screen name="settings/about" options={{ href: null }} />
      <Tabs.Screen name="profile/index" options={{ href: null }} />
      <Tabs.Screen name="profile/edit" options={{ href: null }} />
      <Tabs.Screen name="profile/logout" options={{ href: null }} />
      <Tabs.Screen name="notification/index" options={{ href: null }} />
      <Tabs.Screen name="search/index" options={{ href: null }} />
      <Tabs.Screen name="translate/index" options={{ href: null }} />
      <Tabs.Screen name="chat/community" options={{ href: null }} />
      <Tabs.Screen name="chat/ai" options={{ href: null }} />
    </Tabs>
  );
}