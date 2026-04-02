import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Dimensions,
  Platform,
  ScrollView,
} from 'react-native';
import { X, Mic, MicOff, Play, Square, Minus, Plus } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { Audio } from 'expo-av';
import Colors from '@/constants/colors';
import { INSTRUMENTS } from '@/constants/instruments';
import { useLanguage } from '@/hooks/useLanguageContext';
import { Instrument } from '@/types/music';

let WebView: any = null;
try {
  if (Platform.OS !== 'web') {
    WebView = require('react-native-webview').default;
  }
} catch (e) {
  console.log('[Tuner] WebView not available:', e);
}

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const PANEL_HEIGHT = SCREEN_HEIGHT * 0.56;

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

const WIND_INSTRUMENTS = INSTRUMENTS.filter(
  (i) => i.category === 'Woodwind' || i.category === 'Brass'
);

type PanelTab = 'tuner' | 'metronome';

interface Props {
  visible: boolean;
  onClose: () => void;
}

function autoCorrelate(buffer: Float32Array, sampleRate: number): number {
  const size = buffer.length;
  let rms = 0;
  for (let i = 0; i < size; i++) {
    rms += buffer[i] * buffer[i];
  }
  rms = Math.sqrt(rms / size);
  if (rms < 0.01) return -1;

  let r1 = 0;
  let r2 = size - 1;
  const thresh = 0.2;
  for (let i = 0; i < size / 2; i++) {
    if (Math.abs(buffer[i]) < thresh) {
      r1 = i;
      break;
    }
  }
  for (let i = 1; i < size / 2; i++) {
    if (Math.abs(buffer[size - i]) < thresh) {
      r2 = size - i;
      break;
    }
  }

  const buf = buffer.slice(r1, r2);
  const len = buf.length;
  if (len < 2) return -1;

  const c = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    for (let j = 0; j < len - i; j++) {
      c[i] += buf[j] * buf[j + i];
    }
  }

  let d = 0;
  while (d < len - 1 && c[d] > c[d + 1]) d++;

  let maxVal = -1;
  let maxPos = -1;
  for (let i = d; i < len; i++) {
    if (c[i] > maxVal) {
      maxVal = c[i];
      maxPos = i;
    }
  }

  if (maxPos <= 0 || maxPos >= len - 1) return -1;

  const x1 = c[maxPos - 1];
  const x2 = c[maxPos];
  const x3 = c[maxPos + 1];
  const a = (x1 + x3 - 2 * x2) / 2;
  const b = (x3 - x1) / 2;
  const T0 = a !== 0 ? maxPos - b / (2 * a) : maxPos;

  return sampleRate / T0;
}

function noteFromFrequency(
  frequency: number,
  concertOffset: number
): { note: string; octave: number; cents: number } {
  const noteNum = 12 * Math.log2(frequency / 440) + 69;
  const roundedNote = Math.round(noteNum);
  const cents = Math.round((noteNum - roundedNote) * 100);
  const writtenNoteNum = roundedNote - concertOffset;
  const noteName = NOTE_NAMES[((writtenNoteNum % 12) + 12) % 12];
  const octave = Math.floor(writtenNoteNum / 12) - 1;
  return { note: noteName, octave, cents };
}

