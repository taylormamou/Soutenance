// src/features/sign-recognition/SignCaptureWebView.tsx
//
// Fait tourner MediaPipe Hand Landmarker (WASM, via CDN) dans une WebView.
// La WebView accède à la caméra en JS pur (getUserMedia) et poste les
// landmarks normalisés vers React Native via postMessage.
// Contrôles overlay : bascule caméra avant/arrière, flash (torche, arrière
// uniquement — la plupart des appareils n'exposent pas de vraie torche sur
// la caméra frontale).
//
// ⚠️ Dépendance à installer : npx expo install react-native-webview expo-file-system
// ⚠️ Nécessite une connexion internet au premier chargement (le modèle
//    et le WASM sont chargés depuis un CDN — pas d'accès local).
//    Pour la soutenance : teste bien en avance avec le wifi de la salle,
//    ou pré-charge la page une fois avant de couper le réseau.
//
// ⚠️ IMPORTANT (iOS) : navigator.mediaDevices.getUserMedia n'existe QUE dans
// un contexte sécurisé (https:// ou file://). Charger le HTML directement
// via source={{ html }} (une string injectée, sans origine réelle) fait que
// WKWebView considère le contexte comme non sécurisé et ne définit même pas
// navigator.mediaDevices (undefined, pas juste "permission refusée").
// Solution : écrire le HTML dans un vrai fichier local puis charger la
// WebView via source={{ uri: 'file://...' }} — c'est ce que fait ce fichier.
//
// ⚠️ Vérifie aussi que NSCameraUsageDescription est présent dans ton
// Info.plist (ou app.json -> ios.infoPlist si tu es en Expo managed) :
//   "ios": { "infoPlist": { "NSCameraUsageDescription": "L'appli utilise la caméra pour reconnaître les signes LSF." } }
// Sans cette clé, iOS bloque l'accès caméra avant même que le JS ne s'exécute.
//
// ⚠️ Le flash/torche via MediaStreamTrack.applyConstraints({advanced:[{torch}]})
// n'est PAS supporté par tous les navigateurs/WebViews iOS selon la version —
// c'est pour ça que le bouton se désactive tout seul avec un message clair si
// l'appareil renvoie "torch_unsupported", plutôt que de rester actif sans effet.

