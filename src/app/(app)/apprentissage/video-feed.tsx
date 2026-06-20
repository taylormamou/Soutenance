import { View, Text, Dimensions, FlatList, TouchableOpacity, StatusBar } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFonts, Sora_300Light, Sora_600SemiBold, Sora_800ExtraBold } from '@expo-google-fonts/sora';

const { height, width } = Dimensions.get('window');

const videos = [
  { id: '1', signe: '👋 Bonjour', traduction: 'Hello', xp: 15, niveau: 'Débutant' },
  { id: '2', signe: '🙏 Merci', traduction: 'Thank you', xp: 15, niveau: 'Débutant' },
  { id: '3', signe: '✅ Oui', traduction: 'Yes', xp: 10, niveau: 'Débutant' },
  { id: '4', signe: '❌ Non', traduction: 'No', xp: 10, niveau: 'Débutant' },
];

export default function VideoFeedScreen() {
  const router = useRouter();
  const [fontsLoaded] = useFonts({ Sora_300Light, Sora_600SemiBold, Sora_800ExtraBold });

  if (!fontsLoaded) return null;

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <StatusBar barStyle="light-content" />

      <TouchableOpacity
        onPress={() => router.back()}
        style={{
          position: 'absolute', top: 56, left: 20, zIndex: 100,
          width: 40, height: 40, borderRadius: 12,
          backgroundColor: 'rgba(0,0,0,0.5)',
          borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)',
          alignItems: 'center', justifyContent: 'center',
        }}
      >
        <Ionicons name="arrow-back" size={20} color="#fff" />
      </TouchableOpacity>

      <FlatList
        data={videos}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        snapToInterval={height}
        decelerationRate="fast"
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={{ width, height, position: 'relative', backgroundColor: '#0a0a1a' }}>

            {/* Placeholder vidéo */}
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <LinearGradient
                colors={['#1a1a3e', '#0a0a1a']}
                style={{ position: 'absolute', inset: 0 } as any}
              />
              {/* Orbe animé */}
              <View style={{
                width: 120, height: 120, borderRadius: 60,
                backgroundColor: 'rgba(167,139,250,0.15)',
                alignItems: 'center', justifyContent: 'center',
                borderWidth: 1, borderColor: 'rgba(167,139,250,0.3)',
              }}>
                <Text style={{ fontSize: 56 }}>{item.signe.split(' ')[0]}</Text>
              </View>
              <Text style={{
                fontFamily: 'Sora_300Light', fontSize: 13,
                color: 'rgba(255,255,255,0.35)', marginTop: 20,
                letterSpacing: 1,
              }}>
                VIDÉO LSF
              </Text>
            </View>

            {/* Dégradé bas */}
            <LinearGradient
              colors={['transparent', 'rgba(0,0,0,0.92)']}
              style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 320 }}
            />

            {/* Coins HUD */}
            {[
              { top: 100, left: 16, borderTopWidth: 1.5, borderLeftWidth: 1.5 },
              { top: 100, right: 16, borderTopWidth: 1.5, borderRightWidth: 1.5 },
            ].map((s, i) => (
              <View key={i} style={[{ position: 'absolute', width: 18, height: 18, borderColor: 'rgba(167,139,250,0.5)' }, s]} />
            ))}

            {/* Infos signe */}
            <View style={{ position: 'absolute', bottom: 110, left: 20, right: 80 }}>
              <View style={{
                alignSelf: 'flex-start', backgroundColor: 'rgba(167,139,250,0.2)',
                borderWidth: 1, borderColor: 'rgba(167,139,250,0.4)',
                borderRadius: 20, paddingHorizontal: 12, paddingVertical: 4, marginBottom: 10,
              }}>
                <Text style={{ fontFamily: 'Sora_300Light', fontSize: 11, color: '#a78bfa', letterSpacing: 1 }}>
                  {item.niveau.toUpperCase()}
                </Text>
              </View>
              <Text style={{ fontFamily: 'Sora_800ExtraBold', fontSize: 32, color: '#fff', letterSpacing: -0.5 }}>
                {item.signe}
              </Text>
              <Text style={{ fontFamily: 'Sora_300Light', fontSize: 18, color: 'rgba(255,255,255,0.75)', marginTop: 4 }}>
                {item.traduction}
              </Text>
            </View>

            {/* Bouton XP */}
            <TouchableOpacity style={{ position: 'absolute', bottom: 110, right: 20 }} activeOpacity={0.85}>
              <LinearGradient
                colors={['#a78bfa', '#7C3AED']}
                style={{ borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10, alignItems: 'center' }}
              >
                <Ionicons name="star" size={16} color="#fff" />
                <Text style={{ fontFamily: 'Sora_600SemiBold', fontSize: 12, color: '#fff', marginTop: 2 }}>
                  +{item.xp} XP
                </Text>
              </LinearGradient>
            </TouchableOpacity>

            {/* Scroll indicator */}
            <View style={{ position: 'absolute', bottom: 50, alignSelf: 'center', alignItems: 'center', gap: 4 }}>
              <Ionicons name="chevron-up" size={16} color="rgba(255,255,255,0.4)" />
              <Text style={{ fontFamily: 'Sora_300Light', fontSize: 11, color: 'rgba(255,255,255,0.4)' }}>
                Suivant
              </Text>
            </View>

          </View>
        )}
      />
    </View>
  );
}