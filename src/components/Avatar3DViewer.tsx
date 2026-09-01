// src/components/Avatar3DViewer.tsx
//
// Affiche un avatar 3D dans une WebView avec three.js, basé sur des exports
// Mixamo (FBX). Imports par URL complète (pas d'import map — plus compatible
// avec les vieilles versions de WebView Android).

import React, { forwardRef, useImperativeHandle, useRef } from 'react';
import { StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

export type Avatar3DViewerHandle = {
  playGesture: () => void;
};

type Props = {
  modelUrl: string;
  gestureUrl?: string;
  onReady?: () => void;
  onError?: (message: string) => void;
};

const buildHtml = (modelUrl: string, gestureUrl: string) => `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
  <style>
    html, body { margin:0; padding:0; background:transparent; width:100%; height:100%; overflow:hidden; }
    canvas { display:block; }
  </style>
</head>
<body>
  <script>
    // Filet de sécurité : capture TOUTE erreur (parse, import, runtime)
    // et la renvoie à React Native au lieu d'un échec silencieux.
    window.onerror = function (message, source, lineno, colno, error) {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'error',
          message: 'onerror: ' + message + ' (' + source + ':' + lineno + ')',
        }));
      }
    };
    window.addEventListener('unhandledrejection', function (event) {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'error',
          message: 'unhandledrejection: ' + String(event.reason),
        }));
      }
    });
  </script>
  <script type="module">
    try {
      const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js');
      const { FBXLoader } = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/FBXLoader.js');

      const post = (msg) => {
        if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(msg));
      };

      const MODEL_URL = ${JSON.stringify(modelUrl)};
      const GESTURE_URL = ${JSON.stringify(gestureUrl)};

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(30, window.innerWidth / window.innerHeight, 0.1, 200);
      camera.position.set(0, 140, 260);
      camera.lookAt(0, 120, 0);

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      document.body.appendChild(renderer.domElement);

      scene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 1.6));
      const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
      dirLight.position.set(100, 200, 200);
      scene.add(dirLight);

      let mixer, idleAction, gestureAction;
      const fbxLoader = new FBXLoader();

      fbxLoader.load(
        MODEL_URL,
        (fbx) => {
          fbx.scale.setScalar(1);
          scene.add(fbx);

          mixer = new THREE.AnimationMixer(fbx);
          const idleClip = fbx.animations[0];
          if (!idleClip) {
            post({ type: 'error', message: "Le FBX modèle n'a pas d'animation idle intégrée (animations[] vide)" });
            return;
          }
          idleAction = mixer.clipAction(idleClip);
          idleAction.play();
          post({ type: 'ready' });

          if (GESTURE_URL) {
            fbxLoader.load(
              GESTURE_URL,
              (gestureFbx) => {
                const clip = gestureFbx.animations[0];
                if (!clip) return;
                gestureAction = mixer.clipAction(clip);
                gestureAction.setLoop(THREE.LoopOnce);
                gestureAction.clampWhenFinished = true;
              },
              undefined,
              (err) => post({ type: 'error', message: 'geste: ' + String(err) })
            );
          }
        },
        undefined,
        (err) => post({ type: 'error', message: 'modèle: ' + String(err) })
      );

      window.playGesture = function () {
        if (!gestureAction || !idleAction || !mixer) return;
        gestureAction.reset().play();
        idleAction.crossFadeTo(gestureAction, 0.3, false);

        const onFinished = (e) => {
          if (e.action === gestureAction) {
            gestureAction.crossFadeTo(idleAction, 0.3, false);
            idleAction.reset().play();
            mixer.removeEventListener('finished', onFinished);
          }
        };
        mixer.addEventListener('finished', onFinished);
      };

      const clock = new THREE.Clock();
      function animate() {
        requestAnimationFrame(animate);
        const delta = clock.getDelta();
        if (mixer) mixer.update(delta);
        renderer.render(scene, camera);
      }
      animate();

      window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
      });
    } catch (err) {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'error',
          message: 'catch module: ' + String(err && err.message ? err.message : err),
        }));
      }
    }
  </script>
</body>
</html>
`;

export const Avatar3DViewer = forwardRef<Avatar3DViewerHandle, Props>(
  ({ modelUrl, gestureUrl = '', onReady, onError }, ref) => {
    const webviewRef = useRef<WebView>(null);

    useImperativeHandle(ref, () => ({
      playGesture: () => {
        webviewRef.current?.injectJavaScript('window.playGesture && window.playGesture(); true;');
      },
    }));

    const html = buildHtml(modelUrl, gestureUrl);

    return (
      <WebView
        ref={webviewRef}
        originWhitelist={['*']}
        source={{ html }}
        style={styles.webview}
        javaScriptEnabled
        domStorageEnabled
        onMessage={(e) => {
          try {
            const msg = JSON.parse(e.nativeEvent.data);
            if (msg.type === 'ready') onReady?.();
            else if (msg.type === 'error') onError?.(msg.message);
          } catch {
            // message non-JSON, ignoré
          }
        }}
      />
    );
  }
);

const styles = StyleSheet.create({
  webview: { flex: 1, backgroundColor: 'transparent' },
});