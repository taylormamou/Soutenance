// app/(app)/chat/index.tsx
import { useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFonts, Sora_300Light, Sora_400Regular, Sora_600SemiBold } from '@expo-google-fonts/sora';
import { useTheme } from 'src/constants/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCommunity } from 'src/features/community/CommunityProvider';

export default function ChatListScreen() {
  const router = useRouter();
  const { theme, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const fade = useRef(new Animated.Value(0)).current;

  // ── Données réelles de la communauté ──────────────────────────────────────
  const { messages, onlineCount } = useCommunity();

  const messageCount = messages.length;
  const lastMessage = messages.length > 0 ? messages[messages.length - 1] : null;

  const lastMessagePreview = lastMessage
    ? lastMessage.content
    : 'Aucun message pour le moment';

  const lastMessageTime = lastMessage
    ? new Date(lastMessage.created_at).toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

  const [fontsLoaded] = useFonts({
    Sora_300Light, Sora_400Regular, Sora_600SemiBold,
  });

  useEffect(() => {
    Animated.timing(fade, { toValue: 1, duration: 500, useNativeDriver: true }).start();
  }, []);

  if (!fontsLoaded) return null;

  const headerBg   = isDark ? 'rgba(15,23,42,0.98)' : '#FFFFFF';
  const cardBorder = isDark ? 'rgba(255,255,255,0.08)' : theme.border;

  return (
    <View style={[s.root, { backgroundColor: theme.background }]}>

      {/* Header */}
      <View style={{ paddingTop: insets.top, backgroundColor: headerBg }}>
        <View style={[s.header, { backgroundColor: headerBg, borderBottomColor: cardBorder }]}>
          <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
            <Ionicons name="chevron-back" size={24} color={theme.textPrimary} />
          </TouchableOpacity>
          <Text style={[s.headerTitle, { color: theme.textPrimary }]}>Messages</Text>
          <View style={{ width: 32 }} />
        </View>
      </View>

      {/* Liste */}
      <Animated.View style={{ flex: 1, opacity: fade, padding: 20 }}>

        {/* Assistant IA */}
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={() => router.push('/(app)/chat/ai')}
          style={s.chatListItem}
        >
          <LinearGradient colors={[theme.primary, theme.accent]} style={s.chatListOrb}>
            <Text style={s.orbTxt}>✦</Text>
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

        {/* Communauté */}
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={() => router.push('/(app)/chat/community')}
          style={s.chatListItem}
        >
          <LinearGradient colors={['#EC4899', '#BE185D']} style={s.chatListOrb}>
            <Ionicons name="people" size={20} color="#fff" />
          </LinearGradient>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <View style={s.chatListRow}>
              <Text style={[s.chatListName, { color: theme.textPrimary }]}>Communauté Miroir IA</Text>
              <Text style={[s.chatListTime, { color: theme.textSecondary }]}>
                {lastMessageTime}
              </Text>
            </View>
            <Text style={[s.chatListPreview, { color: theme.textSecondary }]} numberOfLines={1}>
              {lastMessagePreview}
            </Text>
            <Text style={[s.onlineCount, { color: theme.success }]}>
              ● {onlineCount} en ligne
            </Text>
          </View>

          {/* Badge avec le nombre exact de messages */}
          {messageCount > 0 && (
            <View style={s.unreadBadge}>
              <Text style={s.unreadTxt}>{messageCount}</Text>
            </View>
          )}
        </TouchableOpacity>

      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  root:          { flex: 1 },
  header:        { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1 },
  backBtn:       { padding: 4, marginRight: 4 },
  headerTitle:   { flex: 1, fontFamily: 'Sora_600SemiBold', fontSize: 17, textAlign: 'center' },

  chatListItem:   { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 4 },
  chatListOrb:    { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  orbTxt:         { fontSize: 20, color: '#fff' },
  chatListRow:    { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3 },
  chatListName:   { fontFamily: 'Sora_600SemiBold', fontSize: 15 },
  chatListTime:   { fontFamily: 'Sora_300Light', fontSize: 12 },
  chatListPreview:{ fontFamily: 'Sora_300Light', fontSize: 13 },
  onlineCount:    { fontFamily: 'Sora_300Light', fontSize: 11, marginTop: 3 },

  listSep:     { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 16 },
  listSepLine: { flex: 1, height: 1 },
  listSepTxt:  { fontFamily: 'Sora_300Light', fontSize: 12 },

  aiBadge:    { borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, marginLeft: 8 },
  aiBadgeTxt: { fontFamily: 'Sora_600SemiBold', fontSize: 11 },

  unreadBadge: { backgroundColor: '#EC4899', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3, marginLeft: 8 },
  unreadTxt:   { fontFamily: 'Sora_600SemiBold', fontSize: 11, color: '#fff' },
});