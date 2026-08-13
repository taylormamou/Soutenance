// app/(app)/apprentissage/lesson/[id].tsx
import { View, Text, TouchableOpacity, ScrollView, Alert, Animated, ActivityIndicator } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useTheme } from 'src/constants/theme';
import { useLearningContext } from 'src/features/learning/LearningProvider';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useState, useRef, useEffect } from 'react';
import { SafeAreaView } from 'react-native';
import { useFonts, Sora_300Light, Sora_400Regular, Sora_600SemiBold, Sora_800ExtraBold } from '@expo-google-fonts/sora';
import { useVideoPlayer, VideoView } from 'expo-video';

export default function LessonScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { theme, isDark } = useTheme();
  const { lessons, completeLesson, progress } = useLearningContext();

  const lesson = lessons.find(l => l.id === id);
  const alreadyDone = progress.completedLessons.includes(id ?? '');

  const [isCompleted, setIsCompleted] = useState(alreadyDone);
  const [completing, setCompleting] = useState(false);
  const [videoWatched, setVideoWatched] = useState(false);

  const xpAnim  = useRef(new Animated.Value(0)).current;
  const fade    = useRef(new Animated.Value(0)).current;
  const xpScale = useRef(new Animated.Value(0)).current;

  const [fontsLoaded] = useFonts({
    Sora_300Light, Sora_400Regular, Sora_600SemiBold, Sora_800ExtraBold,
  });

  // Player vidéo (expo-video)
  const player = useVideoPlayer(lesson?.videoUrl ?? null, p => {
    p.loop = false;
  });

  useEffect(() => {
    if (fontsLoaded) {
      Animated.timing(fade, { toValue: 1, duration: 500, useNativeDriver: true }).start();
    }
  }, [fontsLoaded]);

  // Écouter la fin de la vidéo pour débloquer le bouton
  useEffect(() => {
    if (!player) return;
    const sub = player.addListener('playToEnd', () => setVideoWatched(true));
    return () => sub.remove();
  }, [player]);

  if (!fontsLoaded) return null;

  const cardBg     = isDark ? 'rgba(255,255,255,0.04)' : theme.surface;
  const cardBorder = isDark ? 'rgba(255,255,255,0.08)' : theme.border;

  if (!lesson) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.background }}>
        <Text style={{ fontFamily: 'Sora_400Regular', color: theme.textSecondary }}>Leçon introuvable</Text>
        <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 16 }}>
          <Text style={{ color: '#a78bfa', fontFamily: 'Sora_600SemiBold' }}>Retour</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const handleComplete = async () => {
    if (isCompleted || completing) return;
    setCompleting(true);

    try {
      await completeLesson(lesson.id);
      setIsCompleted(true);

      // Animation XP
      Animated.spring(xpScale, { toValue: 1, friction: 5, tension: 80, useNativeDriver: true }).start();

      Alert.alert(
        '🎉 Félicitations !',
        `Tu as gagné +${lesson.xpReward} XP !\n${
          progress.streak + 1 > 1
            ? `🔥 Série de ${progress.streak + 1} jours !`
            : 'Continue comme ça !'
        }`,
        [{ text: 'Continuer', onPress: () => router.back() }]
      );
    } catch (e: any) {
      Alert.alert('Erreur', e.message ?? 'Impossible d\'enregistrer la progression.');
    } finally {
      setCompleting(false);
    }
  };

  const hasVideo = !!lesson.videoUrl;
  const canComplete = alreadyDone || isCompleted || !hasVideo || videoWatched;

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <SafeAreaView style={{ flex: 1 }}>
        <Animated.ScrollView
          style={{ opacity: fade }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 120 }}
        >
          {/* ── Header ── */}
          <View style={{ padding: 20, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <TouchableOpacity
              onPress={() => router.back()}
              style={{
                width: 38, height: 38, borderRadius: 11,
                backgroundColor: cardBg, borderWidth: 1, borderColor: cardBorder,
                alignItems: 'center', justifyContent: 'center',
              }}
            >
              <Ionicons name="arrow-back" size={18} color={theme.textPrimary} />
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: 'Sora_800ExtraBold', fontSize: 20, color: theme.textPrimary, letterSpacing: -0.4 }}>
                {lesson.title}
              </Text>
              <Text style={{ fontFamily: 'Sora_300Light', fontSize: 13, color: '#a78bfa' }}>
                {lesson.traduction}
              </Text>
            </View>
            {/* Badge XP animé */}
            <Animated.View style={{
              backgroundColor: '#a78bfa18', borderWidth: 1, borderColor: '#a78bfa44',
              borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6, alignItems: 'center',
              transform: [{ scale: isCompleted ? xpScale : new Animated.Value(1) }],
            }}>
              <Text style={{ fontFamily: 'Sora_600SemiBold', fontSize: 11, color: '#a78bfa' }}>
                +{lesson.xpReward} XP
              </Text>
            </Animated.View>
          </View>

          {/* ── Vidéo ou placeholder ── */}
          <View style={{ marginHorizontal: 20, borderRadius: 20, overflow: 'hidden', marginBottom: 24, height: 260 }}>
            {hasVideo ? (
              <VideoView
              player={player}
              style={{ flex: 1 }}
              contentFit="contain"
              nativeControls
            />
            ) : (
              /* Placeholder élégant quand pas encore de vidéo */
              <View style={{ flex: 1, backgroundColor: '#0a0a1a', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(167,139,250,0.2)' }}>
                <LinearGradient
                  colors={['#1a1a3e', '#0a0a1a']}
                  style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
                />
                <View style={{
                  width: 90, height: 90, borderRadius: 45,
                  backgroundColor: 'rgba(167,139,250,0.15)',
                  alignItems: 'center', justifyContent: 'center',
                  borderWidth: 1, borderColor: 'rgba(167,139,250,0.3)',
                }}>
                  <Text style={{ fontSize: 44 }}>{lesson.signe}</Text>
                </View>
                <Text style={{ fontFamily: 'Sora_300Light', fontSize: 12, color: 'rgba(255,255,255,0.3)', marginTop: 16, letterSpacing: 1 }}>
                  VIDÉO À VENIR
                </Text>
              </View>
            )}
          </View>

          {/* ── Hint vidéo ── */}
          {hasVideo && !videoWatched && !isCompleted && (
            <View style={{ marginHorizontal: 20, marginBottom: 16, backgroundColor: '#6366F110', borderRadius: 12, padding: 12, flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <Ionicons name="information-circle-outline" size={18} color="#6366F1" />
              <Text style={{ flex: 1, fontFamily: 'Sora_300Light', fontSize: 13, color: theme.textPrimary }}>
                Regarde la vidéo jusqu'à la fin pour valider la leçon.
              </Text>
            </View>
          )}

          <View style={{ paddingHorizontal: 20, gap: 14 }}>
            {/* Instructions */}
            <View style={{ backgroundColor: cardBg, borderWidth: 1, borderColor: cardBorder, borderRadius: 18, padding: 18 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <View style={{ width: 32, height: 32, borderRadius: 9, backgroundColor: '#a78bfa18', alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="book-outline" size={16} color="#a78bfa" />
                </View>
                <Text style={{ fontFamily: 'Sora_600SemiBold', fontSize: 14, color: theme.textPrimary }}>
                  Instructions
                </Text>
              </View>
              <Text style={{ fontFamily: 'Sora_400Regular', fontSize: 14, color: theme.textSecondary, lineHeight: 22 }}>
                Observe attentivement le signe et reproduis-le avec tes mains. Prends le temps de bien positionner chaque doigt.
              </Text>
            </View>

            {/* Conseil */}
            <View style={{ backgroundColor: '#6366F118', borderWidth: 1, borderColor: '#6366F133', borderRadius: 18, padding: 16, flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
              <Ionicons name="bulb-outline" size={18} color="#6366F1" style={{ marginTop: 1 }} />
              <Text style={{ flex: 1, fontFamily: 'Sora_300Light', fontSize: 13, color: theme.textPrimary, lineHeight: 20 }}>
                Pratique devant un miroir pour vérifier que ta position de main correspond bien au signe.
              </Text>
            </View>

            {/* Difficulté */}
            <View style={{ backgroundColor: cardBg, borderWidth: 1, borderColor: cardBorder, borderRadius: 18, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Text style={{ fontFamily: 'Sora_400Regular', fontSize: 13, color: theme.textSecondary }}>Difficulté</Text>
              <View style={{ flexDirection: 'row', gap: 4 }}>
                {[1, 2, 3].map(i => (
                  <View key={i} style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: i <= lesson.difficulty ? '#a78bfa' : cardBorder }} />
                ))}
              </View>
              <Text style={{ fontFamily: 'Sora_300Light', fontSize: 12, color: theme.textSecondary, marginLeft: 'auto' }}>
                {lesson.duration}s
              </Text>
            </View>
          </View>
        </Animated.ScrollView>

        {/* ── Bouton valider (fixe en bas) ── */}
        <View style={{ paddingHorizontal: 20, paddingBottom: 50, paddingTop: 12 }}>
          <TouchableOpacity
            onPress={handleComplete}
            disabled={isCompleted || completing || !canComplete}
            activeOpacity={0.88}
            style={{ opacity: canComplete ? 1 : 0.45 }}
          >
            <LinearGradient
              colors={isCompleted ? ['#10B981', '#059669'] : ['#a78bfa', '#7C3AED']}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              style={{ borderRadius: 16, paddingVertical: 17, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 10 }}
            >
              {completing ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <>
                  <Ionicons name={isCompleted ? 'checkmark-circle' : 'trophy-outline'} size={20} color="#fff" />
                  <Text style={{ fontFamily: 'Sora_600SemiBold', fontSize: 16, color: '#fff' }}>
                    {isCompleted
                      ? 'Leçon terminée ✓'
                      : !canComplete
                        ? 'Regarde la vidéo d\'abord'
                        : 'Marquer comme terminé'}
                  </Text>
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </View>
  );
}