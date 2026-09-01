// src/features/mirror/SignToTextPanel.tsx
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Speech from 'expo-speech';
import { SignCaptureWebView } from 'src/features/Sign-Recognition/SignCaptureWebView';
import { useSignRecognitionContext } from 'src/features/Sign-Recognition/Signrecognitionprovider';

export function SignToTextPanel() {
  const {
    status,
    currentLetter,
    spelledWord,
    phraseWords,
    liveText,
    awaitingWordGap,
    result,
    loading,
    error,
    processLandmarks,
    confirmWord,
    finishPhrase,
    enhanceWithAI,
    reset,
  } = useSignRecognitionContext();

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [camReady, setCamReady] = useState(false);
  const [camError, setCamError] = useState<string | null>(null);

  const speak = (text: string) => {
    setIsSpeaking(true);
    Speech.speak(text, {
      language: 'fr-FR',
      onDone: () => setIsSpeaking(false),
      onStopped: () => setIsSpeaking(false),
    });
  };

  const statusLabel: Record<string, string> = {
    idle: 'En attente',
    no_hand: awaitingWordGap ? 'Mot validé dans un instant…' : 'Place ta main dans le cadre',
    searching: 'Recherche du signe…',
    holding: 'Maintiens la position…',
    confirmed: 'Lettre reconnue !',
  };

  return (
    <View style={styles.container}>
      {/* Caméra + reconnaissance */}
      <View style={styles.camBox}>
        <SignCaptureWebView
          onLandmarks={processLandmarks}
          onReady={() => setCamReady(true)}
          onError={(m) => setCamError(m)}
        />

        {!camReady && !camError && (
          <View style={styles.overlayCenter}>
            <ActivityIndicator color="#fff" />
            <Text style={styles.overlayTxt}>Chargement du modèle de reconnaissance…</Text>
          </View>
        )}

        {camError && (
          <View style={styles.overlayCenter}>
            <Ionicons name="warning-outline" size={22} color="#F87171" />
            <Text style={styles.overlayTxt}>{camError}</Text>
          </View>
        )}

        {camReady && (
          <View style={styles.statusBar}>
            <View
              style={[
                styles.statusDot,
                status === 'confirmed' && styles.statusDotOn,
                awaitingWordGap && styles.statusDotPending,
              ]}
            />
            <Text style={styles.statusTxt}>{statusLabel[status] ?? status}</Text>
          </View>
        )}

        {currentLetter && (
          <View style={styles.currentLetterBadge}>
            <Text style={styles.currentLetterTxt}>{currentLetter}</Text>
          </View>
        )}
      </View>

      {/* Transcription en direct — se met à jour en continu pendant que tu signes,
          les mots sont ajoutés automatiquement dès que tu marques une pause (main absente ~1s) */}
      <View style={styles.spellRow}>
        <Text style={styles.spellLabel}>Conversation en direct</Text>
        <Text style={styles.spellTxt}>
          {phraseWords.join(' ')}{phraseWords.length > 0 && spelledWord ? ' ' : ''}
          <Text style={styles.spellActive}>{spelledWord}</Text>
          {!liveText && <Text style={styles.spellEmpty}>épèle avec les mains…</Text>}
        </Text>
      </View>

      {/* Contrôles — la validation de mot est automatique (pause main), ces boutons
          restent utiles pour forcer une coupure immédiate ou tout effacer */}
      <View style={styles.actionsRow}>
        <TouchableOpacity onPress={confirmWord} style={styles.actionBtn} disabled={!spelledWord}>
          <Ionicons name="return-down-forward-outline" size={16} color="#818CF8" />
          <Text style={styles.actionBtnTxt}>Espace maintenant</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={finishPhrase} style={[styles.actionBtn, styles.actionBtnPrimary]} disabled={!liveText}>
          <Ionicons name="checkmark-done-outline" size={16} color="#fff" />
          <Text style={[styles.actionBtnTxt, { color: '#fff' }]}>Valider la phrase</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={reset} style={styles.actionBtn}>
          <Ionicons name="refresh-outline" size={16} color="#F472B6" />
          <Text style={[styles.actionBtnTxt, { color: '#F472B6' }]}>Effacer</Text>
        </TouchableOpacity>
      </View>

      {/* Résultat (snapshot figé, optionnellement reformulé par l'IA) */}
      {result && (
        <View style={styles.resultCard}>
          <View style={styles.resultHead}>
            <Text style={styles.resultLabel}>Texte reconnu</Text>
            <TouchableOpacity onPress={() => speak(result.texte)} style={styles.speakBtn}>
              <Ionicons name="volume-medium-outline" size={16} color="#F472B6" />
            </TouchableOpacity>
          </View>
          <Text style={styles.resultTxt}>{result.texte}</Text>
          <View style={styles.resultFoot}>
            <Text style={styles.confTxt}>Confiance : {Math.round(result.confiance * 100)}%</Text>
            <TouchableOpacity onPress={enhanceWithAI} disabled={loading} style={styles.aiBtn}>
              {loading ? <ActivityIndicator size="small" color="#818CF8" /> : (
                <>
                  <Ionicons name="sparkles-outline" size={13} color="#818CF8" />
                  <Text style={styles.aiBtnTxt}>Reformuler avec l'IA</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
          {error && <Text style={styles.errorTxt}>{error}</Text>}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 4 },
  camBox: { height: 340, borderRadius: 22, overflow: 'hidden', backgroundColor: '#000', position: 'relative', marginBottom: 14 },
  overlayCenter: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: 'rgba(0,0,0,0.5)' },
  overlayTxt: { color: 'rgba(255,255,255,0.8)', fontSize: 12, textAlign: 'center', paddingHorizontal: 20 },
  statusBar: { position: 'absolute', top: 12, left: 12, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  statusDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.4)' },
  statusDotOn: { backgroundColor: '#22C55E' },
  statusDotPending: { backgroundColor: '#FBBF24' },
  statusTxt: { color: '#fff', fontSize: 11, fontWeight: '600' },
  currentLetterBadge: { position: 'absolute', bottom: 12, right: 12, width: 50, height: 50, borderRadius: 14, backgroundColor: 'rgba(99,102,241,0.85)', alignItems: 'center', justifyContent: 'center' },
  currentLetterTxt: { color: '#fff', fontSize: 24, fontWeight: '800' },
  spellRow: { marginBottom: 12 },
  spellLabel: { fontSize: 11, color: 'rgba(240,238,255,0.4)', marginBottom: 4, textTransform: 'uppercase', letterSpacing: 1 },
  spellTxt: { fontSize: 18, color: '#F0EEFF', letterSpacing: 1 },
  spellActive: { color: '#818CF8', fontWeight: '700' },
  spellEmpty: { color: 'rgba(240,238,255,0.3)', fontSize: 14, fontStyle: 'italic' },
  actionsRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.06)' },
  actionBtnPrimary: { backgroundColor: '#EC4899' },
  actionBtnTxt: { fontSize: 13, fontWeight: '600', color: '#818CF8' },
  resultCard: { borderWidth: 1, borderColor: 'rgba(236,72,153,0.28)', backgroundColor: 'rgba(236,72,153,0.08)', borderRadius: 18, padding: 16 },
  resultHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  resultLabel: { fontSize: 12, fontWeight: '700', color: '#F472B6' },
  speakBtn: { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(236,72,153,0.12)' },
  resultTxt: { fontSize: 18, color: '#FCE7F3', lineHeight: 26, marginBottom: 10 },
  resultFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  confTxt: { fontSize: 11, color: 'rgba(252,231,243,0.5)' },
  aiBtn: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  aiBtnTxt: { fontSize: 12, color: '#818CF8', fontWeight: '600' },
  errorTxt: { color: '#F87171', fontSize: 12, marginTop: 8 },
});