const TUNER_HTML = `
<!DOCTYPE html>
<html><head>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Permissions-Policy" content="microphone=*">
</head>
<body>
<script>
var audioCtx = null;
var analyser = null;
var mediaStream = null;
var rafId = 0;
var running = false;
var concertOffset = 0;
var ready = false;

var NOTE_NAMES = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];

function post(data) {
  try {
    if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
      window.ReactNativeWebView.postMessage(JSON.stringify(data));
    }
  } catch(ex) {
    console.log('Post error:', ex);
  }
}

function autoCorrelate(buf, sr) {
  var size = buf.length;
  var rms = 0;
  for (var i = 0; i < size; i++) rms += buf[i] * buf[i];
  rms = Math.sqrt(rms / size);
  if (rms < 0.01) return -1;
  var r1 = 0, r2 = size - 1, thresh = 0.2;
  for (var i = 0; i < size / 2; i++) { if (Math.abs(buf[i]) < thresh) { r1 = i; break; } }
  for (var i = 1; i < size / 2; i++) { if (Math.abs(buf[size - i]) < thresh) { r2 = size - i; break; } }
  var b = buf.slice(r1, r2);
  var len = b.length;
  if (len < 2) return -1;
  var c = new Float32Array(len);
  for (var i = 0; i < len; i++) for (var j = 0; j < len - i; j++) c[i] += b[j] * b[j + i];
  var d = 0;
  while (d < len - 1 && c[d] > c[d + 1]) d++;
  var maxVal = -1, maxPos = -1;
  for (var i = d; i < len; i++) { if (c[i] > maxVal) { maxVal = c[i]; maxPos = i; } }
  if (maxPos <= 0 || maxPos >= len - 1) return -1;
  var x1 = c[maxPos - 1], x2 = c[maxPos], x3 = c[maxPos + 1];
  var a2 = (x1 + x3 - 2 * x2) / 2, b2 = (x3 - x1) / 2;
  var T0 = a2 !== 0 ? maxPos - b2 / (2 * a2) : maxPos;
  return sr / T0;
}

function noteFromFreq(freq) {
  var nn = 12 * Math.log2(freq / 440) + 69;
  var rn = Math.round(nn);
  var cents = Math.round((nn - rn) * 100);
  var wn = rn - concertOffset;
  var name = NOTE_NAMES[((wn % 12) + 12) % 12];
  var oct = Math.floor(wn / 12) - 1;
  return { note: name, octave: oct, cents: cents, frequency: Math.round(freq) };
}

function startListening() {
  if (running) return;
  post({type:'log', msg:'startListening called'});
  
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    post({type:'error', msg:'getUserMedia not supported in this WebView'});
    return;
  }
  
  var AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) { post({type:'error',msg:'No AudioContext available'}); return; }
  
  navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }).then(function(stream) {
    post({type:'log', msg:'Got microphone stream'});
    audioCtx = new AC();
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 4096;
    analyser.smoothingTimeConstant = 0.8;
    mediaStream = stream;
    var source = audioCtx.createMediaStreamSource(stream);
    source.connect(analyser);
    running = true;
    post({type:'started'});
    var buffer = new Float32Array(analyser.fftSize);
    function detect() {
      if (!running || !analyser) return;
      analyser.getFloatTimeDomainData(buffer);
      var freq = autoCorrelate(buffer, audioCtx.sampleRate);
      if (freq > 50 && freq < 2000) {
        var r = noteFromFreq(freq);
        post({type:'pitch', note:r.note, octave:r.octave, cents:r.cents, frequency:r.frequency});
      }
      rafId = requestAnimationFrame(detect);
    }
    detect();
  }).catch(function(err) {
    post({type:'error', msg:'Mic error: ' + (err.message || err.name || 'denied')});
  });
}

function stopListening() {
  running = false;
  if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
  if (mediaStream) { mediaStream.getTracks().forEach(function(t){t.stop();}); mediaStream = null; }
  if (audioCtx) { try { audioCtx.close(); } catch(e){} audioCtx = null; }
  analyser = null;
  post({type:'stopped'});
}

function handleMsg(data) {
  try {
    var msg = typeof data === 'string' ? JSON.parse(data) : data;
    post({type:'log', msg:'Received action: ' + msg.action});
    if (msg.action === 'start') { concertOffset = msg.concertOffset || 0; startListening(); }
    else if (msg.action === 'stop') { stopListening(); }
    else if (msg.action === 'setOffset') { concertOffset = msg.concertOffset || 0; }
  } catch(ex){
    post({type:'log', msg:'Parse error: ' + ex.message});
  }
}

document.addEventListener('message', function(e) { handleMsg(e.data); });
window.addEventListener('message', function(e) { handleMsg(e.data); });

ready = true;
post({type:'ready'});
</script>
</body></html>
`;

