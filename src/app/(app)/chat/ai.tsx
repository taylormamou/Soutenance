// app/(app)/chat/ai.tsx
import { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Animated,
  FlatList, TextInput, KeyboardAvoidingView, Platform,
  Keyboard, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFonts, Sora_300Light, Sora_400Regular, Sora_600SemiBold } from '@expo-google-fonts/sora';
import { useTheme } from 'src/constants/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from 'src/lib/supabase';
import { useAuth } from 'src/features/auth/authprovider';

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

const INITIAL_MSGS: Message[] = [
  {
    id: 'a1', author: 'Miroir IA', initials: '✦', mine: false, color: '#6366F1', isAI: true,
    time: '09:00',
    text: "Bonjour ! Je suis ton assistant personnel. Je peux t'aider avec la détection d'objets, la langue des signes ou répondre à tes questions. Comment puis-je t'aider ?",
  },
  {
    id: 'a2', author: 'Moi', initials: 'D', mine: true, color: '#6366F1',
    time: '09:01',
    text: "Comment fonctionne la détection d'objets ?",
  },
  {
    id: 'a3', author: 'Miroir IA', initials: '✦', mine: false, color: '#6366F1', isAI: true,
    time: '09:01',
    text: "La détection utilise YOLO (You Only Look Once), un modèle d'IA ultra-rapide. Il analyse chaque image de ta caméra en temps réel et identifie les objets avec leur nom et un niveau de confiance. Veux-tu l'essayer maintenant ?",
  },
];

