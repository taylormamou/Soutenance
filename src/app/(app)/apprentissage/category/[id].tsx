import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useTheme } from 'src/constants/theme';
import { useLearningContext } from 'src/features/learning/LearningProvider';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native';
import { useFonts, Sora_300Light, Sora_400Regular, Sora_600SemiBold, Sora_800ExtraBold } from '@expo-google-fonts/sora';
import { useRef, useEffect } from 'react';
import { Animated } from 'react-native';

const CATEGORY_META: Record<string, { label: string; emoji: string; color: string[] }> = {
  alphabet:    { label: 'Alphabet',    emoji: '🔤', color: ['#6366F1', '#4338CA'] },
  nombres:     { label: 'Nombres',     emoji: '🔢', color: ['#0EA5E9', '#0369A1'] },
  salutations: { label: 'Salutations', emoji: '👋', color: ['#EC4899', '#BE185D'] },
  famille:     { label: 'Famille',     emoji: '👨‍👩‍👧', color: ['#a78bfa', '#7C3AED'] },
};

export default function CategoryScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { theme, isDark } = useTheme();
  const { getLessonsByCategory, progress } = useLearningContext();
  const lessons = getLessonsByCategory(id as string);
  const meta = CATEGORY_META[id] ?? { label: id, emoji: '📚', color: ['#6366F1', '#4338CA'] };
  const fade = useRef(new Animated.Value(0)).current;

  const [fontsLoaded] = useFonts({ Sora_300Light, Sora_400Regular, Sora_600SemiBold, Sora_800ExtraBold });

  useEffect(() => {
    if (fontsLoaded) Animated.timing(fade, { toValue: 1, duration: 500, useNativeDriver: true }).start();
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  const cardBg     = isDark ? 'rgba(255,255,255,0.04)' : theme.surface;
  const cardBorder = isDark ? 'rgba(255,255,255,0.08)' : theme.border;
  const completedCount = lessons.filter(l => progress.completedLessons.includes(l.id)).length;

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <SafeAreaView style={{ flex: 1 }}>
        <Animated.ScrollView style={{ opacity: fade }} showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 110 }}>

          {/* Hero header */}
          <LinearGradient
            colors={meta.color as [string, string]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={{ padding: 24, paddingTop: 20, paddingBottom: 32, position: 'relative', overflow: 'hidden' }}
          >
            <View style={{
              position: 'absolute', width: 180, height: 180, borderRadius: 90,
              backgroundColor: 'rgba(255,255,255,0.1)', top: -60, right: -50,
            }} />

            <TouchableOpacity
              onPress={() => router.back()}
              style={{
                width: 38, height: 38, borderRadius: 11,
                backgroundColor: 'rgba(255,255,255,0.2)',
                alignItems: 'center', justifyContent: 'center', marginBottom: 20,
              }}
            >
              <Ionicons name="arrow-back" size={18} color="#fff" />
            </TouchableOpacity>

            <Text style={{ fontSize: 44, marginBottom: 8 }}>{meta.emoji}</Text>
            <Text style={{ fontFamily: 'Sora_800ExtraBold', fontSize: 26, color: '#fff', letterSpacing: -0.5 }}>
              {meta.label}
            </Text>
            <Text style={{ fontFamily: 'Sora_300Light', fontSize: 13, color: 'rgba(255,255,255,0.75)', marginTop: 4 }}>
              {completedCount}/{lessons.length} leçons complétées
            </Text>

            {/* Barre progression */}
            <View style={{ marginTop: 16, height: 4, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 2, overflow: 'hidden' }}>
              <View style={{
                width: lessons.length > 0 ? `${(completedCount / lessons.length) * 100}%` : '0%',
                height: '100%', backgroundColor: '#fff', borderRadius: 2,
              }} />
            </View>
          </LinearGradient>

          {/* Liste leçons */}
          <View style={{ padding: 20, gap: 10 }}>
            <Text style={{ fontFamily: 'Sora_600SemiBold', fontSize: 15, color: theme.textPrimary, marginBottom: 4 }}>
              Leçons
            </Text>
            {lessons.map((item, index) => {
              const isCompleted = progress.completedLessons.includes(item.id);
              return (
                <TouchableOpacity
                  key={item.id}
                  onPress={() => router.push(`/apprentissage/lesson/${item.id}`)}
                  activeOpacity={0.85}
                  style={{
                    backgroundColor: cardBg, borderWidth: 1,
                    borderColor: isCompleted ? (meta.color[0] + '40') : cardBorder,
                    borderRadius: 16, padding: 16,
                    flexDirection: 'row', alignItems: 'center', gap: 14,
                  }}
                >
                  <View style={{
                    width: 46, height: 46, borderRadius: 13,
                    backgroundColor: meta.color[0] + '18',
                    alignItems: 'center', justifyContent: 'center',
                  }}>
                    <Text style={{ fontSize: 22 }}>{item.signe}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontFamily: 'Sora_600SemiBold', fontSize: 15, color: theme.textPrimary }}>
                      {item.title}
                    </Text>
                    <Text style={{ fontFamily: 'Sora_300Light', fontSize: 12, color: theme.textSecondary, marginTop: 2 }}>
                      {item.traduction}
                    </Text>
                  </View>
                  {isCompleted
                    ? <Ionicons name="checkmark-circle" size={24} color="#10B981" />
                    : <View style={{
                        width: 28, height: 28, borderRadius: 8,
                        backgroundColor: cardBorder,
                        alignItems: 'center', justifyContent: 'center',
                      }}>
                        <Text style={{ fontFamily: 'Sora_600SemiBold', fontSize: 11, color: theme.textSecondary }}>
                          {index + 1}
                        </Text>
                      </View>
                  }
                </TouchableOpacity>
              );
            })}
          </View>

        </Animated.ScrollView>
      </SafeAreaView>
    </View>
  );
}