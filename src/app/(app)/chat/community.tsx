// app/(app)/chat/community.tsx
import { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Animated,
  FlatList, TextInput, KeyboardAvoidingView, Platform, Keyboard,
  Modal, ScrollView, Alert, Image, ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFonts, Sora_300Light, Sora_400Regular, Sora_600SemiBold, Sora_800ExtraBold } from '@expo-google-fonts/sora';
import { useTheme } from 'src/constants/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import {
  useAudioRecorder,
  RecordingPresets,
  createAudioPlayer,
  setAudioModeAsync,
  requestRecordingPermissionsAsync,
  type AudioPlayer,
} from 'expo-audio';
import { useAuth } from 'src/features/auth/authprovider';
import { useCommunity } from 'src/features/community/CommunityProvider';
import { CommunityMessage } from 'src/features/community/types';
import { communityService } from '@/src/features/community/communityService';
import { supabase } from 'src/lib/supabase';

// ── Types UI ──────────────────────────────────────────────────────────────────
type MessageType = 'text' | 'sticker' | 'image' | 'audio';

type Message = {
  id: string;
  author: string;
  initials: string;
  text: string;
  time: string;
  mine: boolean;
  color: string;
  type?: MessageType;
  imageUri?: string;
  audioUri?: string;
  audioDuration?: number;
};

// ── Stickers & émojis ─────────────────────────────────────────────────────────
const EMOJI_CATEGORIES = [
  { label: '😀', emojis: ['😀','😂','🥹','😍','🤩','😎','🥳','😴','🤔','😅','😭','😱','🤣','😇','🙏'] },
  { label: '🤟', emojis: ['👋','🤟','👍','👎','✌️','🤞','👏','🙌','🤜','🤛','💪','🫶','❤️','🔥','⭐'] },
  { label: '🐶', emojis: ['🐶','🐱','🐭','🐸','🦊','🐺','🦁','🐯','🐻','🐼','🦅','🦋','🌸','🌈','🎉'] },
];

const STICKERS = [
  { id: 's1', emoji: '🤟', label: 'LSF' },
  { id: 's2', emoji: '👁️', label: 'Miroir IA' },
  { id: 's3', emoji: '🎉', label: 'Super !' },
  { id: 's4', emoji: '💪', label: 'Bravo' },
  { id: 's5', emoji: '❓', label: 'Question' },
  { id: 's6', emoji: '👋', label: 'Salut' },
  { id: 's7', emoji: '🔥', label: 'Incroyable' },
  { id: 's8', emoji: '💙', label: "J'aime" },
];

const COLORS = ['#6366F1', '#0EA5E9', '#EC4899', '#F59E0B', '#10B981', '#8B5CF6', '#EF4444'];

