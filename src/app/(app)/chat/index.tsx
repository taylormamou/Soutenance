// app/(app)/chat.tsx
import { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Animated,
  FlatList, TextInput, KeyboardAvoidingView, Platform,
  SafeAreaView, Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFonts, Sora_300Light, Sora_400Regular, Sora_600SemiBold, Sora_800ExtraBold } from '@expo-google-fonts/sora';
import { useTheme } from 'src/constants/theme';

const { width } = Dimensions.get('window');

// ── Types ─────────────────────────────────────────────────────────────────────
type Message = {
  id: string;
  author: string;
  initials: string;
  text: string;
  time: string;
  mine: boolean;
  color: string;
  isAI?: boolean;
};

type ChatMode = 'list' | 'community' | 'ai';

// ── Messages mock — Communauté ────────────────────────────────────────────────
const COMMUNITY_MSGS: Message[] = [
  { id: '1', author: 'Amara',  initials: 'A', text: 'Bonjour tout le monde 👋',                         time: '09:12', mine: false, color: '#6366F1' },
  { id: '2', author: 'Kwame',  initials: 'K', text: 'La détection d\'objets est incroyable 🔥',          time: '09:14', mine: false, color: '#0EA5E9' },
  { id: '3', author: 'Moi',    initials: 'D', text: 'Oui j\'ai testé hier, c\'est vraiment précis !',    time: '09:15', mine: true,  color: '#6366F1' },
  { id: '4', author: 'Sophie', initials: 'S', text: 'Quelqu\'un a essayé le mode miroir LSF ?',          time: '09:18', mine: false, color: '#EC4899' },
  { id: '5', author: 'Amara',  initials: 'A', text: 'Oui ! La reconnaissance des signes est top 🤟',     time: '09:20', mine: false, color: '#6366F1' },
  { id: '6', author: 'Moi',    initials: 'D', text: 'Je l\'utilise tous les jours maintenant 😊',        time: '09:22', mine: true,  color: '#6366F1' },
];

// ── Messages mock — Assistant IA ──────────────────────────────────────────────
const AI_MSGS: Message[] = [
  { id: 'a1', author: 'Miroir IA', initials: '✦', text: 'Bonjour ! Je suis ton assistant personnel. Je peux t\'aider avec la détection d\'objets, la langue des signes ou répondre à tes questions. Comment puis-je t\'aider ?', time: '09:00', mine: false, color: '#6366F1', isAI: true },
  { id: 'a2', author: 'Moi', initials: 'D', text: 'Comment fonctionne la détection d\'objets ?', time: '09:01', mine: true, color: '#6366F1' },
  { id: 'a3', author: 'Miroir IA', initials: '✦', text: 'La détection utilise YOLO (You Only Look Once), un modèle d\'IA ultra-rapide. Il analyse chaque image de ta caméra en temps réel et identifie les objets avec leur nom et un niveau de confiance. Veux-tu l\'essayer maintenant ?', time: '09:01', mine: false, color: '#6366F1', isAI: true },
];

