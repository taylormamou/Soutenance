// src/app/(app)/index.tsx (accueil captivant)
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from 'src/constants/theme'; // Si tu as le theme.ts

export default function Home() {
  const { theme } = useTheme();
  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Text style={[styles.title, { color: theme.primary }]}>Bienvenue !</Text>
      <Text style={{ color: theme.textSecondary }}>Choisis un mode ci-dessous</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  title: { fontSize: 32, fontWeight: 'bold', marginBottom: 16 },
});