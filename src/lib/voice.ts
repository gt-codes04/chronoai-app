/**
 * Voice for ChronoAI (Day 27).
 *  - speak(): reads text aloud with the phone's text-to-speech (expo-speech; works everywhere).
 *  - startListening(): turns speech into text with the phone's speech recognition
 *    (expo-speech-recognition). That one needs the real app (APK); in Expo Go it is
 *    simply unavailable and the microphone button stays hidden.
 */

/* eslint-disable @typescript-eslint/no-require-imports */
let Speech: typeof import('expo-speech') | null = null;
try {
  Speech = require('expo-speech');
} catch {
  Speech = null;
}

type RecognitionModule = typeof import('expo-speech-recognition').ExpoSpeechRecognitionModule;
let Recognition: RecognitionModule | null = null;
try {
  Recognition = require('expo-speech-recognition').ExpoSpeechRecognitionModule;
} catch {
  Recognition = null; // Expo Go: the native part isn't there.
}
/* eslint-enable @typescript-eslint/no-require-imports */

export const speechOutputAvailable = Speech !== null;
export const voiceInputAvailable = Recognition !== null;

/** Reads `text` aloud, stopping anything already being read. */
export function speak(text: string) {
  if (!Speech || !text.trim()) return;
  Speech.stop();
  Speech.speak(text, { language: 'en-US', rate: 1.0 });
}

export function stopSpeaking() {
  Speech?.stop();
}

export interface ListenHandlers {
  /** Words heard so far (updates while the person speaks). */
  onText: (text: string, isFinal: boolean) => void;
  onError: (message: string) => void;
  /** Listening finished (after a final result, an error or stop()). */
  onEnd: () => void;
}

/** Plain-English messages for the recognizer's error codes. */
function errorText(code: string): string {
  switch (code) {
    case 'not-allowed':
      return 'ChronoAI needs microphone permission. Allow it in your phone settings.';
    case 'no-speech':
    case 'speech-timeout':
      return "I didn't hear anything. Tap the microphone and try again.";
    case 'network':
      return 'Voice needs an internet connection. Check your connection and try again.';
    case 'audio-capture':
      return "The microphone isn't available right now.";
    case 'service-not-allowed':
    case 'language-not-supported':
      return "Speech recognition isn't available on this phone.";
    default:
      return "Voice didn't work that time. Please try again or type instead.";
  }
}

/**
 * Starts listening. Returns a function that stops listening early.
 * Asks for microphone permission the first time.
 */
export async function startListening(h: ListenHandlers): Promise<() => void> {
  const R = Recognition;
  if (!R) {
    h.onError('Voice input works in the installed ChronoAI app, not in Expo Go.');
    h.onEnd();
    return () => {};
  }

  const perm = await R.requestPermissionsAsync();
  if (!perm.granted) {
    h.onError(errorText('not-allowed'));
    h.onEnd();
    return () => {};
  }

  stopSpeaking(); // don't let the app hear itself
  const subs = [
    R.addListener('result', (e) => {
      const text = e.results?.[0]?.transcript ?? '';
      if (text) h.onText(text, !!e.isFinal);
    }),
    R.addListener('error', (e) => {
      if (e.error !== 'aborted') h.onError(errorText(e.error));
    }),
    R.addListener('end', () => {
      subs.forEach((s) => s.remove());
      h.onEnd();
    }),
  ];

  R.start({ lang: 'en-US', interimResults: true, continuous: false, addsPunctuation: true });
  return () => R.stop();
}
