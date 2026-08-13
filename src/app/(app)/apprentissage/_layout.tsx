// src/app/(app)/apprentissage/_layout.tsx
import { Stack } from 'expo-router';

export default function ApprentissageLayout() {
  return (
    <Stack>
      <Stack.Screen 
        name="index" 
        options={{ 
          headerShown: false,
          title: 'Apprentissage' 
        }} 
      />
      <Stack.Screen 
        name="lesson/[id]" 
        options={{ 
          headerShown: false,
          title: 'Leçon' 
        }} 
      />
      <Stack.Screen 
        name="category/[id]" 
        options={{ 
          headerShown: false,
          title: 'Catégorie' 
        }} 
      />
      <Stack.Screen 
        name="video-feed" 
        options={{ 
          headerShown: false,
          title: 'Vidéos' 
        }} 
      />
    </Stack>
  );
}