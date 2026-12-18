import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import type { ShouldStartLoadRequest } from 'react-native-webview/lib/WebViewTypes';

import { prepareWeb } from './prepareWeb';

const BG = '#05070B';
const ACCENT = '#22D3EE';

// Android back button: close what is open in the app (a dialog, full screen, a session,
// a detail screen). If nothing is open, the page answers "unhandled" and the app exits.
const BACK_SCRIPT = `(function () {
  var handled = false;
  try {
    var onTop = function (el) {
      var r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return false;
      var x = r.left + r.width / 2, y = r.top + r.height / 2;
      if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false;
      var hit = document.elementFromPoint(x, y);
      return !!hit && (el === hit || el.contains(hit));
    };
    if (document.querySelector('.scrim')) {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      handled = true;
    } else {
      var labels = ['Close full screen', 'Close the session', 'Close the check', 'Close', 'Back to the previous question', 'Back'];
      for (var i = 0; i < labels.length && !handled; i++) {
        var els = document.querySelectorAll('[aria-label="' + labels[i] + '"]');
        for (var j = els.length - 1; j >= 0; j--) {
          if (onTop(els[j])) { els[j].click(); handled = true; break; }
        }
      }
    }
  } catch (e) {}
  window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'back', handled: handled }));
})(); true;`;

type Web = { indexUri: string; dirUri: string };

function Main() {
  const [web, setWeb] = useState<Web | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [webKey, setWebKey] = useState(0);
  const webRef = useRef<WebView<object>>(null);

  const load = useCallback(() => {
    setError(null);
    prepareWeb()
      .then(setWeb)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, []);

  useEffect(load, [load]);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!web || !webRef.current) return false;
      webRef.current.injectJavaScript(BACK_SCRIPT);
      return true;
    });
    return () => sub.remove();
  }, [web]);

  const onMessage = useCallback((e: WebViewMessageEvent) => {
    try {
      const msg = JSON.parse(e.nativeEvent.data);
      if (msg?.type === 'back' && msg.handled === false) BackHandler.exitApp();
    } catch {
      // Not a message for us.
    }
  }, []);

  const onShouldStart = useCallback(
    (req: ShouldStartLoadRequest) => {
      const url = req.url;
      if (url.startsWith('file://') || url.startsWith('about:') || url.startsWith('data:') || url.startsWith('blob:')) {
        return true;
      }
      // Web links (for example the Z-Anatomy credit) open in the phone's browser.
      if (/^(https?|mailto|tel):/i.test(url)) Linking.openURL(url).catch(() => {});
      return false;
    },
    [],
  );

  const reload = useCallback(() => setWebKey((k) => k + 1), []);

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>The app could not start</Text>
        <Text style={styles.body}>{error}</Text>
        <Pressable accessibilityRole="button" onPress={load} style={styles.button}>
          <Text style={styles.buttonText}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  if (!web) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={ACCENT} size="large" />
        <Text style={styles.body}>Loading the 3D body…</Text>
      </View>
    );
  }

  return (
    // WebView<object>: the library's default type argument (undefined) makes its props type never.
    <WebView<object>
      key={webKey}
      ref={webRef}
      style={styles.web}
      containerStyle={styles.web}
      source={{ uri: web.indexUri }}
      originWhitelist={['*']}
      onShouldStartLoadWithRequest={onShouldStart}
      onMessage={onMessage}
      javaScriptEnabled
      domStorageEnabled
      allowFileAccess
      allowingReadAccessToURL={web.dirUri}
      setSupportMultipleWindows={false}
      textZoom={100}
      overScrollMode="never"
      bounces={false}
      pullToRefreshEnabled={false}
      allowsBackForwardNavigationGestures={false}
      allowsInlineMediaPlayback
      mediaPlaybackRequiresUserAction={false}
      keyboardDisplayRequiresUserAction={false}
      onContentProcessDidTerminate={reload}
      onRenderProcessGone={reload}
      webviewDebuggingEnabled={__DEV__}
      renderLoading={() => (
        <View style={[StyleSheet.absoluteFill, styles.center]}>
          <ActivityIndicator color={ACCENT} size="large" />
        </View>
      )}
      startInLoadingState
    />
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.root} edges={['top', 'bottom', 'left', 'right']}>
        <StatusBar style="light" />
        <Main />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  web: { flex: 1, backgroundColor: BG },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24, backgroundColor: BG },
  title: { color: '#E9EEF5', fontSize: 17, fontWeight: '700' },
  body: { color: '#A3AFC0', fontSize: 14, textAlign: 'center' },
  button: {
    minHeight: 44,
    paddingHorizontal: 18,
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2A3444',
    backgroundColor: '#1A2230',
  },
  buttonText: { color: '#E9EEF5', fontSize: 15, fontWeight: '600' },
});
