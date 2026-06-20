// app/(app)/scan/index.tsx
import { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Animated, Alert, Dimensions, SafeAreaView,
} from 'react-native';
import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import * as Speech from 'expo-speech';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFonts, Sora_300Light, Sora_400Regular, Sora_600SemiBold } from '@expo-google-fonts/sora';
import { useTheme } from 'src/constants/theme';
import { useRouter } from 'expo-router';

const { width, height } = Dimensions.get('window');

// ── Objets simulés (à remplacer par YOLO/FastAPI) ─────────────────────────────
type Detection = { label: string; confidence: number; color: string };

const FAKE_DETECTIONS: Detection[] = [
  { label: 'Bouteille',  confidence: 0.94, color: '#6366F1' },
  { label: 'Téléphone',  confidence: 0.87, color: '#0EA5E9' },
  { label: 'Chaise',     confidence: 0.78, color: '#10B981' },
];

export default function ScanScreen() {
  const router    = useRouter();
  const { theme, isDark } = useTheme();

  // ── ✅ CameraType string union — plus de Camera.Constants ─────────────────
  const [facing,      setFacing]      = useState<CameraType>('back');
  const [permission,  requestPermission] = useCameraPermissions();
  const [isScanning,  setIsScanning]  = useState(false);
  const [detections,  setDetections]  = useState<Detection[]>([]);
  const [flash,       setFlash]       = useState(false);
  const [showInfo,    setShowInfo]    = useState(false);

  // ── Animations ────────────────────────────────────────────────────────────
  const scanLineY   = useRef(new Animated.Value(0)).current;
  const pulseAnim   = useRef(new Animated.Value(1)).current;
  const infoSlide   = useRef(new Animated.Value(100)).current;
  const infoOpacity = useRef(new Animated.Value(0)).current;

  const [fontsLoaded] = useFonts({ Sora_300Light, Sora_400Regular, Sora_600SemiBold });

  // ── Ligne de scan ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (isScanning) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(scanLineY, { toValue: height * 0.75, duration: 2000, useNativeDriver: true }),
          Animated.timing(scanLineY, { toValue: 0,             duration: 0,    useNativeDriver: true }),
          Animated.delay(200),
        ])
      ).start();

      // Pulsation du bouton
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.12, duration: 700, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1,    duration: 700, useNativeDriver: true }),
        ])
      ).start();
    } else {
      scanLineY.setValue(0);
      pulseAnim.setValue(1);
    }
  }, [isScanning]);

  // ── Panneau info (slide up) ───────────────────────────────────────────────
  const showInfoPanel = (show: boolean) => {
    setShowInfo(show);
    Animated.parallel([
      Animated.spring(infoSlide,   { toValue: show ? 0 : 100, friction: 10, useNativeDriver: true }),
      Animated.timing(infoOpacity, { toValue: show ? 1 : 0,   duration: 300, useNativeDriver: true }),
    ]).start();
  };

  // ── Toggle scan ───────────────────────────────────────────────────────────
  const toggleScan = () => {
    if (isScanning) {
      setIsScanning(false);
      setDetections([]);
      showInfoPanel(false);
    } else {
      setIsScanning(true);
      setDetections([]);
      showInfoPanel(false);

      // 👉 Remplace par : const res = await api.post('/detect', { frame });
      setTimeout(() => {
        setDetections(FAKE_DETECTIONS);
        Speech.speak(
          `Objets détectés : ${FAKE_DETECTIONS.map(d => d.label).join(', ')}`,
          { language: 'fr-FR' }
        );
        setIsScanning(false);
        showInfoPanel(true);
      }, 3000);
    }
  };

  // ── Toggle caméra avant/arrière ───────────────────────────────────────────
  const toggleFacing = () => {
    // ✅ String union — pas besoin de Camera.Constants
    setFacing(prev => prev === 'back' ? 'front' : 'back');
  };

  // ── Permission non accordée ───────────────────────────────────────────────
  if (!permission) return <View style={{ flex: 1, backgroundColor: '#000' }} />;

  if (!permission.granted) {
    return (
      <View style={[s.permRoot, { backgroundColor: theme.background }]}>
        <View style={[s.permCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={[s.permIco, { backgroundColor: theme.primary + '18' }]}>
            <Ionicons name="camera-outline" size={40} color={theme.primary} />
          </View>
          <Text style={[s.permTitle, { color: theme.textPrimary }]}>Caméra requise</Text>
          <Text style={[s.permDesc,  { color: theme.textSecondary }]}>
            La détection d'objets nécessite l'accès à ta caméra. Tes images ne sont jamais stockées.
          </Text>
          <TouchableOpacity
            onPress={requestPermission}
            activeOpacity={0.88}
          >
            <LinearGradient
              colors={[theme.primary, theme.primaryDark]}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              style={s.permBtn}
            >
              <Text style={s.permBtnTxt}>Autoriser la caméra</Text>
            </LinearGradient>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 12 }}>
            <Text style={[s.permBack, { color: theme.textSecondary }]}>← Retour</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (!fontsLoaded) return null;

  return (
    <View style={s.root}>

      {/* ── Caméra plein écran ── */}
      <CameraView
        style={s.camera}
        facing={facing}                          // ✅ string 'back' | 'front'
        enableTorch={flash}
      >

        {/* ── Coins de visée ── */}
        <View style={s.corners}>
          <View style={[s.cCorner, s.cTL]} />
          <View style={[s.cCorner, s.cTR]} />
          <View style={[s.cCorner, s.cBL]} />
          <View style={[s.cCorner, s.cBR]} />
        </View>

        {/* ── Ligne de scan animée ── */}
        {isScanning && (
          <Animated.View style={[s.scanLine, { transform: [{ translateY: scanLineY }] }]}>
            <LinearGradient
              colors={['transparent', theme.primary + 'CC', 'transparent']}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              style={{ flex: 1 }}
            />
          </Animated.View>
        )}

        {/* ── Labels détection ── */}
        {detections.map((det, i) => (
          <View
            key={i}
            style={[
              s.detBox,
              {
                borderColor: det.color,
                top:  100 + i * 120 + Math.random() * 40,
                left:  40 + i * 60  + Math.random() * 20,
              },
            ]}
          >
            <View style={[s.detLabelBg, { backgroundColor: det.color }]}>
              <Text style={s.detLabel}>{det.label}</Text>
              <Text style={s.detConf}>{Math.round(det.confidence * 100)}%</Text>
            </View>
          </View>
        ))}

        {/* ── Header overlay ── */}
        <SafeAreaView>
          <View style={s.header}>
            <TouchableOpacity onPress={() => router.back()} style={s.hBtn}>
              <Ionicons name="chevron-back" size={22} color="#fff" />
            </TouchableOpacity>
            <View style={s.hCenter}>
              <Text style={s.hTitle}>Détection IA</Text>
              <View style={[s.hStatus, { backgroundColor: isScanning ? '#EF4444' : '#10B981' }]}>
                <Text style={s.hStatusTxt}>{isScanning ? '● Scan en cours...' : '● Prêt'}</Text>
              </View>
            </View>
            {/* Flash */}
            <TouchableOpacity onPress={() => setFlash(!flash)} style={s.hBtn}>
              <Ionicons name={flash ? 'flash' : 'flash-outline'} size={22} color={flash ? '#F59E0B' : '#fff'} />
            </TouchableOpacity>
          </View>
        </SafeAreaView>

      </CameraView>

      {/* ── Contrôles bas ── */}
      <View style={s.controls}>
        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.85)']}
          style={s.controlsBg}
        />

        <View style={s.controlsRow}>
          {/* Retourner caméra */}
          <TouchableOpacity onPress={toggleFacing} style={s.ctrlBtn}>
            <Ionicons name="camera-reverse-outline" size={24} color="#fff" />
            <Text style={s.ctrlLabel}>Retourner</Text>
          </TouchableOpacity>

          {/* Bouton scan principal */}
          <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
            <TouchableOpacity onPress={toggleScan} activeOpacity={0.88} style={s.scanBtnWrap}>
              <LinearGradient
                colors={isScanning ? ['#EF4444', '#B91C1C'] : [theme.primary, theme.primaryDark]}
                style={s.scanBtn}
              >
                <Ionicons
                  name={isScanning ? 'stop' : 'eye-outline'}
                  size={32}
                  color="#fff"
                />
              </LinearGradient>
              {/* Anneau externe */}
              <View style={[s.scanBtnRing, { borderColor: isScanning ? '#EF444460' : theme.primary + '60' }]} />
            </TouchableOpacity>
          </Animated.View>

          {/* Galerie / historique */}
          <TouchableOpacity
            style={s.ctrlBtn}
            onPress={() => Alert.alert('Historique', 'Fonctionnalité à venir.')}
          >
            <Ionicons name="time-outline" size={24} color="#fff" />
            <Text style={s.ctrlLabel}>Historique</Text>
          </TouchableOpacity>
        </View>

        <Text style={s.controlsHint}>
          {isScanning ? 'Détection en cours...' : 'Appuie pour scanner'}
        </Text>
      </View>

      {/* ── Panneau résultats (slide up) ── */}
      <Animated.View style={[
        s.infoPanel,
        { transform: [{ translateY: infoSlide }], opacity: infoOpacity },
      ]}>
        <View style={s.infoPanelHandle} />
        <Text style={s.infoPanelTitle}>Objets détectés</Text>

        {detections.map((det, i) => (
          <View key={i} style={s.detResult}>
            <View style={[s.detResultDot, { backgroundColor: det.color }]} />
            <Text style={s.detResultLabel}>{det.label}</Text>
            <View style={s.detResultBarBg}>
              <View style={[s.detResultBar, { width: `${det.confidence * 100}%` as any, backgroundColor: det.color }]} />
            </View>
            <Text style={[s.detResultConf, { color: det.color }]}>
              {Math.round(det.confidence * 100)}%
            </Text>
          </View>
        ))}

        <TouchableOpacity onPress={toggleScan} style={s.rescanBtn}>
          <Ionicons name="refresh-outline" size={16} color={theme.primary} />
          <Text style={[s.rescanTxt, { color: theme.primary }]}>Scanner à nouveau</Text>
        </TouchableOpacity>
      </Animated.View>

    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root:   { flex: 1, backgroundColor: '#000' },
  camera: { flex: 1 },

  // Permission
  permRoot: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  permCard: { width: '100%', borderWidth: 1, borderRadius: 24, padding: 28, alignItems: 'center' },
  permIco:  { width: 80, height: 80, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  permTitle:{ fontFamily: 'Sora_600SemiBold', fontSize: 22, marginBottom: 10 },
  permDesc: { fontFamily: 'Sora_300Light', fontSize: 14, textAlign: 'center', lineHeight: 21, marginBottom: 24 },
  permBtn:  { paddingVertical: 14, paddingHorizontal: 32, borderRadius: 14 },
  permBtnTxt:{ fontFamily: 'Sora_600SemiBold', fontSize: 16, color: '#fff' },
  permBack: { fontFamily: 'Sora_400Regular', fontSize: 14 },

  // Coins de visée
  corners: { position: 'absolute', inset: 0 } as any,
  cCorner: { position: 'absolute', width: 24, height: 24 },
  cTL: { top: 80, left: 30, borderTopWidth: 2, borderLeftWidth: 2,   borderColor: '#fff' },
  cTR: { top: 80, right: 30, borderTopWidth: 2, borderRightWidth: 2,  borderColor: '#fff' },
  cBL: { bottom: 180, left: 30, borderBottomWidth: 2, borderLeftWidth: 2,  borderColor: '#fff' },
  cBR: { bottom: 180, right: 30, borderBottomWidth: 2, borderRightWidth: 2, borderColor: '#fff' },

  // Ligne de scan
  scanLine: { position: 'absolute', top: 0, left: 20, right: 20, height: 2 },

  // Détections
  detBox:      { position: 'absolute', borderWidth: 2, borderRadius: 8 },
  detLabelBg:  { flexDirection: 'row', gap: 6, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, alignItems: 'center' },
  detLabel:    { fontFamily: 'Sora_600SemiBold', fontSize: 12, color: '#fff' },
  detConf:     { fontFamily: 'Sora_300Light', fontSize: 11, color: 'rgba(255,255,255,0.85)' },

  // Header overlay
  header:    { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12 },
  hBtn:      { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center' },
  hCenter:   { flex: 1, alignItems: 'center', gap: 4 },
  hTitle:    { fontFamily: 'Sora_600SemiBold', fontSize: 16, color: '#fff' },
  hStatus:   { borderRadius: 10, paddingHorizontal: 10, paddingVertical: 3 },
  hStatusTxt:{ fontFamily: 'Sora_300Light', fontSize: 11, color: '#fff' },

  // Contrôles bas
  controls:    { position: 'absolute', bottom: 0, left: 0, right: 0 },
  controlsBg:  { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  controlsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: 20, paddingTop: 24, paddingBottom: 16 },
  ctrlBtn:     { alignItems: 'center', gap: 6 },
  ctrlLabel:   { fontFamily: 'Sora_300Light', fontSize: 11, color: 'rgba(255,255,255,0.8)' },
  scanBtnWrap: { position: 'relative', width: 80, height: 80, alignItems: 'center', justifyContent: 'center' },
  scanBtn:     { width: 72, height: 72, borderRadius: 22, alignItems: 'center', justifyContent: 'center', shadowColor: '#6366F1', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.6, shadowRadius: 20, elevation: 12 },
  scanBtnRing: { position: 'absolute', width: 80, height: 80, borderRadius: 25, borderWidth: 2 },
  controlsHint:{ fontFamily: 'Sora_300Light', fontSize: 13, color: 'rgba(255,255,255,0.6)', textAlign: 'center', paddingBottom: 32 },

  // Panneau résultats
  infoPanel:       { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#0F172A', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 40 },
  infoPanelHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.2)', alignSelf: 'center', marginBottom: 16 },
  infoPanelTitle:  { fontFamily: 'Sora_600SemiBold', fontSize: 17, color: '#fff', marginBottom: 16 },
  detResult:       { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  detResultDot:    { width: 8, height: 8, borderRadius: 4 },
  detResultLabel:  { fontFamily: 'Sora_600SemiBold', fontSize: 14, color: '#fff', width: 80 },
  detResultBarBg:  { flex: 1, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.1)' },
  detResultBar:    { height: '100%', borderRadius: 3 },
  detResultConf:   { fontFamily: 'Sora_600SemiBold', fontSize: 13, width: 36, textAlign: 'right' },
  rescanBtn:       { flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: 'center', marginTop: 16, paddingVertical: 12, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(99,102,241,0.4)' },
  rescanTxt:       { fontFamily: 'Sora_600SemiBold', fontSize: 14 },
});