export default function AIChatScreen() {
  const router = useRouter();
  const { theme, isDark } = useTheme();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();

  const [msgs, setMsgs] = useState<Message[]>(INITIAL_MSGS);
  const [inputText, setInputText] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const flatListRef = useRef<FlatList>(null);
  const fade = useRef(new Animated.Value(0)).current;

  const [fontsLoaded] = useFonts({
    Sora_300Light, Sora_400Regular, Sora_600SemiBold,
  });

  useEffect(() => {
    Animated.timing(fade, { toValue: 1, duration: 400, useNativeDriver: true }).start();
  }, []);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', e => setKeyboardHeight(e.endCoordinates.height));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardHeight(0));
    return () => { show.remove(); hide.remove(); };
  }, []);

  const sendMsg = async () => {
    const text = inputText.trim();
    if (!text || aiLoading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      author: 'Moi', initials: 'D', mine: true, color: '#6366F1',
      text,
      time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
    };

    setMsgs(prev => [...prev, userMsg]);
    setInputText('');
    setAiLoading(true);
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);

    try {
      const { data, error } = await supabase.functions.invoke('chat-ai', {
        body: {
          message: text,
          history: msgs,
          userName: user?.prenom || 'Utilisateur',
        },
      });

      if (error) throw error;

      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        author: 'Miroir IA', initials: '✦', mine: false, color: '#6366F1', isAI: true,
        text: data.reply,
        time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
      };

      setMsgs(prev => [...prev, aiMsg]);
    } catch (e: any) {
      Alert.alert('Erreur', e.message || "Impossible de contacter l'assistant IA");
    } finally {
      setAiLoading(false);
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    }
  };

  if (!fontsLoaded) return null;

  const headerBg    = isDark ? 'rgba(15,23,42,0.98)' : '#FFFFFF';
  const cardBorder  = isDark ? 'rgba(255,255,255,0.08)' : theme.border;
  const inputBg     = isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9';
  const aiBubbleBg  = isDark ? 'rgba(99,102,241,0.12)' : '#EEF2FF';
  const myColors    = [theme.primary, theme.primaryDark] as [string, string];

  const tabBarHeight = Platform.OS === 'ios' ? 84 : 64;
  const inputPaddingBottom = keyboardHeight > 0 ? 0 : Math.max(tabBarHeight, 12);

  const renderMsg = ({ item }: { item: Message }) => {
    if (item.mine) {
      return (
        <View style={[s.row, s.rowRight]}>
          <View style={s.bubbleWrapRight}>
            <Text style={[s.time, { color: theme.textSecondary, textAlign: 'right' }]}>{item.time}</Text>
            <LinearGradient colors={myColors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.bubbleRight}>
              <Text style={s.bubbleRightTxt}>{item.text}</Text>
            </LinearGradient>
          </View>
          <View style={[s.avatar, { backgroundColor: theme.primary }]}>
            <Text style={s.avatarTxt}>D</Text>
          </View>
        </View>
      );
    }

    return (
      <View style={[s.row, { alignItems: 'flex-start', gap: 10 }]}>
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
  };

  return (
    <View style={[s.root, { backgroundColor: theme.background }]}>

      {/* Header */}
      <View style={{ paddingTop: insets.top, backgroundColor: headerBg, borderBottomWidth: 1, borderBottomColor: cardBorder }}>
        <View style={s.header}>
          <TouchableOpacity onPress={() => router.push('/(app)/chat')} style={s.backBtn}>
            <Ionicons name="chevron-back" size={24} color={theme.textPrimary} />
          </TouchableOpacity>
          <LinearGradient colors={[theme.primary, theme.accent]} style={s.groupIcon}>
            <Text style={{ fontSize: 16 }}>✦</Text>
          </LinearGradient>
          <View style={{ marginLeft: 10, flex: 1 }}>
            <Text style={[s.headerTitle, { color: theme.textPrimary }]}>Assistant Miroir IA</Text>
            <Text style={[s.headerSub, { color: theme.primary }]}>● Toujours disponible</Text>
          </View>
          <TouchableOpacity style={[s.hActionBtn, { borderColor: cardBorder }]}>
            <Ionicons name="ellipsis-vertical" size={17} color={theme.textPrimary} />
          </TouchableOpacity>
        </View>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ flex: 1 }}>

          {/* Messages */}
          <Animated.View style={{ flex: 1, opacity: fade }}>
            <FlatList
              ref={flatListRef}
              data={msgs}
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
                  <Text style={[s.dateText, { color: theme.textSecondary, backgroundColor: theme.background }]}>Aujourd'hui</Text>
                  <View style={[s.dateLine, { backgroundColor: cardBorder }]} />
                </View>
              }
              ListFooterComponent={
                aiLoading ? (
                  <View style={[s.row, { gap: 10, paddingHorizontal: 16, marginTop: 8 }]}>
                    <LinearGradient colors={[theme.primary, theme.accent]} style={s.aiOrb}>
                      <Text style={s.aiOrbTxt}>✦</Text>
                    </LinearGradient>
                    <View style={[s.aiBubble, { backgroundColor: aiBubbleBg, borderColor: theme.primary + '30' }]}>
                      <Text style={[s.aiLabel, { color: theme.primary }]}>Miroir IA réfléchit...</Text>
                      <View style={s.typingDots}>
                        {[0, 1, 2].map(i => <View key={i} style={[s.typingDot, { backgroundColor: theme.primary }]} />)}
                      </View>
                    </View>
                  </View>
                ) : null
              }
            />
          </Animated.View>

          {/* Zone de saisie */}
          <View style={[s.inputArea, { backgroundColor: headerBg, borderTopColor: cardBorder, paddingBottom: inputPaddingBottom }]}>
            <TouchableOpacity style={[s.sideBtn, { borderColor: cardBorder }]}>
              <Ionicons name="happy-outline" size={20} color={theme.textSecondary} />
            </TouchableOpacity>
            <View style={[s.inputBox, { backgroundColor: inputBg, borderColor: cardBorder }]}>
              <TextInput
                style={[s.inputTxt, { color: theme.textPrimary }]}
                placeholder="Pose ta question à l'IA..."
                placeholderTextColor={theme.textSecondary + '80'}
                value={inputText}
                onChangeText={setInputText}
                multiline
                maxLength={500}
                returnKeyType="default"
                blurOnSubmit={false}
              />
              <TouchableOpacity>
                <Ionicons name="attach-outline" size={20} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>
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
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },

  header:      { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, gap: 4 },
  backBtn:     { padding: 4, marginRight: 4 },
  groupIcon:   { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Sora_600SemiBold', fontSize: 15 },
  headerSub:   { fontFamily: 'Sora_300Light', fontSize: 11, marginTop: 1 },
  hActionBtn:  { width: 32, height: 32, borderRadius: 9, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginLeft: 4 },

  msgList:  { paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  row:      { flexDirection: 'row' },
  rowRight: { flexDirection: 'row-reverse' },

  avatar:    { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  avatarTxt: { fontFamily: 'Sora_600SemiBold', fontSize: 13, color: '#fff' },

  bubbleWrapRight: { flex: 1, maxWidth: '78%', alignItems: 'flex-end' },
  bubbleRight:     { borderRadius: 16, borderBottomRightRadius: 4, paddingHorizontal: 14, paddingVertical: 10 },
  bubbleRightTxt:  { fontFamily: 'Sora_400Regular', fontSize: 14, color: '#fff', lineHeight: 20 },

  aiOrb:    { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  aiOrbTxt: { fontSize: 16, color: '#fff' },
  aiBubble: { flex: 1, maxWidth: '80%', borderWidth: 1, borderRadius: 16, borderTopLeftRadius: 4, paddingHorizontal: 14, paddingVertical: 10 },
  aiLabel:  { fontFamily: 'Sora_600SemiBold', fontSize: 11, marginBottom: 4 },

  bubbleLeftTxt: { fontFamily: 'Sora_400Regular', fontSize: 14, lineHeight: 20 },
  time:          { fontFamily: 'Sora_300Light', fontSize: 11, marginTop: 3, marginHorizontal: 4 },

  dateSep:  { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 16 },
  dateLine: { flex: 1, height: 1 },
  dateText: { fontFamily: 'Sora_300Light', fontSize: 12, paddingHorizontal: 8 },

  typingDots: { flexDirection: 'row', gap: 4, marginTop: 4 },
  typingDot:  { width: 6, height: 6, borderRadius: 3, opacity: 0.5 },

  inputArea: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 12, paddingTop: 10, borderTopWidth: 1 },
  sideBtn:   { width: 42, height: 42, borderRadius: 13, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  inputBox:  { flex: 1, flexDirection: 'row', alignItems: 'flex-end', gap: 8, borderWidth: 1, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10, maxHeight: 120 },
  inputTxt:  { flex: 1, fontFamily: 'Sora_400Regular', fontSize: 14, maxHeight: 80 },
  sendBtn:   { width: 42, height: 42 },
  sendGrad:  { flex: 1, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});