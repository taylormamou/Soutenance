// src/features/sign-recognition/LetterCalibrationScreen.tsx
//
// À lancer une fois (toi, avant la soutenance) pour enregistrer tes 26
// configurations de main. Les gabarits sont stockés en local (AsyncStorage)
// sur l'appareil qui fait la démo — si tu changes de téléphone, recalibre.

import React, { useState, useRef, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SignCaptureWebView } from './SignCaptureWebView';
import { landmarksToVector, saveTemplate, LSF_LETTERS } from './signTemplates';

type Props = {
  onDone?: () => void;
};

export function LetterCalibrationScreen({ onDone }: Props) {
  const [index, setIndex] = useState(0);
  const [savedLetters, setSavedLetters] = useState<Set<string>>(new Set());
  const [handDetected, setHandDetected] = useState(false);
  const lastPointsRef = useRef<any[] | null>(null);

  const letter = LSF_LETTERS[index];

  const handleLandmarks = useCallback((points: any[] | null) => {
    lastPointsRef.current = points;
    setHandDetected(!!points);
  }, []);

  const save = async () => {
    if (!lastPointsRef.current) {
      Alert.alert('Aucune main détectée', 'Place ta main dans le cadre avant d\'enregistrer.');
      return;
    }
    const vector = landmarksToVector(lastPointsRef.current);
    await saveTemplate(letter, vector);
    setSavedLetters(prev => new Set(prev).add(letter));

    if (index < LSF_LETTERS.length - 1) {
      setIndex(index + 1);
    } else {
      Alert.alert('Calibration terminée', 'Les 26 lettres sont enregistrées.', [
        { text: 'OK', onPress: onDone },
      ]);
    }
  };

  const skip = () => {
    if (index < LSF_LETTERS.length - 1) setIndex(index + 1);
  };

  const goBack = () => {
    if (index > 0) setIndex(index - 1);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Calibration LSF</Text>
        <Text style={styles.progress}>{savedLetters.size}/26 lettres enregistrées</Text>
      </View>

      <View style={styles.letterBadge}>
        <Text style={styles.letterBadgeTxt}>{letter}</Text>
        {savedLetters.has(letter) && <Ionicons name="checkmark-circle" size={18} color="#22C55E" style={{ marginLeft: 6 }} />}
      </View>

      <View style={styles.camBox}>
        <SignCaptureWebView onLandmarks={handleLandmarks} />
        {!handDetected && (
          <View style={styles.hint}>
            <Text style={styles.hintTxt}>Place ta main dans le cadre en formant la lettre {letter}</Text>
          </View>
        )}
      </View>

      <View style={styles.controls}>
        <TouchableOpacity onPress={goBack} disabled={index === 0} style={[styles.navBtn, index === 0 && { opacity: 0.3 }]}>
          <Ionicons name="chevron-back" size={20} color="#fff" />
        </TouchableOpacity>

        <TouchableOpacity onPress={save} style={styles.saveBtn}>
          <Ionicons name="hand-left-outline" size={18} color="#fff" />
          <Text style={styles.saveBtnTxt}>Enregistrer {letter}</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={skip} style={styles.navBtn}>
          <Ionicons name="chevron-forward" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      <TouchableOpacity onPress={onDone} style={styles.finishLink}>
        <Text style={styles.finishLinkTxt}>Terminer plus tard</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D0C1A', paddingTop: 52, paddingHorizontal: 20 },
  header: { alignItems: 'center', marginBottom: 12 },
  title: { fontSize: 20, fontWeight: '700', color: '#F0EEFF' },
  progress: { fontSize: 12, color: 'rgba(240,238,255,0.5)', marginTop: 4 },
  letterBadge: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  letterBadgeTxt: { fontSize: 56, fontWeight: '800', color: '#818CF8' },
  camBox: { height: 340, borderRadius: 20, overflow: 'hidden', backgroundColor: '#000', position: 'relative' },
  hint: { position: 'absolute', bottom: 12, left: 12, right: 12, backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 10, padding: 8 },
  hintTxt: { color: 'rgba(255,255,255,0.8)', fontSize: 12, textAlign: 'center' },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, marginTop: 18 },
  navBtn: { width: 42, height: 42, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' },
  saveBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#6366F1', paddingHorizontal: 20, paddingVertical: 14, borderRadius: 16 },
  saveBtnTxt: { color: '#fff', fontWeight: '700', fontSize: 15 },
  finishLink: { alignSelf: 'center', marginTop: 18 },
  finishLinkTxt: { color: 'rgba(240,238,255,0.4)', fontSize: 13 },
});