export default function TunerMetronome({ visible, onClose }: Props) {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<PanelTab>('tuner');
  const slideAnim = useRef(new Animated.Value(0)).current;

  const [selectedInstrument, setSelectedInstrument] = useState<Instrument>(WIND_INSTRUMENTS[0]);
  const [detectedNote, setDetectedNote] = useState<string>('--');
  const [detectedOctave, setDetectedOctave] = useState<number>(4);
  const [cents, setCents] = useState<number>(0);
  const [frequency, setFrequency] = useState<number>(0);
  const [isListening, setIsListening] = useState(false);

  const [bpm, setBpm] = useState<number>(120);
  const [isMetronomePlaying, setIsMetronomePlaying] = useState(false);
  const [currentBeat, setCurrentBeat] = useState<number>(0);
  const beatAnim = useRef(new Animated.Value(1)).current;

  const audioContextRef = useRef<any>(null);
  const analyserRef = useRef<any>(null);
  const mediaStreamRef = useRef<any>(null);
  const rafIdRef = useRef<number>(0);
  const selectedInstrumentRef = useRef(selectedInstrument);
  const metronomeCtxRef = useRef<any>(null);
  const clickSoundRef = useRef<Audio.Sound | null>(null);
  const accentSoundRef = useRef<Audio.Sound | null>(null);
  const webViewRef = useRef<any>(null);
  const webViewReadyRef = useRef(false);
  const pendingStartRef = useRef(false);
  const [micError, setMicError] = useState<string | null>(null);

  const cleanupTuner = useCallback(() => {
    if (Platform.OS === 'web') {
      if (rafIdRef.current) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = 0;
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track: any) => track.stop());
        mediaStreamRef.current = null;
      }
      if (audioContextRef.current) {
        try {
          audioContextRef.current.close();
        } catch (e) {
          console.log('[Tuner] Close error:', e);
        }
        audioContextRef.current = null;
      }
      analyserRef.current = null;
    }
  }, []);

  const cleanupMetronomeCtx = useCallback(() => {
    if (metronomeCtxRef.current) {
      try {
        metronomeCtxRef.current.close();
      } catch (e) {
        console.log('[Metronome] Close error:', e);
      }
      metronomeCtxRef.current = null;
    }
    if (clickSoundRef.current) {
      void clickSoundRef.current.unloadAsync().catch(() => {});
      clickSoundRef.current = null;
    }
    if (accentSoundRef.current) {
      void accentSoundRef.current.unloadAsync().catch(() => {});
      accentSoundRef.current = null;
    }
  }, []);

  useEffect(() => {
    selectedInstrumentRef.current = selectedInstrument;
    if (Platform.OS !== 'web' && webViewRef.current && isListening) {
      webViewRef.current.postMessage(
        JSON.stringify({ action: 'setOffset', concertOffset: selectedInstrument.concertOffset })
      );
    }
  }, [selectedInstrument, isListening]);

  useEffect(() => {
    if (visible) {
      Animated.spring(slideAnim, {
        toValue: 1,
        friction: 9,
        tension: 65,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, slideAnim]);

  useEffect(() => {
    return () => {
      cleanupTuner();
      cleanupMetronomeCtx();
    };
  }, [cleanupTuner, cleanupMetronomeCtx]);

  const sendToWebView = useCallback((msg: object) => {
    if (webViewRef.current) {
      const json = JSON.stringify(msg);
      console.log('[Tuner] Sending to WebView:', json);
      webViewRef.current.postMessage(json);
    } else {
      console.log('[Tuner] WebView ref not available');
    }
  }, []);

  const stopTunerNative = useCallback(() => {
    sendToWebView({ action: 'stop' });
    pendingStartRef.current = false;
    setIsListening(false);
    setDetectedNote('--');
    setCents(0);
    setFrequency(0);
    setMicError(null);
  }, [sendToWebView]);

  const startTunerNative = useCallback(async () => {
    console.log('[Tuner] startTunerNative called, webViewReady:', webViewReadyRef.current);
    setMicError(null);

    try {
      const { status } = await Audio.requestPermissionsAsync();
      console.log('[Tuner] Audio permission status:', status);
      if (status !== 'granted') {
        setMicError('Microfoon toegang geweigerd. Geef toestemming in je instellingen.');
        return;
      }
    } catch (e) {
      console.log('[Tuner] Permission request error:', e);
    }

    if (webViewReadyRef.current) {
      sendToWebView({ action: 'start', concertOffset: selectedInstrumentRef.current.concertOffset });
    } else {
      console.log('[Tuner] WebView not ready, queuing start');
      pendingStartRef.current = true;
    }
  }, [sendToWebView]);

  const handleWebViewMessage = useCallback((event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'log') {
        console.log('[Tuner WebView Log]', data.msg);
        return;
      }
      console.log('[Tuner Native] Message:', data.type, data.msg || '');
      if (data.type === 'ready') {
        console.log('[Tuner] WebView is ready');
        webViewReadyRef.current = true;
        if (pendingStartRef.current) {
          pendingStartRef.current = false;
          sendToWebView({ action: 'start', concertOffset: selectedInstrumentRef.current.concertOffset });
        }
      } else if (data.type === 'started') {
        setIsListening(true);
        setMicError(null);
      } else if (data.type === 'stopped') {
        setIsListening(false);
        setDetectedNote('--');
        setCents(0);
        setFrequency(0);
      } else if (data.type === 'pitch') {
        setDetectedNote(data.note);
        setDetectedOctave(data.octave);
        setCents(data.cents);
        setFrequency(data.frequency);
      } else if (data.type === 'error') {
        console.log('[Tuner Native] Error:', data.msg);
        setMicError(data.msg);
        setIsListening(false);
      }
    } catch (e) {
      console.log('[Tuner Native] Parse error:', e);
    }
  }, [sendToWebView]);

  const stopTunerWeb = useCallback(() => {
    cleanupTuner();
    setIsListening(false);
    setDetectedNote('--');
    setCents(0);
    setFrequency(0);
  }, [cleanupTuner]);

  const startTunerWeb = useCallback(async () => {
    try {
      const AC = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!AC) {
        console.log('[Tuner] AudioContext not available');
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new AC();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 4096;

      const source = ctx.createMediaStreamSource(stream);
      source.connect(analyser);

      audioContextRef.current = ctx;
      analyserRef.current = analyser;
      mediaStreamRef.current = stream;
      setIsListening(true);

      console.log('[Tuner] Started listening, sampleRate:', ctx.sampleRate);

      const buffer = new Float32Array(analyser.fftSize);

      const detect = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getFloatTimeDomainData(buffer);

        const freq = autoCorrelate(buffer, ctx.sampleRate);

        if (freq > 50 && freq < 2000) {
          const inst = selectedInstrumentRef.current;
          const result = noteFromFrequency(freq, inst.concertOffset);
          setDetectedNote(result.note);
          setDetectedOctave(result.octave);
          setCents(result.cents);
          setFrequency(Math.round(freq));
        }

        rafIdRef.current = requestAnimationFrame(detect);
      };

      detect();
    } catch (err) {
      console.log('[Tuner] Error starting:', err);
    }
  }, []);

  const toggleTuner = useCallback(() => {
    if (Platform.OS === 'web') {
      if (isListening) {
        stopTunerWeb();
      } else {
        void startTunerWeb();
      }
    } else {
      if (isListening) {
        stopTunerNative();
      } else {
        void startTunerNative();
      }
    }
  }, [isListening, startTunerWeb, stopTunerWeb, startTunerNative, stopTunerNative]);

  const generateClickWav = useCallback((freq: number): string => {
    const sampleRate = 44100;
    const duration = 0.08;
    const numSamples = Math.floor(sampleRate * duration);
    const dataSize = numSamples * 2;
    const headerSize = 44;
    const buffer = new ArrayBuffer(headerSize + dataSize);
    const view = new DataView(buffer);
    const writeStr = (o: number, s: string) => { for (let i = 0; i < s.length; i++) view.setUint8(o + i, s.charCodeAt(i)); };
    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, dataSize, true);
    for (let i = 0; i < numSamples; i++) {
      const t = i / sampleRate;
      const envelope = Math.max(0, 1 - t / duration);
      const sample = Math.sin(2 * Math.PI * freq * t) * envelope * 0.9;
      view.setInt16(headerSize + i * 2, Math.max(-32768, Math.min(32767, Math.floor(sample * 32767))), true);
    }
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    return 'data:audio/wav;base64,' + btoa(binary);
  }, []);

  const playClickNative = useCallback(async (accent: boolean) => {
    try {
      void Haptics.impactAsync(
        accent ? Haptics.ImpactFeedbackStyle.Heavy : Haptics.ImpactFeedbackStyle.Medium
      );
      const ref = accent ? accentSoundRef : clickSoundRef;
      if (ref.current) {
        try {
          await ref.current.setPositionAsync(0);
          await ref.current.playAsync();
          return;
        } catch {
          try { await ref.current.unloadAsync(); } catch {}
          ref.current = null;
        }
      }
      await Audio.setAudioModeAsync({ playsInSilentModeIOS: true });
      const uri = generateClickWav(accent ? 1000 : 800);
      const { sound } = await Audio.Sound.createAsync(
        { uri },
        { shouldPlay: true, volume: 1.0 }
      );
      ref.current = sound;
      console.log('[Metronome] Sound created and playing, accent:', accent);
    } catch (err) {
      console.log('[Metronome] Native click error:', err);
    }
  }, [generateClickWav]);

  const playClick = useCallback((accent: boolean) => {
    if (Platform.OS !== 'web') {
      void playClickNative(accent);
      return;
    }
    try {
      if (!metronomeCtxRef.current) {
        const AC = (window as any).AudioContext || (window as any).webkitAudioContext;
        if (!AC) return;
        metronomeCtxRef.current = new AC();
      }
      const ctx = metronomeCtxRef.current;
      const time = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = accent ? 1000 : 800;
      osc.type = 'sine';
      gain.gain.setValueAtTime(0.7, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.06);
      osc.start(time);
      osc.stop(time + 0.06);
    } catch (err) {
      console.log('[Metronome] Click error:', err);
    }
  }, [playClickNative]);

  useEffect(() => {
    if (!isMetronomePlaying) return;

    const interval = 60000 / bpm;
    let beat = -1;

    const tick = () => {
      beat = (beat + 1) % 4;
      setCurrentBeat(beat);
      playClick(beat === 0);
      beatAnim.setValue(beat === 0 ? 1.4 : 1.2);
      Animated.spring(beatAnim, {
        toValue: 1,
        friction: 5,
        useNativeDriver: true,
      }).start();
    };

    tick();
    const id = setInterval(tick, interval);

    return () => clearInterval(id);
  }, [isMetronomePlaying, bpm, playClick, beatAnim]);

  const toggleMetronome = useCallback(() => {
    setIsMetronomePlaying((prev) => !prev);
    setCurrentBeat(0);
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
  }, []);

  const adjustBpm = useCallback((delta: number) => {
    setBpm((prev) => Math.max(30, Math.min(260, prev + delta)));
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  }, []);

  const handleClose = useCallback(() => {
    if (Platform.OS === 'web') {
      stopTunerWeb();
    } else {
      stopTunerNative();
    }
    setIsMetronomePlaying(false);
    setCurrentBeat(0);
    setMicError(null);
    onClose();
  }, [stopTunerWeb, stopTunerNative, onClose]);

  if (!visible) return null;

  const translateY = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [PANEL_HEIGHT + 50, 0],
  });

  const centsColor =
    Math.abs(cents) <= 5
      ? Colors.success
      : Math.abs(cents) <= 15
        ? Colors.primary
        : Colors.error;

  const centsLabel =
    cents === 0
      ? (t as any).inTune ?? 'Zuiver'
      : cents > 0
        ? `+${cents}`
        : `${cents}`;

  const centsPosition = Math.max(5, Math.min(95, 50 + cents));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {Platform.OS !== 'web' && WebView && visible && (
        <WebView
          ref={webViewRef}
          source={{ html: TUNER_HTML, baseUrl: 'https://localhost' }}
          style={styles.hiddenWebView}
          onMessage={handleWebViewMessage}
          allowsInlineMediaPlayback={true}
          mediaPlaybackRequiresUserAction={false}
          mediaCapturePermissionGrantType="grant"
          javaScriptEnabled={true}
          originWhitelist={['*']}
          androidLayerType="hardware"
          allowFileAccess={true}
          allowFileAccessFromFileURLs={true}
          allowUniversalAccessFromFileURLs={true}
          domStorageEnabled={true}
          startInLoadingState={false}
          mixedContentMode="always"
          onError={(e: any) => console.log('[Tuner] WebView error:', e.nativeEvent)}
          onHttpError={(e: any) => console.log('[Tuner] WebView HTTP error:', e.nativeEvent)}
          onLoadEnd={() => {
            console.log('[Tuner] WebView loaded');
          }}
        />
      )}

      <Animated.View
        style={[
          styles.backdrop,
          {
            opacity: slideAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 0.6],
            }),
          },
        ]}
      >
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          onPress={handleClose}
          activeOpacity={1}
        />
      </Animated.View>

      <Animated.View style={[styles.panel, { transform: [{ translateY }] }]}>
        <View style={styles.handleRow}>
          <View style={styles.handle} />
          <TouchableOpacity
            style={styles.closeBtn}
            onPress={handleClose}
            activeOpacity={0.7}
          >
            <X color={Colors.textMuted} size={18} />
          </TouchableOpacity>
        </View>

        <View style={styles.tabRow}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'tuner' && styles.tabActive]}
            onPress={() => setActiveTab('tuner')}
            activeOpacity={0.7}
          >
            <Mic
              color={activeTab === 'tuner' ? Colors.primary : Colors.textMuted}
              size={15}
            />
            <Text
              style={[
                styles.tabText,
                activeTab === 'tuner' && styles.tabTextActive,
              ]}
            >
              {(t as any).tuner ?? 'Stemmer'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'metronome' && styles.tabActive]}
            onPress={() => setActiveTab('metronome')}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === 'metronome' && styles.tabTextActive,
              ]}
            >
              {(t as any).metronome ?? 'Metronoom'}
            </Text>
          </TouchableOpacity>
        </View>

        {activeTab === 'tuner' ? (
          <View style={styles.content}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.instrumentScroll}
              contentContainerStyle={styles.instrumentScrollContent}
            >
              {WIND_INSTRUMENTS.map((inst) => (
                <TouchableOpacity
                  key={inst.key}
                  style={[
                    styles.instrumentChip,
                    selectedInstrument.key === inst.key &&
                      styles.instrumentChipSelected,
                  ]}
                  onPress={() => setSelectedInstrument(inst)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.instrumentChipText,
                      selectedInstrument.key === inst.key &&
                        styles.instrumentChipTextSelected,
                    ]}
                  >
                    {inst.shortName}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={styles.noteContainer}>
              <Text
                style={[
                  styles.noteText,
                  { color: isListening && detectedNote !== '--' ? centsColor : Colors.textMuted },
                ]}
              >
                {detectedNote}
              </Text>
              {detectedNote !== '--' && isListening && (
                <Text style={styles.octaveText}>{detectedOctave}</Text>
              )}
            </View>

            <View style={styles.centsContainer}>
              <View style={styles.centsBarOuter}>
                <View style={styles.centsBarTrack}>
                  <View style={styles.centsBarCenter} />
                  {[-40, -30, -20, -10, 10, 20, 30, 40].map((tick) => (
                    <View
                      key={tick}
                      style={[
                        styles.centsTick,
                        { left: `${50 + tick}%` },
                      ]}
                    />
                  ))}
                  {isListening && detectedNote !== '--' && (
                    <View
                      style={[
                        styles.centsIndicator,
                        {
                          left: `${centsPosition}%`,
                          backgroundColor: centsColor,
                        },
                      ]}
                    />
                  )}
                </View>
              </View>
              <Text style={[styles.centsText, { color: centsColor }]}>
                {isListening && detectedNote !== '--'
                  ? centsLabel
                  : isListening
                    ? ((t as any).noSignalDetected ?? 'Wacht op signaal...')
                    : ''}
              </Text>
              {isListening && frequency > 0 && (
                <Text style={styles.frequencyText}>{frequency} Hz</Text>
              )}
            </View>

            {micError && (
              <Text style={styles.errorText}>{micError}</Text>
            )}

            <TouchableOpacity
              style={[styles.micButton, isListening && styles.micButtonActive]}
              onPress={toggleTuner}
              activeOpacity={0.8}
            >
              {isListening ? (
                <MicOff color={Colors.white} size={22} />
              ) : (
                <Mic color={Colors.white} size={22} />
              )}
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.content}>
            <View style={styles.bpmDisplay}>
              <Animated.View
                style={[
                  styles.bpmCircle,
                  {
                    transform: [{ scale: beatAnim }],
                    borderColor: isMetronomePlaying
                      ? Colors.primary
                      : Colors.border,
                  },
                ]}
              >
                <Text style={styles.bpmNumber}>{bpm}</Text>
                <Text style={styles.bpmLabel}>BPM</Text>
              </Animated.View>
            </View>

            <View style={styles.beatRow}>
              {[0, 1, 2, 3].map((i) => (
                <View
                  key={i}
                  style={[
                    styles.beatDot,
                    currentBeat === i &&
                      isMetronomePlaying &&
                      (i === 0 ? styles.beatDotAccent : styles.beatDotActive),
                  ]}
                />
              ))}
            </View>

            <View style={styles.bpmControls}>
              <TouchableOpacity
                style={styles.bpmAdjustBtn}
                onPress={() => adjustBpm(-5)}
                activeOpacity={0.7}
              >
                <Text style={styles.bpmAdjustText}>-5</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.bpmAdjustBtn}
                onPress={() => adjustBpm(-1)}
                activeOpacity={0.7}
              >
                <Minus color={Colors.text} size={16} />
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.playBtn,
                  isMetronomePlaying && styles.playBtnActive,
                ]}
                onPress={toggleMetronome}
                activeOpacity={0.8}
              >
                {isMetronomePlaying ? (
                  <Square color={Colors.white} size={20} fill={Colors.white} />
                ) : (
                  <Play color={Colors.white} size={20} fill={Colors.white} />
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.bpmAdjustBtn}
                onPress={() => adjustBpm(1)}
                activeOpacity={0.7}
              >
                <Plus color={Colors.text} size={16} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.bpmAdjustBtn}
                onPress={() => adjustBpm(5)}
                activeOpacity={0.7}
              >
                <Text style={styles.bpmAdjustText}>+5</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.presetScrollContent}
              style={styles.presetScroll}
            >
              {[40, 60, 72, 80, 92, 100, 108, 120, 132, 140, 160, 180, 200].map(
                (p) => (
                  <TouchableOpacity
                    key={p}
                    style={[
                      styles.presetBtn,
                      bpm === p && styles.presetBtnActive,
                    ]}
                    onPress={() => setBpm(p)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.presetText,
                        bpm === p && styles.presetTextActive,
                      ]}
                    >
                      {p}
                    </Text>
                  </TouchableOpacity>
                )
              )}
            </ScrollView>
          </View>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  hiddenWebView: {
    width: 1,
    height: 1,
    position: 'absolute' as const,
    top: -10,
    left: -10,
    opacity: 0,
  },
  errorText: {
    fontSize: 12,
    color: Colors.error,
    textAlign: 'center' as const,
    marginBottom: 8,
    paddingHorizontal: 16,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#000',
  },
  panel: {
    position: 'absolute' as const,
    bottom: 0,
    left: 0,
    right: 0,
    height: PANEL_HEIGHT,
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden' as const,
  },
  handleRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingTop: 10,
    paddingBottom: 6,
    paddingHorizontal: 16,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
  },
  closeBtn: {
    position: 'absolute' as const,
    right: 16,
    top: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.card,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  tabRow: {
    flexDirection: 'row' as const,
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 3,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tab: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingVertical: 9,
    borderRadius: 10,
    gap: 5,
  },
  tabActive: {
    backgroundColor: Colors.primary,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: Colors.textMuted,
  },
  tabTextActive: {
    color: Colors.white,
  },
  content: {
    flex: 1,
    alignItems: 'center' as const,
    paddingHorizontal: 16,
  },
  instrumentScroll: {
    maxHeight: 38,
    marginBottom: 8,
  },
  instrumentScrollContent: {
    paddingHorizontal: 4,
    gap: 6,
  },
  instrumentChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  instrumentChipSelected: {
    backgroundColor: Colors.primaryMuted,
    borderColor: Colors.primary,
  },
  instrumentChipText: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: Colors.textMuted,
  },
  instrumentChipTextSelected: {
    color: Colors.primary,
  },
  noteContainer: {
    flexDirection: 'row' as const,
    alignItems: 'flex-start' as const,
    justifyContent: 'center' as const,
    marginTop: 8,
    marginBottom: 4,
  },
  noteText: {
    fontSize: 72,
    fontWeight: '800' as const,
    lineHeight: 82,
  },
  octaveText: {
    fontSize: 24,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  centsContainer: {
    alignItems: 'center' as const,
    width: '100%',
    marginBottom: 12,
  },
  centsBarOuter: {
    width: '85%',
    marginBottom: 6,
  },
  centsBarTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.card,
    position: 'relative' as const,
    overflow: 'visible' as const,
  },
  centsBarCenter: {
    position: 'absolute' as const,
    left: '50%',
    top: -2,
    width: 2,
    height: 12,
    marginLeft: -1,
    backgroundColor: Colors.textMuted,
    borderRadius: 1,
  },
  centsTick: {
    position: 'absolute' as const,
    top: 0,
    width: 1,
    height: 8,
    backgroundColor: Colors.border,
    marginLeft: -0.5,
  },
  centsIndicator: {
    position: 'absolute' as const,
    top: -4,
    width: 16,
    height: 16,
    borderRadius: 8,
    marginLeft: -8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 4,
  },
  centsText: {
    fontSize: 16,
    fontWeight: '700' as const,
  },
  frequencyText: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  micButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.accent,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginTop: 8,
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
  micButtonActive: {
    backgroundColor: Colors.error,
    shadowColor: Colors.error,
  },
  bpmDisplay: {
    alignItems: 'center' as const,
    marginTop: 12,
    marginBottom: 12,
  },
  bpmCircle: {
    width: 130,
    height: 130,
    borderRadius: 65,
    borderWidth: 3,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: Colors.card,
  },
  bpmNumber: {
    fontSize: 48,
    fontWeight: '800' as const,
    color: Colors.text,
    lineHeight: 54,
  },
  bpmLabel: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: Colors.textMuted,
    marginTop: -2,
  },
  beatRow: {
    flexDirection: 'row' as const,
    gap: 14,
    marginBottom: 16,
  },
  beatDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: Colors.border,
  },
  beatDotActive: {
    backgroundColor: Colors.primary,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 6,
    elevation: 4,
  },
  beatDotAccent: {
    backgroundColor: Colors.accent,
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 6,
    elevation: 4,
  },
  bpmControls: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    marginBottom: 16,
  },
  bpmAdjustBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  bpmAdjustText: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  playBtn: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.primary,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  playBtnActive: {
    backgroundColor: Colors.error,
    shadowColor: Colors.error,
  },
  presetScroll: {
    maxHeight: 36,
  },
  presetScrollContent: {
    paddingHorizontal: 4,
    gap: 6,
  },
  presetBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  presetBtnActive: {
    backgroundColor: Colors.primaryMuted,
    borderColor: Colors.primary,
  },
  presetText: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: Colors.textMuted,
  },
  presetTextActive: {
    color: Colors.primary,
  },
});
