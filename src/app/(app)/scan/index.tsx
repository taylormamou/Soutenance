// app/(app)/scan/index.tsx
import { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Animated, Alert, Dimensions, SafeAreaView, ScrollView,
} from 'react-native';
import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import * as Speech from 'expo-speech';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFonts, Sora_300Light, Sora_400Regular, Sora_600SemiBold } from '@expo-google-fonts/sora';
import { useTheme } from 'src/constants/theme';
import { useRouter } from 'expo-router';
import { useAuth } from 'src/features/auth/authprovider';
import { supabase } from 'src/lib/supabase';
import { statsService } from 'src/features/stats/statsService';

const { height } = Dimensions.get('window');

type Detection = {
  label: string;
  confidence: number;
  color: string;
};

export default function ScanScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { user } = useAuth();

  const [facing, setFacing] = useState<CameraType>('back');
  const [permission, requestPermission] = useCameraPermissions();
  const [isScanning, setIsScanning] = useState(false);
  const [detections, setDetections] = useState<Detection[]>([]);
  const [aiDescription, setAiDescription] = useState<string>('');
  const [flash, setFlash] = useState(false);
  const [loading, setLoading] = useState(false);

  const cameraRef = useRef<any>(null);
  const scanInterval = useRef<ReturnType<typeof setInterval> | null>(null);
  const isDetecting = useRef(false);
  // Une seule incrémentation par session de scan
  const hasCountedThisSession = useRef(false);

  const scanLineY = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const [fontsLoaded] = useFonts({
    Sora_300Light, Sora_400Regular, Sora_600SemiBold,
  });

  // ── Animations ──────────────────────────────────────────
  useEffect(() => {
    if (isScanning) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(scanLineY, {
            toValue: height * 0.62,
            duration: 1800,
            useNativeDriver: true,
          }),
          Animated.timing(scanLineY, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ])
      ).start();

      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.15, duration: 700, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
        ])
      ).start();
    } else {
      scanLineY.stopAnimation();
      pulseAnim.stopAnimation();
    }

    return () => {
      if (scanInterval.current) clearInterval(scanInterval.current);
    };
  }, [isScanning]);

  useEffect(() => {
    if (detections.length > 0) {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    } else {
      fadeAnim.setValue(0);
    }
  }, [detections]);

  // ── Détection YOLO via Edge Function Supabase ────────────
  const detectObjects = async () => {
    if (!cameraRef.current || isDetecting.current) return;

    try {
      isDetecting.current = true;
      setLoading(true);

      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.4,
        base64: true,
        skipProcessing: true,
        exif: false,
      });

      if (!photo.base64) throw new Error('Photo base64 vide');

      const cleanBase64 = photo.base64.replace(/^data:image\/\w+;base64,/, '');

      const { data, error } = await supabase.functions.invoke('detect-object', {
        body: {
          image_base64: cleanBase64,
          user_id: user?.id ?? null,
        },
      });

      if (error) throw error;

      console.log('[Scan] réponse:', JSON.stringify(data));

      if (!data?.success) throw new Error(data?.error ?? 'Erreur YOLO');

      const found: Detection[] = data.detections ?? [];
      setDetections(found);
      setAiDescription(data.aiDescription ?? '');

      // ── Compteur activité (1 fois par session de scan)
      if (user?.id && found.length > 0 && !hasCountedThisSession.current) {
        hasCountedThisSession.current = true;
        try {
          await statsService.incrementDetection(user.id);
          console.log('✅ Détection comptabilisée');
        } catch (e) {
          console.error('❌ incrementDetection', e);
        }
      }

      if (found.length > 0) {
        const spoken = found.map((d: Detection) => d.label).join(', ');
        Speech.speak(`J'ai détecté : ${spoken}`, { language: 'fr-FR' });
      }
    } catch (err: any) {
      console.error('[Scan] erreur:', err.message);
    } finally {
      isDetecting.current = false;
      setLoading(false);
    }
  };

  // ── Toggle scan ──────────────────────────────────────────
  const toggleScan = () => {
    if (isScanning) {
      setIsScanning(false);
      if (scanInterval.current) {
        clearInterval(scanInterval.current);
        scanInterval.current = null;
      }
      isDetecting.current = false;
      setDetections([]);
      setAiDescription('');
    } else {
      setIsScanning(true);
      setDetections([]);
      setAiDescription('');
      hasCountedThisSession.current = false; // reset pour la nouvelle session
      detectObjects();
      scanInterval.current = setInterval(detectObjects, 4000);
    }
  };

  const toggleFacing = () =>
    setFacing(prev => (prev === 'back' ? 'front' : 'back'));

  // ── Permission ───────────────────────────────────────────
  if (!permission?.granted) {
    return (
      <View style={[styles.permRoot, { backgroundColor: theme.background }]}>
        <Text style={[styles.permTitle, { color: theme.textPrimary }]}>
          Caméra requise
        </Text>
        <Text style={[styles.permSub, { color: theme.textSecondary }]}>
          Miroir IA a besoin de la caméra pour détecter les objets.
        </Text>
        <TouchableOpacity onPress={requestPermission}>
          <LinearGradient
            colors={[theme.primary, '#4F46E5']}
            style={styles.permBtn}
          >
            <Text style={styles.permBtnTxt}>Autoriser la caméra</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    );
  }

  if (!fontsLoaded) return null;

  return (
    <View style={styles.root}>
      <CameraView
        ref={cameraRef}
        style={styles.camera}
        facing={facing}
        enableTorch={flash}
      >
        <View style={styles.corners}>
          <View style={[styles.corner, styles.cTL]} />
          <View style={[styles.corner, styles.cTR]} />
          <View style={[styles.corner, styles.cBL]} />
          <View style={[styles.corner, styles.cBR]} />
        </View>

        {isScanning && (
          <Animated.View
            style={[
              styles.scanLine,
              { transform: [{ translateY: scanLineY }] },
            ]}
          />
        )}

        {loading && (
          <View style={styles.loadingBadge}>
            <Text style={styles.loadingTxt}>Analyse en cours…</Text>
          </View>
        )}
      </CameraView>

      <SafeAreaView style={styles.headerWrap}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
            <Ionicons name="chevron-back" size={24} color="#fff" />
          </TouchableOpacity>

          <View style={styles.headerCenter}>
            <Text style={styles.title}>Détection IA</Text>
            {isScanning && (
              <View style={styles.liveBadge}>
                <Animated.View
                  style={[
                    styles.liveDot,
                    { transform: [{ scale: pulseAnim }] },
                  ]}
                />
                <Text style={styles.liveTxt}>EN DIRECT</Text>
              </View>
            )}
          </View>

          <TouchableOpacity
            onPress={() => setFlash(!flash)}
            style={styles.iconBtn}
          >
            <Ionicons
              name={flash ? 'flash' : 'flash-outline'}
              size={24}
              color={flash ? '#FBBF24' : '#fff'}
            />
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      <View style={styles.controls}>
        <TouchableOpacity onPress={toggleFacing} style={styles.ctrlBtn}>
          <Ionicons name="camera-reverse-outline" size={26} color="#fff" />
          <Text style={styles.ctrlLabel}>Retourner</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={toggleScan} activeOpacity={0.85}>
          <LinearGradient
            colors={
              isScanning
                ? ['#EF4444', '#B91C1C']
                : [theme.primary ?? '#6366F1', '#4F46E5']
            }
            style={styles.scanBtn}
          >
            <Ionicons
              name={isScanning ? 'stop' : 'eye-outline'}
              size={38}
              color="#fff"
            />
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.ctrlBtn}
          onPress={() => Alert.alert('Historique', 'Bientôt disponible')}
        >
          <Ionicons name="time-outline" size={26} color="#fff" />
          <Text style={styles.ctrlLabel}>Historique</Text>
        </TouchableOpacity>
      </View>

      {detections.length > 0 && (
        <Animated.View style={[styles.resultsPanel, { opacity: fadeAnim }]}>
          {aiDescription ? (
            <View style={styles.aiRow}>
              <Ionicons name="sparkles" size={14} color="#a5b4fc" />
              <Text style={styles.aiDesc}>{aiDescription}</Text>
            </View>
          ) : null}

          <Text style={styles.resultsTitle}>
            {detections.length} objet{detections.length > 1 ? 's' : ''} détecté
            {detections.length > 1 ? 's' : ''}
          </Text>

          <ScrollView
            style={{ maxHeight: 180 }}
            showsVerticalScrollIndicator={false}
          >
            {detections.map((det, i) => (
              <View key={i} style={styles.detItem}>
                <View
                  style={[styles.detDot, { backgroundColor: det.color || '#818cf8' }]}
                />
                <Text style={styles.detLabel}>{det.label}</Text>
                <Text style={styles.detConf}>
                  {Math.round(det.confidence * 100)}%
                </Text>
              </View>
            ))}
          </ScrollView>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  camera: { flex: 1 },

  corners: { position: 'absolute', inset: 0 },
  corner: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderColor: '#a5b4fc',
  },
  cTL: { top: 90, left: 30, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: 4 },
  cTR: { top: 90, right: 30, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: 4 },
  cBL: { bottom: 200, left: 30, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: 4 },
  cBR: { bottom: 200, right: 30, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: 4 },

  scanLine: {
    position: 'absolute',
    left: 40,
    right: 40,
    height: 2,
    backgroundColor: '#a5b4fc',
    shadowColor: '#818cf8',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 8,
  },

  loadingBadge: {
    position: 'absolute',
    top: 100,
    alignSelf: 'center',
    backgroundColor: 'rgba(99,102,241,0.85)',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
  },
  loadingTxt: {
    fontFamily: 'Sora_400Regular',
    fontSize: 13,
    color: '#fff',
  },

  headerWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  iconBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerCenter: { alignItems: 'center', gap: 4 },
  title: {
    fontFamily: 'Sora_600SemiBold',
    fontSize: 18,
    color: '#fff',
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(239,68,68,0.25)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.5)',
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#EF4444',
  },
  liveTxt: {
    fontFamily: 'Sora_600SemiBold',
    fontSize: 10,
    color: '#FCA5A5',
    letterSpacing: 1,
  },

  controls: {
    position: 'absolute',
    bottom: 44,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  ctrlBtn: { alignItems: 'center', gap: 6, bottom: 30 },
  ctrlLabel: {
    fontFamily: 'Sora_300Light',
    fontSize: 11,
    color: 'rgba(255,255,255,0.8)',
  },
  scanBtn: {
    width: 78,
    height: 78,
    borderRadius: 39,
    bottom: 30,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
  },

  resultsPanel: {
    position: 'absolute',
    bottom: 140,
    left: 16,
    right: 16,
    backgroundColor: 'rgba(10,10,30,0.93)',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(99,102,241,0.3)',
  },
  aiRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginBottom: 10,
    paddingBottom: 10,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(165,180,252,0.2)',
  },
  aiDesc: {
    flex: 1,
    fontFamily: 'Sora_300Light',
    fontSize: 12,
    color: '#c7d2fe',
    lineHeight: 18,
  },
  resultsTitle: {
    color: '#fff',
    fontFamily: 'Sora_600SemiBold',
    fontSize: 15,
    marginBottom: 10,
  },
  detItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(255,255,255,0.07)',
    gap: 10,
  },
  detDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  detLabel: {
    flex: 1,
    fontFamily: 'Sora_400Regular',
    color: '#e0e7ff',
    fontSize: 15,
  },
  detConf: {
    fontFamily: 'Sora_600SemiBold',
    color: '#818cf8',
    fontSize: 14,
  },

  permRoot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 16,
  },
  permTitle: {
    fontFamily: 'Sora_600SemiBold',
    fontSize: 22,
    textAlign: 'center',
  },
  permSub: {
    fontFamily: 'Sora_400Regular',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 22,
  },
  permBtn: {
    paddingVertical: 14,
    paddingHorizontal: 36,
    borderRadius: 14,
    marginTop: 8,
  },
  permBtnTxt: {
    fontFamily: 'Sora_600SemiBold',
    fontSize: 16,
    color: '#fff',
  },
});