// ─────────────────────────────────────────────────────────────────────────────
export default function CommunityScreen() {
  const router   = useRouter();
  const { theme, isDark } = useTheme();
  const insets   = useSafeAreaInsets();
  const { user } = useAuth();
  const {
    messages, members, loading, onlineCount,
    isAdmin, deleteMessage, sendMessage,
  } = useCommunity();

  const [inputText,      setInputText]      = useState('');
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [showEmojiPanel, setShowEmojiPanel] = useState(false);
  const [showCallModal,  setShowCallModal]  = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [activeEmojiTab, setActiveEmojiTab] = useState(0);
  const [callDuration,   setCallDuration]   = useState(0);
  const [callActive,     setCallActive]     = useState(false);
  const [muteMic,        setMuteMic]        = useState(false);
  const [muteSpeaker,    setMuteSpeaker]    = useState(false);
  const [notifEnabled,   setNotifEnabled]   = useState(true);
  const [mediaEnabled,   setMediaEnabled]   = useState(true);

  // ── Vocal ─────────────────────────────────────────────────────────────────
  const [isRecording,    setIsRecording]    = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [recordDuration, setRecordDuration] = useState(0);
  const [playingId,      setPlayingId]      = useState<string | null>(null);

  const audioRecorder  = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const playerRef      = useRef<AudioPlayer | null>(null);
  const flatListRef    = useRef<FlatList>(null);
  const fade           = useRef(new Animated.Value(0)).current;
  const callTimer      = useRef<ReturnType<typeof setInterval> | null>(null);
  const pulseAnim      = useRef(new Animated.Value(1)).current;
  const micPulse       = useRef(new Animated.Value(1)).current;

  const [fontsLoaded] = useFonts({
    Sora_300Light, Sora_400Regular, Sora_600SemiBold, Sora_800ExtraBold,
  });

  // ── Mapping messages ──────────────────────────────────────────────────────
  const mappedMessages: Message[] = messages.map((msg, i) => {
    const name = msg.author
      ? `${msg.author.prenom || ''} ${msg.author.nom || ''}`.trim() || 'Utilisateur'
      : 'Utilisateur';
    return {
      id:            msg.id,
      author:        name,
      initials:      (msg.author?.prenom?.[0] || '?').toUpperCase(),
      text:          msg.content,
      time:          new Date(msg.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
      mine:          msg.author_id === user?.id,
      color:         COLORS[i % COLORS.length],
      type:          msg.type,
      imageUri:      msg.image_url   ?? undefined,
      audioUri:      msg.audio_url   ?? undefined,
      audioDuration: msg.audio_duration ?? undefined,
    };
  });

  // ── Mapping membres ───────────────────────────────────────────────────────
  const mappedMembers = members.map((m, i) => ({
    id:       m.id,
    name:     m.profile
      ? `${m.profile.prenom || ''} ${m.profile.nom || ''}`.trim() || 'Utilisateur'
      : 'Utilisateur',
    initials: (m.profile?.prenom?.[0] || m.profile?.nom?.[0] || '?').toUpperCase(),
    color:    COLORS[i % COLORS.length],
    role:     m.role === 'admin' ? 'Admin' : 'Membre',
    online:   m.is_online,
    userId:   m.user_id,
  }));

  // ── Effets ────────────────────────────────────────────────────────────────
  useEffect(() => {
    Animated.timing(fade, { toValue: 1, duration: 400, useNativeDriver: true }).start();
  }, []);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', e => {
      setKeyboardHeight(e.endCoordinates.height);
      setShowEmojiPanel(false);
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardHeight(0));
    return () => { show.remove(); hide.remove(); };
  }, []);

  useEffect(() => {
    if (callActive) {
      Animated.loop(Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.12, duration: 800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1,    duration: 800, useNativeDriver: true }),
      ])).start();
    } else {
      pulseAnim.setValue(1);
      pulseAnim.stopAnimation();
    }
  }, [callActive]);

  useEffect(() => {
    if (isRecording) {
      Animated.loop(Animated.sequence([
        Animated.timing(micPulse, { toValue: 1.25, duration: 500, useNativeDriver: true }),
        Animated.timing(micPulse, { toValue: 1,    duration: 500, useNativeDriver: true }),
      ])).start();
    } else {
      micPulse.setValue(1);
      micPulse.stopAnimation();
    }
  }, [isRecording]);

  // ✅ CORRIGÉ : tout accès à l'objet natif audioRecorder (y compris la simple
  // lecture de .isRecording) est maintenant protégé par un try/catch, car
  // l'objet natif (SharedObject) peut déjà avoir été libéré au moment du
  // nettoyage (démontage réel ou Fast Refresh en dev), ce qui provoquait le
  // "NotFoundException: Unable to find the native shared object...".
  useEffect(() => {
    return () => {
      if (recordTimerRef.current) clearInterval(recordTimerRef.current);
      try {
        if (audioRecorder.isRecording) {
          audioRecorder.stop().catch(() => {});
        }
      } catch {
        // objet natif déjà libéré : rien à faire, on ignore proprement
      }
      try {
        playerRef.current?.remove();
      } catch {
        // idem pour le player audio
      }
    };
  }, []);

  // ── Helpers ───────────────────────────────────────────────────────────────
  const formatDuration = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  // ── Suppression ───────────────────────────────────────────────────────────
  const handleDeleteMessage = (msg: Message) => {
    if (!msg.mine && !isAdmin) return;
    Alert.alert('Supprimer le message', 'Es-tu sûr ?', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer', style: 'destructive',
        onPress: async () => {
          try { await deleteMessage(msg.id); }
          catch (e: any) { Alert.alert('Erreur', e.message || 'Impossible de supprimer'); }
        },
      },
    ]);
  };

  // ── Envoi texte ───────────────────────────────────────────────────────────
  const sendText = async () => {
    const text = inputText.trim();
    if (!text) return;
    try {
      await sendMessage({ content: text, type: 'text' });
      setInputText('');
      setShowEmojiPanel(false);
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 150);
    } catch (e: any) {
      Alert.alert('Erreur', e.message || "Impossible d'envoyer le message");
    }
  };

  // ── Envoi emoji / sticker ─────────────────────────────────────────────────
  const sendEmoji = async (emoji: string) => {
    try {
      await sendMessage({ content: emoji, type: 'sticker' });
      setShowEmojiPanel(false);
    } catch (e: any) { Alert.alert('Erreur', e.message); }
  };

  const sendSticker = async (sticker: typeof STICKERS[0]) => {
    try {
      await sendMessage({ content: sticker.emoji, type: 'sticker' });
      setShowEmojiPanel(false);
    } catch (e: any) { Alert.alert('Erreur', e.message); }
  };

  // ── Envoi image ───────────────────────────────────────────────────────────
  const pickImage = async () => {
    setShowEmojiPanel(false);
    if (!user?.id) { Alert.alert('Erreur', 'Tu dois être connecté.'); return; }
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission requise', "Autorise l'accès à ta galerie.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'], quality: 0.7,
    });
    if (result.canceled || !result.assets[0]) return;
    try {
      const imageUrl = await communityService.uploadCommunityImage(result.assets[0].uri, user.id);
      await sendMessage({ content: '📷 Image', type: 'image', image_url: imageUrl });
    } catch (e: any) {
      Alert.alert('Erreur', e.message || "Impossible d'envoyer l'image.");
    }
  };

  // ── Enregistrement vocal ──────────────────────────────────────────────────
  const startRecording = async () => {
    try {
      const perm = await requestRecordingPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Permission requise', "Autorise l'accès au micro.");
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await audioRecorder.prepareToRecordAsync();
      audioRecorder.record();
      setIsRecording(true);
      setRecordDuration(0);
      Keyboard.dismiss();
      setShowEmojiPanel(false);
      recordTimerRef.current = setInterval(() => setRecordDuration(d => d + 1), 1000);
    } catch {
      Alert.alert('Erreur', "Impossible de démarrer l'enregistrement.");
    }
  };

  const cancelRecording = async () => {
    if (recordTimerRef.current) clearInterval(recordTimerRef.current);
    try { if (audioRecorder.isRecording) await audioRecorder.stop(); } catch {}
    setIsRecording(false);
    setRecordDuration(0);
  };

  // ✅ Transcription vocale → texte via Whisper (Groq)
  const stopAndSendRecording = async () => {
    if (recordTimerRef.current) clearInterval(recordTimerRef.current);
    try {
      // ⚠️ On ne tente d'arrêter que si un enregistrement est réellement en
      // cours. On ne catch plus silencieusement une vraie erreur de stop() :
      // si l'arrêt échoue pour de bon, mieux vaut le savoir tout de suite
      // plutôt que de continuer avec un fichier potentiellement invalide.
      if (audioRecorder.isRecording) {
        await audioRecorder.stop();
      }

      const uri = audioRecorder.uri;
      setIsRecording(false);
      setRecordDuration(0);

      if (!uri) {
        Alert.alert('Erreur', "Aucun fichier audio n'a été enregistré.");
        return;
      }

      // Vérifie que le fichier existe bien avant de tenter l'envoi, pour
      // détecter une URI cassée avec un message clair plutôt qu'un échec
      // réseau cryptique côté upload.
      const info = await FileSystem.getInfoAsync(uri);
      if (!info.exists || !info.size) {
        Alert.alert('Erreur', "Le fichier audio est vide ou introuvable. Réessaie.");
        return;
      }

      setIsTranscribing(true);

      // ⚠️ Ni `new Blob([Uint8Array])` (non supporté par le polyfill Blob de
      // RN), ni `FormData.append('audio', { uri, name, type })` envoyé via
      // `fetch()` (rejeté par le runtime fetch d'Expo avec "Unsupported
      // FormDataPart implementation") ne fonctionnent de façon fiable ici.
      // La solution robuste : `FileSystem.uploadAsync`, qui fait l'upload
      // multipart entièrement côté natif, sans jamais construire de Blob ou
      // de FormData en JS.
      const supabaseUrl = (supabase as any).supabaseUrl as string;
      const supabaseAnonKey = (supabase as any).supabaseKey as string;
      const { data: { session } } = await supabase.auth.getSession();
      const accessToken = session?.access_token ?? supabaseAnonKey;

      const uploadResult = await FileSystem.uploadAsync(
        `${supabaseUrl}/functions/v1/transcribe-audio`,
        uri,
        {
          httpMethod: 'POST',
          uploadType: FileSystem.FileSystemUploadType.MULTIPART,
          fieldName: 'audio',
          mimeType: 'audio/m4a',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            apikey: supabaseAnonKey,
          },
        }
      );

      if (uploadResult.status < 200 || uploadResult.status >= 300) {
        throw new Error(uploadResult.body || `Erreur serveur (${uploadResult.status})`);
      }

      const data = JSON.parse(uploadResult.body);

      if (!data?.success || !data?.text) {
        Alert.alert('Aucune parole détectée', 'Réessaie en parlant plus clairement.');
        return;
      }

      // ✅ Envoie le texte transcrit comme message texte
      await sendMessage({ content: data.text, type: 'text' });
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 150);

    } catch (e: any) {
      // Le message générique de supabase-js masque la vraie cause : on logue
      // l'objet complet pour pouvoir diagnostiquer précisément (voir la
      // console Metro / les logs du device).
      console.error('[stopAndSendRecording] erreur complète :', JSON.stringify(e, Object.getOwnPropertyNames(e)));
      Alert.alert('Erreur de transcription', e.message || 'Impossible de transcrire le message.');
    } finally {
      setIsTranscribing(false);
      setIsRecording(false);
      setRecordDuration(0);
    }
  };

  // ── Lecture audio (messages existants) ───────────────────────────────────
  const togglePlayAudio = async (msg: Message) => {
    if (!msg.audioUri) return;
    if (playingId === msg.id) {
      playerRef.current?.pause();
      setPlayingId(null);
      return;
    }
    if (playerRef.current) { playerRef.current.remove(); playerRef.current = null; }
    try {
      const player = createAudioPlayer({ uri: msg.audioUri });
      playerRef.current = player;
      setPlayingId(msg.id);
      player.play();
      player.addListener('playbackStatusUpdate', (status) => {
        if (status.didJustFinish) {
          setPlayingId(null);
          player.remove();
          if (playerRef.current === player) playerRef.current = null;
        }
      });
    } catch { Alert.alert('Erreur', 'Impossible de lire ce message vocal.'); }
  };

  // ── Appel ─────────────────────────────────────────────────────────────────
  const startCall = () => {
    setShowCallModal(true);
    setCallActive(true);
    setCallDuration(0);
    callTimer.current = setInterval(() => setCallDuration(d => d + 1), 1000);
  };

  const endCall = () => {
    setCallActive(false);
    setShowCallModal(false);
    if (callTimer.current) clearInterval(callTimer.current);
    setCallDuration(0);
    setMuteMic(false);
    setMuteSpeaker(false);
  };

  if (!fontsLoaded) return null;

  // ── Thème ─────────────────────────────────────────────────────────────────
  const headerBg        = isDark ? 'rgba(15,23,42,0.98)' : '#FFFFFF';
  const cardBorder      = isDark ? 'rgba(255,255,255,0.08)' : theme.border;
  const inputBg         = isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9';
  const otherBg         = isDark ? 'rgba(255,255,255,0.07)' : '#F1F5F9';
  const panelBg         = isDark ? '#0F172A' : '#FFFFFF';
  const myColors        = [theme.primary, theme.primaryDark] as [string, string];
  const tabBarHeight    = Platform.OS === 'ios' ? 84 : 64;
  const inputPaddingBottom = keyboardHeight > 0 ? 0 : Math.max(tabBarHeight, 12);

  // ── Rendu bulle message ───────────────────────────────────────────────────
  const renderMsg = ({ item, index }: { item: Message; index: number }) => {
    const isFirst   = index === 0 || mappedMessages[index - 1]?.author !== item.author;
    const isSticker = item.type === 'sticker';
    const isImage   = item.type === 'image';
    const isAudio   = item.type === 'audio';
    const isPlaying = playingId === item.id;

    const AudioBubble = ({ mine }: { mine: boolean }) => (
      <TouchableOpacity
        onPress={() => togglePlayAudio(item)}
        activeOpacity={0.8}
        style={[
          s.audioBubble,
          mine
            ? { backgroundColor: theme.primary }
            : { backgroundColor: otherBg, borderWidth: 1, borderColor: cardBorder },
        ]}
      >
        <View style={[s.audioPlayBtn, { backgroundColor: mine ? 'rgba(255,255,255,0.25)' : theme.primary + '20' }]}>
          <Ionicons name={isPlaying ? 'pause' : 'play'} size={16} color={mine ? '#fff' : theme.primary} />
        </View>
        <View style={s.audioWave}>
          {Array.from({ length: 18 }).map((_, i) => (
            <View key={i} style={[s.audioWaveBar, {
              height: 6 + ((i * 37) % 14),
              backgroundColor: mine ? 'rgba(255,255,255,0.7)' : theme.textSecondary,
            }]} />
          ))}
        </View>
        <Text style={[s.audioDuration, { color: mine ? '#fff' : theme.textSecondary }]}>
          {formatDuration(item.audioDuration ?? 0)}
        </Text>
      </TouchableOpacity>
    );

    if (item.mine) {
      return (
        <View style={[s.row, s.rowRight]}>
          <View style={s.bubbleWrapRight}>
            <Text style={[s.time, { color: theme.textSecondary, textAlign: 'right' }]}>{item.time}</Text>
            <TouchableOpacity activeOpacity={0.85} onLongPress={() => handleDeleteMessage(item)} delayLongPress={400}>
              {isSticker ? (
                <Text style={s.stickerTxt}>{item.text}</Text>
              ) : isImage && item.imageUri ? (
                <Image source={{ uri: item.imageUri }} style={s.msgImage} resizeMode="cover" />
              ) : isAudio ? (
                <AudioBubble mine />
              ) : (
                <LinearGradient colors={myColors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.bubbleRight}>
                  <Text style={s.bubbleRightTxt}>{item.text}</Text>
                </LinearGradient>
              )}
            </TouchableOpacity>
          </View>
          <View style={[s.avatar, { backgroundColor: theme.primary }]}>
            <Text style={s.avatarTxt}>{(user?.prenom?.[0] || 'D').toUpperCase()}</Text>
          </View>
        </View>
      );
    }

    return (
      <View style={[s.row, { alignItems: 'flex-end', gap: 8 }]}>
        {isFirst
          ? <View style={[s.avatar, { backgroundColor: item.color }]}><Text style={s.avatarTxt}>{item.initials}</Text></View>
          : <View style={s.avatarPlaceholder} />
        }
        <View style={s.bubbleWrapLeft}>
          {isFirst && <Text style={[s.author, { color: item.color }]}>{item.author}</Text>}
          <TouchableOpacity
            activeOpacity={0.85}
            onLongPress={() => { if (isAdmin) handleDeleteMessage(item); }}
            delayLongPress={400}
          >
            {isSticker ? (
              <Text style={s.stickerTxt}>{item.text}</Text>
            ) : isImage && item.imageUri ? (
              <Image source={{ uri: item.imageUri }} style={s.msgImage} resizeMode="cover" />
            ) : isAudio ? (
              <AudioBubble mine={false} />
            ) : (
              <View style={[s.bubbleLeft, { backgroundColor: otherBg }]}>
                <Text style={[s.bubbleLeftTxt, { color: theme.textPrimary }]}>{item.text}</Text>
              </View>
            )}
          </TouchableOpacity>
          <Text style={[s.time, { color: theme.textSecondary }]}>{item.time}</Text>
        </View>
      </View>
    );
  };

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <View style={[s.root, { backgroundColor: theme.background }]}>

      {/* Header */}
      <View style={{ paddingTop: insets.top, backgroundColor: headerBg, borderBottomWidth: 1, borderBottomColor: cardBorder }}>
        <View style={s.header}>
          <TouchableOpacity onPress={() => router.push('/(app)/chat')} style={s.backBtn}>
            <Ionicons name="chevron-back" size={24} color={theme.textPrimary} />
          </TouchableOpacity>
          <LinearGradient colors={['#EC4899', '#BE185D']} style={s.groupIcon}>
            <Ionicons name="people" size={18} color="#fff" />
          </LinearGradient>
          <View style={{ marginLeft: 10, flex: 1 }}>
            <Text style={[s.headerTitle, { color: theme.textPrimary }]}>Communauté Miroir IA</Text>
            <Text style={[s.headerSub, { color: theme.success }]}>
              ● {onlineCount} membre{onlineCount > 1 ? 's' : ''} en ligne
            </Text>
          </View>
          <TouchableOpacity onPress={startCall} style={[s.hActionBtn, { borderColor: cardBorder }]}>
            <Ionicons name="call-outline" size={17} color={theme.textPrimary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setShowSettingsModal(true)} style={[s.hActionBtn, { borderColor: cardBorder }]}>
            <Ionicons name="settings-outline" size={17} color={theme.textPrimary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Zone messages */}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ flex: 1 }}>
          {loading ? (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <ActivityIndicator size="large" color={theme.primary} />
              <Text style={{ marginTop: 12, color: theme.textSecondary, fontFamily: 'Sora_400Regular' }}>
                Chargement de la communauté...
              </Text>
            </View>
          ) : (
            <Animated.View style={{ flex: 1, opacity: fade }}>
              <FlatList
                ref={flatListRef}
                data={mappedMessages}
                keyExtractor={item => item.id}
                renderItem={renderMsg}
                contentContainerStyle={s.msgList}
                showsVerticalScrollIndicator={false}
                onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="interactive"
                ListHeaderComponent={
                  <View style={s.dateSep}>
                    <View style={[s.dateLine, { backgroundColor: cardBorder }]} />
                    <Text style={[s.dateText, { color: theme.textSecondary, backgroundColor: theme.background }]}>
                      Aujourd'hui
                    </Text>
                    <View style={[s.dateLine, { backgroundColor: cardBorder }]} />
                  </View>
                }
                ListEmptyComponent={
                  <View style={{ padding: 40, alignItems: 'center' }}>
                    <Text style={{ color: theme.textSecondary, fontFamily: 'Sora_400Regular', textAlign: 'center' }}>
                      Aucun message pour le moment.{'\n'}Sois la première à écrire !
                    </Text>
                  </View>
                }
              />
            </Animated.View>
          )}

          {/* Panel émojis */}
          {showEmojiPanel && (
            <View style={[s.emojiPanel, { backgroundColor: panelBg, borderTopColor: cardBorder }]}>
              <View style={[s.emojiTabs, { borderBottomColor: cardBorder }]}>
                {['Émojis', 'Stickers', 'Fichiers'].map((tab, i) => (
                  <TouchableOpacity
                    key={tab}
                    onPress={() => setActiveEmojiTab(i)}
                    style={[s.emojiTab, activeEmojiTab === i && { borderBottomColor: theme.primary, borderBottomWidth: 2 }]}
                  >
                    <Text style={[s.emojiTabTxt, { color: activeEmojiTab === i ? theme.primary : theme.textSecondary }]}>
                      {tab}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {activeEmojiTab === 0 && (
                <ScrollView contentContainerStyle={s.emojiGrid}>
                  {EMOJI_CATEGORIES.flatMap(cat => cat.emojis).map((emoji, i) => (
                    <TouchableOpacity key={i} onPress={() => sendEmoji(emoji)} style={s.emojiBtn}>
                      <Text style={s.emojiBtnTxt}>{emoji}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              )}

              {activeEmojiTab === 1 && (
                <ScrollView contentContainerStyle={s.stickerGrid}>
                  {STICKERS.map(sticker => (
                    <TouchableOpacity key={sticker.id} onPress={() => sendSticker(sticker)} style={[s.stickerCard, { backgroundColor: otherBg }]}>
                      <Text style={s.stickerCardEmoji}>{sticker.emoji}</Text>
                      <Text style={[s.stickerCardLabel, { color: theme.textSecondary }]}>{sticker.label}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              )}

              {activeEmojiTab === 2 && (
                <View style={s.fileGrid}>
                  {[
                    { icon: 'image-outline',  label: 'Galerie', action: pickImage, color: '#6366F1' },
                    { icon: 'camera-outline', label: 'Caméra',  action: pickImage, color: '#0EA5E9' },
                  ].map((item, i) => (
                    <TouchableOpacity key={i} onPress={item.action} style={[s.fileCard, { backgroundColor: otherBg }]}>
                      <View style={[s.fileIconWrap, { backgroundColor: item.color + '20' }]}>
                        <Ionicons name={item.icon as any} size={26} color={item.color} />
                      </View>
                      <Text style={[s.fileCardLabel, { color: theme.textSecondary }]}>{item.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          )}

          {/* ── Zone saisie / enregistrement ── */}
          {isRecording || isTranscribing ? (
            <View style={[s.recordArea, { backgroundColor: headerBg, borderTopColor: cardBorder, paddingBottom: inputPaddingBottom }]}>
              {/* Annuler */}
              <TouchableOpacity
                onPress={cancelRecording}
                disabled={isTranscribing}
                style={[s.sideBtn, { borderColor: cardBorder, opacity: isTranscribing ? 0.4 : 1 }]}
              >
                <Ionicons name="trash-outline" size={20} color="#EF4444" />
              </TouchableOpacity>

              {/* Indicateur */}
              <View style={[s.recordIndicator, { backgroundColor: inputBg, borderColor: cardBorder }]}>
                {isTranscribing ? (
                  <>
                    <ActivityIndicator size="small" color={theme.primary} />
                    <Text style={[s.recordDurationTxt, { color: theme.primary, marginLeft: 8 }]}>
                      Transcription...
                    </Text>
                  </>
                ) : (
                  <>
                    <Animated.View style={[s.recordDot, { transform: [{ scale: micPulse }] }]} />
                    <Text style={[s.recordDurationTxt, { color: theme.textPrimary }]}>
                      {formatDuration(recordDuration)}
                    </Text>
                    <Text style={[s.recordHint, { color: theme.textSecondary }]}>Parle maintenant...</Text>
                  </>
                )}
              </View>

              {/* Envoyer */}
              <TouchableOpacity
                onPress={stopAndSendRecording}
                disabled={isTranscribing}
                activeOpacity={0.85}
                style={[s.sendBtn, { opacity: isTranscribing ? 0.4 : 1 }]}
              >
                <LinearGradient colors={[theme.primary, theme.primaryDark]} style={s.sendGrad}>
                  <Ionicons name="send" size={17} color="#fff" />
                </LinearGradient>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={[s.inputArea, { backgroundColor: headerBg, borderTopColor: cardBorder, paddingBottom: inputPaddingBottom }]}>
              {/* Emoji */}
              <TouchableOpacity
                onPress={() => { Keyboard.dismiss(); setShowEmojiPanel(v => !v); }}
                style={[s.sideBtn, {
                  borderColor: cardBorder,
                  backgroundColor: showEmojiPanel ? theme.primary + '20' : 'transparent',
                }]}
              >
                <Ionicons
                  name={showEmojiPanel ? 'close' : 'happy-outline'}
                  size={20}
                  color={showEmojiPanel ? theme.primary : theme.textSecondary}
                />
              </TouchableOpacity>

              {/* Champ texte */}
              <View style={[s.inputBox, { backgroundColor: inputBg, borderColor: cardBorder }]}>
                <TextInput
                  style={[s.inputTxt, { color: theme.textPrimary }]}
                  placeholder="Un message à la communauté..."
                  placeholderTextColor={theme.textSecondary + '80'}
                  value={inputText}
                  onChangeText={setInputText}
                  onFocus={() => setShowEmojiPanel(false)}
                  multiline
                  maxLength={500}
                />
                <TouchableOpacity onPress={pickImage}>
                  <Ionicons name="attach-outline" size={20} color={theme.textSecondary} />
                </TouchableOpacity>
              </View>

              {/* Envoyer ou Micro */}
              {inputText.trim() ? (
                <TouchableOpacity onPress={sendText} activeOpacity={0.85} style={s.sendBtn}>
                  <LinearGradient colors={[theme.primary, theme.primaryDark]} style={s.sendGrad}>
                    <Ionicons name="send" size={17} color="#fff" />
                  </LinearGradient>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity onPress={startRecording} style={[s.sideBtn, { borderColor: cardBorder }]}>
                  <Ionicons name="mic-outline" size={20} color={theme.textSecondary} />
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>
      </KeyboardAvoidingView>

      {/* ── Modal Appel ── */}
      <Modal visible={showCallModal} transparent animationType="fade">
        <View style={s.callOverlay}>
          <LinearGradient colors={['#1E1B4B', '#312E81', '#4C1D95']} style={s.callCard}>
            <View style={s.callHeader}>
              <LinearGradient colors={['#EC4899', '#BE185D']} style={s.callGroupIcon}>
                <Ionicons name="people" size={28} color="#fff" />
              </LinearGradient>
              <Text style={s.callGroupName}>Communauté Miroir IA</Text>
              <Text style={s.callStatus}>{callActive ? formatDuration(callDuration) : 'Appel en cours...'}</Text>
            </View>
            <View style={s.callMembers}>
              {mappedMembers.filter(m => m.online).slice(0, 5).map(m => (
                <Animated.View key={m.id} style={[s.callMemberWrap, { transform: [{ scale: pulseAnim }] }]}>
                  <View style={[s.callMemberAvatar, { backgroundColor: m.color }]}>
                    <Text style={s.callMemberInitials}>{m.initials}</Text>
                  </View>
                  <View style={s.callActiveDot} />
                  <Text style={s.callMemberName}>{m.name.split(' ')[0]}</Text>
                </Animated.View>
              ))}
            </View>
            <View style={s.callControls}>
              <TouchableOpacity
                onPress={() => setMuteMic(v => !v)}
                style={[s.callCtrlBtn, { backgroundColor: muteMic ? '#EF4444' : 'rgba(255,255,255,0.15)' }]}
              >
                <Ionicons name={muteMic ? 'mic-off' : 'mic'} size={22} color="#fff" />
                <Text style={s.callCtrlLabel}>{muteMic ? 'Muet' : 'Micro'}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={endCall} style={s.callEndBtn}>
                <Ionicons name="call" size={28} color="#fff" style={{ transform: [{ rotate: '135deg' }] }} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setMuteSpeaker(v => !v)}
                style={[s.callCtrlBtn, { backgroundColor: muteSpeaker ? '#EF4444' : 'rgba(255,255,255,0.15)' }]}
              >
                <Ionicons name={muteSpeaker ? 'volume-mute' : 'volume-high'} size={22} color="#fff" />
                <Text style={s.callCtrlLabel}>{muteSpeaker ? 'Sourd' : 'Haut-parleur'}</Text>
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </View>
      </Modal>

      {/* ── Modal Paramètres ── */}
      <Modal visible={showSettingsModal} transparent animationType="slide">
        <TouchableOpacity style={s.settingsOverlay} activeOpacity={1} onPress={() => setShowSettingsModal(false)} />
        <View style={[s.settingsSheet, { backgroundColor: panelBg }]}>
          <View style={[s.settingsHandle, { backgroundColor: cardBorder }]} />
          <View style={s.settingsHeader}>
            <LinearGradient colors={['#EC4899', '#BE185D']} style={s.settingsGroupIcon}>
              <Ionicons name="people" size={22} color="#fff" />
            </LinearGradient>
            <View style={{ marginLeft: 14 }}>
              <Text style={[s.settingsGroupName, { color: theme.textPrimary }]}>Communauté Miroir IA</Text>
              <Text style={[s.settingsMemberCount, { color: theme.textSecondary }]}>
                {mappedMembers.length} membre{mappedMembers.length > 1 ? 's' : ''}
              </Text>
            </View>
          </View>
          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={[s.settingsSection, { color: theme.textSecondary }]}>MEMBRES</Text>
            {mappedMembers.map(m => (
              <View key={m.id} style={[s.settingsMemberRow, { borderBottomColor: cardBorder }]}>
                <View style={[s.settingsMemberAvatar, { backgroundColor: m.color }]}>
                  <Text style={s.settingsMemberInitials}>{m.initials}</Text>
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={[s.settingsMemberName, { color: theme.textPrimary }]}>{m.name}</Text>
                  <Text style={[s.settingsMemberRole, { color: m.role === 'Admin' ? theme.primary : theme.textSecondary }]}>
                    {m.role}
                  </Text>
                </View>
                {m.online && <View style={s.settingsOnlineDot} />}
              </View>
            ))}
            <Text style={[s.settingsSection, { color: theme.textSecondary }]}>PARAMÈTRES</Text>
            {[
              { label: 'Notifications',      icon: 'notifications-outline', value: notifEnabled, toggle: () => setNotifEnabled(v => !v) },
              { label: 'Médias automatiques', icon: 'images-outline',        value: mediaEnabled, toggle: () => setMediaEnabled(v => !v) },
            ].map(item => (
              <View key={item.label} style={[s.settingsRow, { borderBottomColor: cardBorder }]}>
                <View style={[s.settingsRowIcon, { backgroundColor: theme.primary + '15' }]}>
                  <Ionicons name={item.icon as any} size={18} color={theme.primary} />
                </View>
                <Text style={[s.settingsRowLabel, { color: theme.textPrimary }]}>{item.label}</Text>
                <TouchableOpacity
                  onPress={item.toggle}
                  style={[s.toggle, { backgroundColor: item.value ? theme.primary : cardBorder }]}
                >
                  <View style={[s.toggleThumb, { marginLeft: item.value ? 20 : 2 }]} />
                </TouchableOpacity>
              </View>
            ))}
            <View style={{ height: 40 }} />
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root:              { flex: 1 },
  header:            { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, gap: 4 },
  backBtn:           { padding: 4, marginRight: 4 },
  groupIcon:         { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  headerTitle:       { fontFamily: 'Sora_600SemiBold', fontSize: 15 },
  headerSub:         { fontFamily: 'Sora_300Light', fontSize: 11, marginTop: 1 },
  hActionBtn:        { width: 32, height: 32, borderRadius: 9, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginLeft: 4 },
  msgList:           { paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  row:               { flexDirection: 'row' },
  rowRight:          { flexDirection: 'row-reverse' },
  avatar:            { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  avatarTxt:         { fontFamily: 'Sora_600SemiBold', fontSize: 13, color: '#fff' },
  avatarPlaceholder: { width: 32 },
  bubbleWrapLeft:    { flex: 1, maxWidth: '78%' },
  bubbleWrapRight:   { flex: 1, maxWidth: '78%', alignItems: 'flex-end' },
  author:            { fontFamily: 'Sora_600SemiBold', fontSize: 12, marginBottom: 3, marginLeft: 4 },
  bubbleLeft:        { borderRadius: 16, borderBottomLeftRadius: 4, paddingHorizontal: 14, paddingVertical: 10 },
  bubbleLeftTxt:     { fontFamily: 'Sora_400Regular', fontSize: 14, lineHeight: 20 },
  bubbleRight:       { borderRadius: 16, borderBottomRightRadius: 4, paddingHorizontal: 14, paddingVertical: 10 },
  bubbleRightTxt:    { fontFamily: 'Sora_400Regular', fontSize: 14, color: '#fff', lineHeight: 20 },
  stickerTxt:        { fontSize: 40, marginVertical: 4 },
  msgImage:          { width: 200, height: 150, borderRadius: 12, marginTop: 4 },
  time:              { fontFamily: 'Sora_300Light', fontSize: 11, marginTop: 3, marginHorizontal: 4 },
  dateSep:           { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 16 },
  dateLine:          { flex: 1, height: 1 },
  dateText:          { fontFamily: 'Sora_300Light', fontSize: 12, paddingHorizontal: 8 },
  inputArea:         { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 12, paddingTop: 10, borderTopWidth: 1 },
  sideBtn:           { width: 42, height: 42, borderRadius: 13, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  inputBox:          { flex: 1, flexDirection: 'row', alignItems: 'flex-end', gap: 8, borderWidth: 1, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10, maxHeight: 120 },
  inputTxt:          { flex: 1, fontFamily: 'Sora_400Regular', fontSize: 14, maxHeight: 80 },
  sendBtn:           { width: 42, height: 42 },
  sendGrad:          { flex: 1, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  audioBubble:       { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 16, paddingHorizontal: 10, paddingVertical: 8, minWidth: 170 },
  audioPlayBtn:      { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  audioWave:         { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 2, height: 22 },
  audioWaveBar:      { width: 2.5, borderRadius: 2 },
  audioDuration:     { fontFamily: 'Sora_300Light', fontSize: 11 },
  recordArea:        { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingTop: 10, borderTopWidth: 1 },
  recordIndicator:   { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12 },
  recordDot:         { width: 10, height: 10, borderRadius: 5, backgroundColor: '#EF4444' },
  recordDurationTxt: { fontFamily: 'Sora_600SemiBold', fontSize: 14 },
  recordHint:        { fontFamily: 'Sora_300Light', fontSize: 12, marginLeft: 'auto' },
  emojiPanel:        { height: 280, borderTopWidth: 1 },
  emojiTabs:         { flexDirection: 'row', borderBottomWidth: 1 },
  emojiTab:          { flex: 1, paddingVertical: 12, alignItems: 'center' },
  emojiTabTxt:       { fontFamily: 'Sora_600SemiBold', fontSize: 13 },
  emojiGrid:         { flexDirection: 'row', flexWrap: 'wrap', padding: 8, gap: 4 },
  emojiBtn:          { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  emojiBtnTxt:       { fontSize: 26 },
  stickerGrid:       { flexDirection: 'row', flexWrap: 'wrap', padding: 12, gap: 10 },
  stickerCard:       { width: 80, height: 80, borderRadius: 16, alignItems: 'center', justifyContent: 'center', gap: 4 },
  stickerCardEmoji:  { fontSize: 32 },
  stickerCardLabel:  { fontFamily: 'Sora_300Light', fontSize: 10 },
  fileGrid:          { flexDirection: 'row', flexWrap: 'wrap', padding: 16, gap: 16, justifyContent: 'center' },
  fileCard:          { width: 80, height: 90, borderRadius: 16, alignItems: 'center', justifyContent: 'center', gap: 8 },
  fileIconWrap:      { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  fileCardLabel:     { fontFamily: 'Sora_300Light', fontSize: 11 },
  callOverlay:       { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  callCard:          { width: '100%', borderRadius: 28, padding: 28, alignItems: 'center', gap: 24 },
  callHeader:        { alignItems: 'center', gap: 10 },
  callGroupIcon:     { width: 72, height: 72, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  callGroupName:     { fontFamily: 'Sora_600SemiBold', fontSize: 20, color: '#fff' },
  callStatus:        { fontFamily: 'Sora_300Light', fontSize: 15, color: 'rgba(255,255,255,0.65)' },
  callMembers:       { flexDirection: 'row', gap: 20, justifyContent: 'center' },
  callMemberWrap:    { alignItems: 'center', gap: 6 },
  callMemberAvatar:  { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.3)' },
  callMemberInitials:{ fontFamily: 'Sora_600SemiBold', fontSize: 18, color: '#fff' },
  callActiveDot:     { width: 10, height: 10, borderRadius: 5, backgroundColor: '#10B981', position: 'absolute', bottom: 20, right: -2, borderWidth: 2, borderColor: '#312E81' },
  callMemberName:    { fontFamily: 'Sora_300Light', fontSize: 11, color: 'rgba(255,255,255,0.75)' },
  callControls:      { flexDirection: 'row', alignItems: 'center', gap: 20 },
  callCtrlBtn:       { width: 60, height: 60, borderRadius: 18, alignItems: 'center', justifyContent: 'center', gap: 4 },
  callCtrlLabel:     { fontFamily: 'Sora_300Light', fontSize: 9, color: '#fff', textAlign: 'center' },
  callEndBtn:        { width: 70, height: 70, borderRadius: 21, backgroundColor: '#EF4444', alignItems: 'center', justifyContent: 'center' },
  settingsOverlay:   { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  settingsSheet:     { maxHeight: '85%', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 12 },
  settingsHandle:    { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 16 },
  settingsHeader:    { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  settingsGroupIcon: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  settingsGroupName: { fontFamily: 'Sora_600SemiBold', fontSize: 17 },
  settingsMemberCount:{ fontFamily: 'Sora_300Light', fontSize: 13, marginTop: 2 },
  settingsSection:   { fontFamily: 'Sora_600SemiBold', fontSize: 11, letterSpacing: 1, marginTop: 20, marginBottom: 8 },
  settingsMemberRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 0.5 },
  settingsMemberAvatar:  { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  settingsMemberInitials:{ fontFamily: 'Sora_600SemiBold', fontSize: 14, color: '#fff' },
  settingsMemberName:    { fontFamily: 'Sora_400Regular', fontSize: 15 },
  settingsMemberRole:    { fontFamily: 'Sora_300Light', fontSize: 12, marginTop: 1 },
  settingsOnlineDot:     { width: 8, height: 8, borderRadius: 4, backgroundColor: '#10B981' },
  settingsRow:       { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 0.5, gap: 14 },
  settingsRowIcon:   { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  settingsRowLabel:  { flex: 1, fontFamily: 'Sora_400Regular', fontSize: 15 },
  toggle:            { width: 44, height: 26, borderRadius: 13, justifyContent: 'center' },
  toggleThumb:       { width: 20, height: 20, borderRadius: 10, backgroundColor: '#fff' },
});