export default function ChatScreen() {
  const router = useRouter();
  const { theme, isDark } = useTheme();

  // ── État ─────────────────────────────────────────────────────────────────────
  const [mode,          setMode]          = useState<ChatMode>('list');
  const [communityMsgs, setCommunityMsgs] = useState<Message[]>(COMMUNITY_MSGS);
  const [aiMsgs,        setAiMsgs]        = useState<Message[]>(AI_MSGS);
  const [inputText,     setInputText]     = useState('');
  const [isTyping,      setIsTyping]      = useState(false);
  const [aiLoading,     setAiLoading]     = useState(false);

  const flatListRef = useRef<FlatList>(null);
  const fade        = useRef(new Animated.Value(0)).current;
  const slideX      = useRef(new Animated.Value(0)).current;

  const [fontsLoaded] = useFonts({
    Sora_300Light, Sora_400Regular, Sora_600SemiBold, Sora_800ExtraBold,
  });

  useEffect(() => {
    Animated.timing(fade, { toValue: 1, duration: 500, useNativeDriver: true }).start();
  }, []);

  // ── Simulation "typing" communauté ────────────────────────────────────────────
  useEffect(() => {
    if (mode !== 'community') return;
    const t1 = setTimeout(() => setIsTyping(true), 3000);
    const t2 = setTimeout(() => {
      setIsTyping(false);
      setCommunityMsgs(prev => [...prev, {
        id:       Date.now().toString(),
        author:   'Kwame', initials: 'K',
        text:     'Est-ce que l\'app supporte la LSF camerounaise ?',
        time:     new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
        mine: false, color: '#0EA5E9',
      }]);
    }, 5000);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [mode]);

  // ── Transition entre vues ────────────────────────────────────────────────────
  const openChat = (newMode: ChatMode) => {
    Animated.sequence([
      Animated.timing(fade, { toValue: 0, duration: 150, useNativeDriver: true }),
    ]).start(() => {
      setMode(newMode);
      setInputText('');
      Animated.timing(fade, { toValue: 1, duration: 300, useNativeDriver: true }).start();
    });
  };

  const goBack = () => {
    if (mode === 'list') { router.back(); return; }
    openChat('list');
  };

  // ── Envoi message communauté ─────────────────────────────────────────────────
  const sendCommunity = () => {
    const text = inputText.trim();
    if (!text) return;
    setCommunityMsgs(prev => [...prev, {
      id: Date.now().toString(), author: 'Moi', initials: 'D',
      text, mine: true, color: '#6366F1',
      time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
    }]);
    setInputText('');
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    // 👉 await api.post('/chat/community', { text });
  };

  // ── Envoi message assistant IA ────────────────────────────────────────────────
  const sendAI = async () => {
    const text = inputText.trim();
    if (!text || aiLoading) return;

    // Ajoute le message utilisateur
    const userMsg: Message = {
      id: Date.now().toString(), author: 'Moi', initials: 'D',
      text, mine: true, color: '#6366F1',
      time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
    };
    setAiMsgs(prev => [...prev, userMsg]);
    setInputText('');
    setAiLoading(true);
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);

    // 👉 Remplace par : const res = await api.post('/ai/chat', { message: text });
    // Simulation réponse IA après 1.5s
    setTimeout(() => {
      setAiLoading(false);
      setAiMsgs(prev => [...prev, {
        id:       (Date.now() + 1).toString(),
        author:   'Miroir IA', initials: '✦',
        text:     `Bonne question ! Concernant "${text}", je t'invite à explorer les fonctionnalités de détection et LSF directement depuis l'accueil. N'hésite pas si tu as d'autres questions 🤖`,
        time:     new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
        mine: false, color: '#6366F1', isAI: true,
      }]);
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    }, 1500);
  };

  if (!fontsLoaded) return null;

  // ── Couleurs dynamiques ───────────────────────────────────────────────────────
  const headerBg   = isDark ? 'rgba(15,23,42,0.98)' : '#FFFFFF';
  const cardBg     = isDark ? 'rgba(255,255,255,0.04)' : theme.surface;
  const cardBorder = isDark ? 'rgba(255,255,255,0.08)' : theme.border;
  const inputBg    = isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9';
  const inputBorder= isDark ? 'rgba(255,255,255,0.1)'  : theme.border;
  const otherBg    = isDark ? 'rgba(255,255,255,0.07)' : '#F1F5F9';
  const aiBubbleBg = isDark ? 'rgba(99,102,241,0.12)'  : '#EEF2FF';
  const myMsgColors= [theme.primary, theme.primaryDark] as [string, string];

  // ── Rendu bulle message ────────────────────────────────────────────────────
  const renderMsg = ({ item, index }: { item: Message; index: number }) => {
    const msgs    = mode === 'community' ? communityMsgs : aiMsgs;
    const isFirst = index === 0 || msgs[index - 1].author !== item.author;

    if (item.mine) {
      return (
        <View style={[s.row, s.rowRight]}>
          <View style={s.bubbleWrapRight}>
            <Text style={[s.time, { color: theme.textSecondary, textAlign: 'right' }]}>{item.time}</Text>
            <LinearGradient colors={myMsgColors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.bubbleRight}>
              <Text style={s.bubbleRightTxt}>{item.text}</Text>
            </LinearGradient>
          </View>
          <LinearGradient colors={[theme.primary, theme.accent]} style={s.avatar}>
            <Text style={s.avatarTxt}>D</Text>
          </LinearGradient>
        </View>
      );
    }

    // Message IA — style spécial
    if (item.isAI) {
      return (
        <View style={[s.row, { alignItems: 'flex-start', gap: 10 }]}>
          {/* Orbe IA */}
          <LinearGradient colors={[theme.primary, theme.accent]} style={s.aiOrb}>
            <Text style={s.aiOrbTxt}>✦</Text>
          </LinearGradient>
          <View style={[s.aiBubble, { backgroundColor: aiBubbleBg, borderColor: theme.primary + '30' }]}>
            <Text style={[s.aiLabel, { color: theme.primary }]}>Miroir IA</Text>
            <Text style={[s.bubbleLeftTxt, { color: theme.textPrimary }]}>{item.text}</Text>
            <Text style={[s.time, { color: theme.textSecondary, marginTop: 4 }]}>{item.time}</Text>
          </View>
        </View>
      );
    }

    // Message communauté reçu
    return (
      <View style={[s.row, { alignItems: 'flex-end', gap: 8 }]}>
        {isFirst
          ? <View style={[s.avatar, { backgroundColor: item.color }]}><Text style={s.avatarTxt}>{item.initials}</Text></View>
          : <View style={s.avatarPlaceholder} />
        }
        <View style={s.bubbleWrapLeft}>
          {isFirst && <Text style={[s.author, { color: item.color }]}>{item.author}</Text>}
          <View style={[s.bubbleLeft, { backgroundColor: otherBg }]}>
            <Text style={[s.bubbleLeftTxt, { color: theme.textPrimary }]}>{item.text}</Text>
          </View>
          <Text style={[s.time, { color: theme.textSecondary }]}>{item.time}</Text>
        </View>
      </View>
    );
  };

  // ══════════════════════════════════════════════════════════════════════════════
  // VUE LISTE — choix entre Communauté et Assistant IA
  // ══════════════════════════════════════════════════════════════════════════════
  if (mode === 'list') {
    return (
      <View style={[s.root, { backgroundColor: theme.background }]}>
        <SafeAreaView style={{ backgroundColor: headerBg }}>
          <View style={[s.header, { backgroundColor: headerBg, borderBottomColor: cardBorder }]}>
            <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
              <Ionicons name="chevron-back" size={24} color={theme.textPrimary} />
            </TouchableOpacity>
            <Text style={[s.headerTitle, { color: theme.textPrimary, flex: 1 }]}>Messages</Text>
          </View>
        </SafeAreaView>

        <Animated.View style={{ flex: 1, opacity: fade, padding: 20 }}>

          {/* ── Assistant IA ── */}
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={() => openChat('ai')}
            style={s.chatListItem}
          >
            <LinearGradient colors={[theme.primary, theme.accent]} style={s.chatListOrb}>
              <Text style={s.aiOrbTxt}>✦</Text>
            </LinearGradient>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <View style={s.chatListRow}>
                <Text style={[s.chatListName, { color: theme.textPrimary }]}>Assistant Miroir IA</Text>
                <Text style={[s.chatListTime, { color: theme.textSecondary }]}>09:01</Text>
              </View>
              <Text style={[s.chatListPreview, { color: theme.textSecondary }]} numberOfLines={1}>
                Veux-tu l'essayer maintenant ?
              </Text>
            </View>
            {/* Badge IA */}
            <View style={[s.aiBadge, { backgroundColor: theme.primary + '20', borderColor: theme.primary + '40' }]}>
              <Text style={[s.aiBadgeTxt, { color: theme.primary }]}>IA</Text>
            </View>
          </TouchableOpacity>

          {/* Séparateur */}
          <View style={s.listSep}>
            <View style={[s.listSepLine, { backgroundColor: cardBorder }]} />
            <Text style={[s.listSepTxt, { color: theme.textSecondary }]}>Groupes</Text>
            <View style={[s.listSepLine, { backgroundColor: cardBorder }]} />
          </View>

          {/* ── Communauté générale ── */}
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={() => openChat('community')}
            style={s.chatListItem}
          >
            <LinearGradient colors={['#EC4899', '#BE185D']} style={s.chatListOrb}>
              <Ionicons name="people" size={20} color="#fff" />
            </LinearGradient>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <View style={s.chatListRow}>
                <Text style={[s.chatListName, { color: theme.textPrimary }]}>Communauté Miroir IA</Text>
                <Text style={[s.chatListTime, { color: theme.textSecondary }]}>09:22</Text>
              </View>
              <Text style={[s.chatListPreview, { color: theme.textSecondary }]} numberOfLines={1}>
                Je l'utilise tous les jours maintenant 😊
              </Text>
            </View>
            {/* Badge non lus */}
            <View style={s.unreadBadge}>
              <Text style={s.unreadTxt}>3</Text>
            </View>
          </TouchableOpacity>

        </Animated.View>
      </View>
    );
  }

  // ══════════════════════════════════════════════════════════════════════════════
  // VUE CHAT — Communauté ou Assistant IA
  // ══════════════════════════════════════════════════════════════════════════════
  const isCommunity = mode === 'community';
  const messages    = isCommunity ? communityMsgs : aiMsgs;
  const sendMsg     = isCommunity ? sendCommunity  : sendAI;

  return (
    <View style={[s.root, { backgroundColor: theme.background }]}>

      {/* ── Header ── */}
      <SafeAreaView style={{ backgroundColor: headerBg }}>
        <View style={[s.header, { backgroundColor: headerBg, borderBottomColor: cardBorder }]}>

          <TouchableOpacity onPress={goBack} style={s.backBtn}>
            <Ionicons name="chevron-back" size={24} color={theme.textPrimary} />
          </TouchableOpacity>

          {/* Info chat */}
          <View style={s.headerCenter}>
            {isCommunity ? (
              <LinearGradient colors={['#EC4899', '#BE185D']} style={s.groupIcon}>
                <Ionicons name="people" size={18} color="#fff" />
              </LinearGradient>
            ) : (
              <LinearGradient colors={[theme.primary, theme.accent]} style={s.groupIcon}>
                <Text style={{ fontSize: 16 }}>✦</Text>
              </LinearGradient>
            )}
            <View style={{ marginLeft: 10 }}>
              <Text style={[s.headerTitle, { color: theme.textPrimary }]}>
                {isCommunity ? 'Communauté Miroir IA' : 'Assistant Miroir IA'}
              </Text>
              <Text style={[s.headerSub, { color: isCommunity ? theme.success : theme.primary }]}>
                {isCommunity ? '● 24 membres en ligne' : '● Toujours disponible'}
              </Text>
            </View>
          </View>

          {/* Actions */}
          <View style={s.headerActions}>
            {isCommunity && (
              <TouchableOpacity style={[s.hActionBtn, { borderColor: cardBorder }]}>
                <Ionicons name="call-outline" size={17} color={theme.textPrimary} />
              </TouchableOpacity>
            )}
            <TouchableOpacity style={[s.hActionBtn, { borderColor: cardBorder }]}>
              <Ionicons name="ellipsis-vertical" size={17} color={theme.textPrimary} />
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>

      {/* ── Messages ── */}
      <Animated.View style={{ flex: 1, opacity: fade }}>
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={item => item.id}
          renderItem={renderMsg}
          contentContainerStyle={s.msgList}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}

          ListHeaderComponent={
            <View style={s.dateSep}>
              <View style={[s.dateLine, { backgroundColor: cardBorder }]} />
              <Text style={[s.dateText, { color: theme.textSecondary, backgroundColor: theme.background }]}>
                Aujourd'hui
              </Text>
              <View style={[s.dateLine, { backgroundColor: cardBorder }]} />
            </View>
          }

          ListFooterComponent={
            // Indicateur typing communauté
            isCommunity && isTyping ? (
              <View style={[s.row, { gap: 8, paddingHorizontal: 16, marginTop: 4 }]}>
                <View style={[s.avatar, { backgroundColor: '#0EA5E9' }]}>
                  <Text style={s.avatarTxt}>K</Text>
                </View>
                <View style={[s.typingBubble, { backgroundColor: otherBg }]}>
                  {[0,1,2].map(i => <View key={i} style={[s.typingDot, { backgroundColor: theme.textSecondary }]} />)}
                </View>
              </View>
            )
            // Indicateur réponse IA
            : !isCommunity && aiLoading ? (
              <View style={[s.row, { gap: 10, paddingHorizontal: 16, marginTop: 8 }]}>
                <LinearGradient colors={[theme.primary, theme.accent]} style={s.aiOrb}>
                  <Text style={s.aiOrbTxt}>✦</Text>
                </LinearGradient>
                <View style={[s.aiBubble, { backgroundColor: aiBubbleBg, borderColor: theme.primary + '30' }]}>
                  <Text style={[s.aiLabel, { color: theme.primary }]}>Miroir IA réfléchit...</Text>
                  <View style={s.typingDots}>
                    {[0,1,2].map(i => <View key={i} style={[s.typingDot, { backgroundColor: theme.primary }]} />)}
                  </View>
                </View>
              </View>
            ) : null
          }
        />
      </Animated.View>

      {/* ── Zone de saisie ── */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <View style={[s.inputArea, {
          backgroundColor: headerBg,
          borderTopColor:  cardBorder,
          paddingBottom:   Platform.OS === 'ios' ? 28 : 12,
        }]}>

          {/* Emoji */}
          <TouchableOpacity style={[s.sideBtn, { borderColor: cardBorder }]}>
            <Ionicons name="happy-outline" size={20} color={theme.textSecondary} />
          </TouchableOpacity>

          {/* Champ */}
          <View style={[s.inputBox, { backgroundColor: inputBg, borderColor: inputBorder }]}>
            <TextInput
              style={[s.inputTxt, { color: theme.textPrimary }]}
              placeholder={isCommunity ? 'Un message à la communauté...' : 'Pose ta question à l\'IA...'}
              placeholderTextColor={theme.textSecondary + '80'}
              value={inputText}
              onChangeText={setInputText}
              multiline
              maxLength={500}
            />
            <TouchableOpacity>
              <Ionicons name="attach-outline" size={20} color={theme.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Envoyer / Micro */}
          {inputText.trim() ? (
            <TouchableOpacity onPress={sendMsg} activeOpacity={0.85} style={s.sendBtn}>
              <LinearGradient colors={[theme.primary, theme.primaryDark]} style={s.sendGrad}>
                <Ionicons name="send" size={17} color="#fff" />
              </LinearGradient>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={[s.sideBtn, { borderColor: cardBorder }]}>
              <Ionicons name="mic-outline" size={20} color={theme.textSecondary} />
            </TouchableOpacity>
          )}

        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root: { flex: 1 },

  // Header
  header:        { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1 },
  backBtn:       { padding: 4, marginRight: 4 },
  headerCenter:  { flex: 1, flexDirection: 'row', alignItems: 'center' },
  groupIcon:     { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  headerTitle:   { fontFamily: 'Sora_600SemiBold', fontSize: 15 },
  headerSub:     { fontFamily: 'Sora_300Light', fontSize: 11, marginTop: 1 },
  headerActions: { flexDirection: 'row', gap: 8 },
  hActionBtn:    { width: 32, height: 32, borderRadius: 9, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },

  // Liste des chats
  chatListItem:  { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 4 },
  chatListOrb:   { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  chatListRow:   { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3 },
  chatListName:  { fontFamily: 'Sora_600SemiBold', fontSize: 15 },
  chatListTime:  { fontFamily: 'Sora_300Light', fontSize: 12 },
  chatListPreview:{ fontFamily: 'Sora_300Light', fontSize: 13 },
  listSep:       { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 16 },
  listSepLine:   { flex: 1, height: 1 },
  listSepTxt:    { fontFamily: 'Sora_300Light', fontSize: 12 },
  aiBadge:       { borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, marginLeft: 8 },
  aiBadgeTxt:    { fontFamily: 'Sora_600SemiBold', fontSize: 11 },
  unreadBadge:   { backgroundColor: '#EC4899', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3, marginLeft: 8 },
  unreadTxt:     { fontFamily: 'Sora_600SemiBold', fontSize: 11, color: '#fff' },

  // Messages
  msgList:  { paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  row:      { flexDirection: 'row' },
  rowRight: { flexDirection: 'row-reverse' },

  // Avatars
  avatar:           { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  avatarTxt:        { fontFamily: 'Sora_600SemiBold', fontSize: 13, color: '#fff' },
  avatarPlaceholder:{ width: 32 },

  // Bulles gauche
  bubbleWrapLeft: { flex: 1, maxWidth: '78%' },
  author:         { fontFamily: 'Sora_600SemiBold', fontSize: 12, marginBottom: 3, marginLeft: 4 },
  bubbleLeft:     { borderRadius: 16, borderBottomLeftRadius: 4, paddingHorizontal: 14, paddingVertical: 10 },
  bubbleLeftTxt:  { fontFamily: 'Sora_400Regular', fontSize: 14, lineHeight: 20 },

  // Bulles droite
  bubbleWrapRight:{ flex: 1, maxWidth: '78%', alignItems: 'flex-end' },
  bubbleRight:    { borderRadius: 16, borderBottomRightRadius: 4, paddingHorizontal: 14, paddingVertical: 10 },
  bubbleRightTxt: { fontFamily: 'Sora_400Regular', fontSize: 14, color: '#fff', lineHeight: 20 },

  // Bulle IA
  aiOrb:    { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  aiOrbTxt: { fontSize: 16, color: '#fff' },
  aiBubble: { flex: 1, maxWidth: '80%', borderWidth: 1, borderRadius: 16, borderTopLeftRadius: 4, paddingHorizontal: 14, paddingVertical: 10 },
  aiLabel:  { fontFamily: 'Sora_600SemiBold', fontSize: 11, marginBottom: 4 },

  time:   { fontFamily: 'Sora_300Light', fontSize: 11, marginTop: 3, marginHorizontal: 4 },

  // Séparateur date
  dateSep:  { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 16 },
  dateLine: { flex: 1, height: 1 },
  dateText: { fontFamily: 'Sora_300Light', fontSize: 12, paddingHorizontal: 8 },

  // Typing
  typingBubble: { borderRadius: 16, borderBottomLeftRadius: 4, paddingHorizontal: 14, paddingVertical: 12, flexDirection: 'row', gap: 4 },
  typingDots:   { flexDirection: 'row', gap: 4, marginTop: 4 },
  typingDot:    { width: 6, height: 6, borderRadius: 3, opacity: 0.5 },

  // Zone saisie
  inputArea: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 12, paddingTop: 10, borderTopWidth: 1 },
  sideBtn:   { width: 42, height: 42, borderRadius: 13, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  inputBox:  { flex: 1, flexDirection: 'row', alignItems: 'flex-end', gap: 8, borderWidth: 1, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10, maxHeight: 120 },
  inputTxt:  { flex: 1, fontFamily: 'Sora_400Regular', fontSize: 14, maxHeight: 80 },
  sendBtn:   { width: 42, height: 42 },
  sendGrad:  { flex: 1, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});