import React, { useRef, useCallback, useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
// Nouvelle API expo-file-system (stable depuis SDK 54) : classes File/Directory,
// écriture synchrone. L'ancienne API fonctionnelle (writeAsStringAsync, etc.)
// est dépréciée et lève une erreur runtime si importée depuis 'expo-file-system'
// directement. Si ton projet est encore sur SDK < 54, remplace cet import par :
//   import * as FileSystem from 'expo-file-system/legacy';
// et restaure l'ancien appel FileSystem.writeAsStringAsync(path, html).
import { File, Paths } from 'expo-file-system';

type Facing = 'user' | 'environment';

type Props = {
  onLandmarks: (vector: number[] | null) => void;
  onReady?: () => void;
  onError?: (message: string) => void;
  mirrored?: boolean;
  /** Affiche les boutons retourner-caméra / flash en overlay (défaut: true). */
  showControls?: boolean;
};

// Le HTML est statique (généré une seule fois) — la bascule caméra/flash se
// fait ensuite par injectJavaScript vers des fonctions globales exposées
// ci-dessous, PAS en régénérant/rechargeant toute la page (ce qui relancerait
// le chargement du modèle MediaPipe et couperait le flux à chaque tap).
const HTML = `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
  <style>
    html, body { margin:0; padding:0; background:#000; width:100%; height:100%; overflow:hidden; }
    video { width:100%; height:100%; object-fit:cover; transform: scaleX(-1); transition: transform 0.15s; }
    #status { position:absolute; top:8px; left:8px; color:#fff; font-family:sans-serif; font-size:11px; opacity:0.6; }
  </style>
</head>
<body>
  <video id="video" autoplay playsinline muted></video>
  <div id="status">Chargement du modèle…</div>
  <script type="module">
    import { HandLandmarker, FilesetResolver } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";

    const post = (msg) => {
      if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(msg));
    };

    const statusEl = document.getElementById('status');
    const video = document.getElementById('video');
    let handLandmarker;
    let lastSent = 0;
    let currentStream = null;
    let currentFacing = 'user';
    const SEND_INTERVAL_MS = 120; // ~8 fps vers le pont RN, suffisant pour une pose statique

    async function startStream(facingMode) {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode, width: 480, height: 640 },
        audio: false,
      });
      if (currentStream) {
        currentStream.getTracks().forEach(t => t.stop());
      }
      currentStream = stream;
      currentFacing = facingMode;
      video.srcObject = stream;
      await video.play();
    }

    async function init() {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error('navigator.mediaDevices indisponible (contexte non sécurisé)');
        }

        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
        );
        handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
            delegate: "GPU",
          },
          runningMode: "VIDEO",
          numHands: 1,
        });

        await startStream('user');

        statusEl.style.display = 'none';
        post({ type: 'ready' });
        loop();
      } catch (e) {
        post({ type: 'error', message: String(e && e.message ? e.message : e) });
      }
    }

    function loop() {
      const now = performance.now();
      if (video.readyState >= 2) {
        const result = handLandmarker.detectForVideo(video, now);
        if (now - lastSent > SEND_INTERVAL_MS) {
          lastSent = now;
          if (result.landmarks && result.landmarks.length > 0) {
            post({ type: 'landmarks', points: result.landmarks[0] });
          } else {
            post({ type: 'landmarks', points: null });
          }
        }
      }
      requestAnimationFrame(loop);
    }

    // ── Fonctions appelées depuis React Native via injectJavaScript ──────
    window.__switchCamera = async function (facingMode) {
      try {
        await startStream(facingMode);
        video.style.transform = facingMode === 'user' ? 'scaleX(-1)' : 'none';
        post({ type: 'camera_switched', facingMode });
      } catch (e) {
        post({ type: 'error', message: "Impossible de changer de caméra : " + (e && e.message ? e.message : e) });
      }
    };

    window.__toggleTorch = async function (on) {
      try {
        if (!currentStream) return;
        const track = currentStream.getVideoTracks()[0];
        const caps = track.getCapabilities ? track.getCapabilities() : {};
        if (!caps.torch) {
          post({ type: 'torch_unsupported' });
          return;
        }
        await track.applyConstraints({ advanced: [{ torch: on }] });
        post({ type: 'torch_toggled', on });
      } catch (e) {
        post({ type: 'torch_unsupported' });
      }
    };

    init();
  </script>
</body>
</html>
`;

export function SignCaptureWebView({
  onLandmarks,
  onReady,
  onError,
  mirrored = true,
  showControls = true,
}: Props) {
  const [fileUri, setFileUri] = useState<string | null>(null);
  const [facing, setFacing] = useState<Facing>('user');
  const [torchOn, setTorchOn] = useState(false);
  const [torchSupported, setTorchSupported] = useState(true);
  const webviewRef = useRef<WebView>(null);

  // Écrit le HTML dans un vrai fichier local (file://) au montage — une seule
  // fois, le HTML ne change plus ensuite (voir commentaire au-dessus de HTML).
  useEffect(() => {
    try {
      const file = new File(Paths.cache, 'sign-capture.html');
      file.write(HTML);
      setFileUri(file.uri);
    } catch (e: any) {
      onError?.(`Impossible d'écrire le fichier HTML local: ${e.message}`);
    }
  }, []);

  const handleMessage = useCallback(
    (event: WebViewMessageEvent) => {
      try {
        const msg = JSON.parse(event.nativeEvent.data);
        if (msg.type === 'landmarks') {
          onLandmarks(msg.points ?? null);
        } else if (msg.type === 'ready') {
          onReady?.();
        } else if (msg.type === 'error') {
          onError?.(msg.message);
        } else if (msg.type === 'torch_unsupported') {
          setTorchSupported(false);
          setTorchOn(false);
        } else if (msg.type === 'torch_toggled') {
          setTorchSupported(true);
        }
        // 'camera_switched' n'a pas besoin de traitement particulier ici,
        // l'état `facing` côté RN est déjà mis à jour de manière optimiste.
      } catch {
        // message non-JSON, on ignore
      }
    },
    [onLandmarks, onReady, onError]
  );

  const flipCamera = () => {
    const next: Facing = facing === 'user' ? 'environment' : 'user';
    setFacing(next);
    setTorchOn(false);
    setTorchSupported(true); // on ne le saura vraiment qu'après un essai sur cette caméra
    webviewRef.current?.injectJavaScript(`window.__switchCamera(${JSON.stringify(next)}); true;`);
  };

  const toggleTorch = () => {
    const next = !torchOn;
    setTorchOn(next);
    webviewRef.current?.injectJavaScript(`window.__toggleTorch(${next}); true;`);
  };

  // Tant que le fichier local n'est pas prêt, on ne monte pas encore la WebView.
  if (!fileUri) return null;

  return (
    <View style={styles.wrap}>
      <WebView
        ref={webviewRef}
        originWhitelist={['*']}
        source={{ uri: fileUri }}
        style={styles.webview}
        javaScriptEnabled
        domStorageEnabled
        allowFileAccess
        allowFileAccessFromFileURLs
        allowUniversalAccessFromFileURLs
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction={false}
        mediaCapturePermissionGrantType="grant"
        onPermissionRequest={(event: any) => event.grant?.(event.resources)}
        onMessage={handleMessage}
      />

      {showControls && (
        <View style={styles.controls}>
          <TouchableOpacity onPress={flipCamera} style={styles.controlBtn}>
            <Ionicons name="camera-reverse-outline" size={18} color="#fff" />
          </TouchableOpacity>

          {/* Le flash n'est proposé que sur la caméra arrière — la torche
              n'existe pas physiquement à côté d'une caméra frontale. */}
          {facing === 'environment' && (
            <TouchableOpacity
              onPress={toggleTorch}
              disabled={!torchSupported}
              style={[styles.controlBtn, !torchSupported && styles.controlBtnDisabled]}
            >
              <Ionicons
                name={torchOn ? 'flash' : 'flash-outline'}
                size={18}
                color={torchSupported ? '#fff' : 'rgba(255,255,255,0.3)'}
              />
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  webview: { flex: 1, backgroundColor: '#000' },
  controls: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    gap: 8,
  },
  controlBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  controlBtnDisabled: {
    opacity: 0.5,
  },
});