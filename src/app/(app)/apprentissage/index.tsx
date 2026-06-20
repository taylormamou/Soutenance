import { View, Text, ScrollView, TouchableOpacity, Animated } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from 'src/constants/theme';
import { useLearningContext } from 'src/features/learning/LearningProvider';
import { useRef, useEffect } from 'react';
import { useFonts, Sora_300Light, Sora_400Regular, Sora_600SemiBold, Sora_800ExtraBold } from '@expo-google-fonts/sora';
import { SafeAreaView } from 'react-native';

export default function LearningHome() {
  const router = useRouter();
  const { theme, isDark } = useTheme();
  const { progress, categories } = useLearningContext();
  const fade = useRef(new Animated.Value(0)).current;
  const slideY = useRef(new Animated.Value(20)).current;

  const [fontsLoaded] = useFonts({
    Sora_300Light, Sora_400Regular, Sora_600SemiBold, Sora_800ExtraBold,
  });

  useEffect(() => {
    if (!fontsLoaded) return;
    Animated.parallel([
      Animated.timing(fade,   { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.spring(slideY, { toValue: 0, friction: 10, tension: 65, useNativeDriver: true }),
    ]).start();
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  const cardBg     = isDark ? 'rgba(255,255,255,0.04)' : theme.surface;
  const cardBorder = isDark ? 'rgba(255,255,255,0.08)' : theme.border;
  const xpPercent  = Math.min((progress.totalXP / 800) * 100, 100);

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      {/* Lueur de fond */}
      <View style={{
        position: 'absolute', top: -80, alignSelf: 'center',
        width: 300, height: 300, borderRadius: 150,
        backgroundColor: isDark ? 'rgba(167,139,250,0.08)' : 'rgba(99,102,241,0.05)',
      }} />

      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingBottom: 110 }}>
          <Animated.View style={{ opacity: fade, transform: [{ translateY: slideY }] }}>

            {/* Header */}
            <View style={{ marginBottom: 28, marginTop: 10 }}>
              <Text style={{ fontFamily: 'Sora_300Light', fontSize: 13, color: theme.textSecondary, marginBottom: 4 }}>
                Bienvenue dans
              </Text>
              <Text style={{ fontFamily: 'Sora_800ExtraBold', fontSize: 30, color: theme.textPrimary, letterSpacing: -0.8 }}>
                Apprentissage{' '}
                <Text style={{ color: '#a78bfa' }}>LSF</Text>
              </Text>
            </View>

            {/* Carte XP */}
            <LinearGradient
              colors={['#7C3AED', '#a78bfa']}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
              style={{ borderRadius: 22, padding: 20, marginBottom: 24, overflow: 'hidden', position: 'relative' }}
            >
              <View style={{
                position: 'absolute', width: 160, height: 160, borderRadius: 80,
                backgroundColor: 'rgba(255,255,255,0.1)', top: -50, right: -40,
              }} />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <View>
                  <Text style={{ fontFamily: 'Sora_300Light', fontSize: 12, color: 'rgba(255,255,255,0.75)', marginBottom: 2 }}>
                    Niveau actuel
                  </Text>
                  <Text style={{ fontFamily: 'Sora_800ExtraBold', fontSize: 22, color: '#fff', letterSpacing: -0.5 }}>
                    {progress.currentLevel.toUpperCase()}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ fontFamily: 'Sora_300Light', fontSize: 12, color: 'rgba(255,255,255,0.75)' }}>Total XP</Text>
                  <Text style={{ fontFamily: 'Sora_800ExtraBold', fontSize: 22, color: '#fff' }}>{progress.totalXP}</Text>
                </View>
              </View>
              <View style={{ marginTop: 18 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                  <Text style={{ fontFamily: 'Sora_300Light', fontSize: 11, color: 'rgba(255,255,255,0.7)' }}>
                    Progression vers le niveau suivant
                  </Text>
                  <Text style={{ fontFamily: 'Sora_600SemiBold', fontSize: 11, color: '#fff' }}>
                    {Math.round(xpPercent)}%
                  </Text>
                </View>
                <View style={{ height: 6, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 3, overflow: 'hidden' }}>
                  <View style={{ width: `${xpPercent}%`, height: '100%', backgroundColor: '#fff', borderRadius: 3 }} />
                </View>
              </View>
            </LinearGradient>

            {/* Vidéo TikTok */}
            <TouchableOpacity
              onPress={() => router.push('/apprentissage/video-feed')}
              activeOpacity={0.88}
              style={{ marginBottom: 28 }}
            >
              <LinearGradient
                colors={['#EC4899', '#BE185D']}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                style={{ borderRadius: 20, padding: 20, flexDirection: 'row', alignItems: 'center', gap: 16, overflow: 'hidden' }}
              >
                <View style={{
                  position: 'absolute', width: 120, height: 120, borderRadius: 60,
                  backgroundColor: 'rgba(255,255,255,0.1)', top: -30, right: -30,
                }} />
                <View style={{
                  width: 52, height: 52, borderRadius: 16,
                  backgroundColor: 'rgba(255,255,255,0.2)',
                  alignItems: 'center', justifyContent: 'center',
                }}>
                  <Ionicons name="play-circle-outline" size={28} color="#fff" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: 'Sora_600SemiBold', fontSize: 16, color: '#fff' }}>Vidéos rapides</Text>
                  <Text style={{ fontFamily: 'Sora_300Light', fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 2 }}>
                    Scroll &amp; apprends en continu
                  </Text>
                </View>
                <View style={{ width: 30, height: 30, borderRadius: 9, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="arrow-forward" size={15} color="#fff" />
                </View>
              </LinearGradient>
            </TouchableOpacity>

            {/* Catégories */}
            <Text style={{ fontFamily: 'Sora_600SemiBold', fontSize: 16, color: theme.textPrimary, marginBottom: 14 }}>
              Cours par catégorie
            </Text>
            {categories.map((cat, i) => (
              <TouchableOpacity
                key={cat.id}
                onPress={() => router.push(`/(app)/apprentissage/category/${cat.id}`)}
                activeOpacity={0.85}
                style={{
                  backgroundColor: cardBg, borderWidth: 1, borderColor: cardBorder,
                  borderRadius: 18, padding: 16, marginBottom: 10,
                  flexDirection: 'row', alignItems: 'center', gap: 14,
                }}
              >
                <View style={{
                  width: 52, height: 52, borderRadius: 14,
                  backgroundColor: '#a78bfa18',
                  alignItems: 'center', justifyContent: 'center',
                }}>
                  <Text style={{ fontSize: 26 }}>{cat.emoji}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: 'Sora_600SemiBold', fontSize: 15, color: theme.textPrimary }}>{cat.title}</Text>
                  <Text style={{ fontFamily: 'Sora_300Light', fontSize: 12, color: theme.textSecondary, marginTop: 2 }}>
                    {cat.lessonCount} leçons
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={theme.textSecondary + '66'} />
              </TouchableOpacity>
            ))}

          </Animated.View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}