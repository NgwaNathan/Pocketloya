/**
 * Programmatic sound effects using expo-av.
 * Generates tiny WAV buffers in-memory so no external audio files are needed.
 */
import { Audio } from 'expo-av';

// ---------------------------------------------------------------------------
// WAV generation helpers
// ---------------------------------------------------------------------------

/** Generate a sine-wave PCM buffer at the given frequency and duration. */
function generateTone(
  frequency: number,
  durationMs: number,
  sampleRate = 22050,
  volume = 0.35,
): Int16Array {
  const numSamples = Math.floor((sampleRate * durationMs) / 1000);
  const samples = new Int16Array(numSamples);
  for (let i = 0; i < numSamples; i++) {
    // Apply a fade-in/out envelope (first & last 5 ms) to avoid clicks
    const t = i / sampleRate;
    const fadeMs = 5;
    const fadeSamples = Math.floor((sampleRate * fadeMs) / 1000);
    let env = 1;
    if (i < fadeSamples) env = i / fadeSamples;
    else if (i > numSamples - fadeSamples) env = (numSamples - i) / fadeSamples;

    samples[i] = Math.round(
      Math.sin(2 * Math.PI * frequency * t) * 32767 * volume * env,
    );
  }
  return samples;
}

/** Concatenate multiple Int16Array buffers. */
function concat(...buffers: Int16Array[]): Int16Array {
  const total = buffers.reduce((s, b) => s + b.length, 0);
  const result = new Int16Array(total);
  let offset = 0;
  for (const buf of buffers) {
    result.set(buf, offset);
    offset += buf.length;
  }
  return result;
}

/** Create silence of a given duration. */
function silence(durationMs: number, sampleRate = 22050): Int16Array {
  return new Int16Array(Math.floor((sampleRate * durationMs) / 1000));
}

/** Encode PCM samples as a base64 data-URI WAV. */
function toWavDataUri(samples: Int16Array, sampleRate = 22050): string {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = samples.length * 2;
  const headerSize = 44;
  const buffer = new ArrayBuffer(headerSize + dataSize);
  const view = new DataView(buffer);

  // RIFF header
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(view, 8, 'WAVE');

  // fmt chunk
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // chunk size
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);

  // data chunk
  writeString(view, 36, 'data');
  view.setUint32(40, dataSize, true);
  for (let i = 0; i < samples.length; i++) {
    view.setInt16(headerSize + i * 2, samples[i], true);
  }

  // Convert to base64
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `data:audio/wav;base64,${btoa(binary)}`;
}

function writeString(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

// ---------------------------------------------------------------------------
// Sound definitions
// ---------------------------------------------------------------------------

const SAMPLE_RATE = 22050;

/** Phone-style ringing: two-tone burst, pause, repeat (one cycle ~2.5s). */
function buildRingCycle(): Int16Array {
  // Classic double-ring: 440Hz + 480Hz combined for 400ms, silence 200ms, repeat, then 1.5s gap
  const ringBurst = (() => {
    const n = Math.floor((SAMPLE_RATE * 400) / 1000);
    const buf = new Int16Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / SAMPLE_RATE;
      const fadeSamples = Math.floor((SAMPLE_RATE * 5) / 1000);
      let env = 1;
      if (i < fadeSamples) env = i / fadeSamples;
      else if (i > n - fadeSamples) env = (n - i) / fadeSamples;
      buf[i] = Math.round(
        (Math.sin(2 * Math.PI * 440 * t) + Math.sin(2 * Math.PI * 480 * t)) *
          0.5 *
          16383 *
          0.3 *
          env,
      );
    }
    return buf;
  })();

  return concat(
    ringBurst,
    silence(200, SAMPLE_RATE),
    ringBurst,
    silence(1500, SAMPLE_RATE),
  );
}

/** Short descending two-tone beep for call end. */
function buildCallEndTone(): Int16Array {
  return concat(
    generateTone(620, 150, SAMPLE_RATE, 0.3),
    silence(50, SAMPLE_RATE),
    generateTone(440, 200, SAMPLE_RATE, 0.25),
  );
}

/** Short ascending blip for recording start. */
function buildRecordStartTone(): Int16Array {
  return concat(
    generateTone(880, 80, SAMPLE_RATE, 0.2),
    silence(30, SAMPLE_RATE),
    generateTone(1175, 80, SAMPLE_RATE, 0.25),
  );
}

/** Short descending blip for recording stop. */
function buildRecordStopTone(): Int16Array {
  return concat(
    generateTone(1175, 80, SAMPLE_RATE, 0.25),
    silence(30, SAMPLE_RATE),
    generateTone(880, 80, SAMPLE_RATE, 0.2),
  );
}

/** Subtle whoosh/blip for message sent. */
function buildSendTone(): Int16Array {
  return concat(
    generateTone(660, 60, SAMPLE_RATE, 0.15),
    generateTone(880, 80, SAMPLE_RATE, 0.2),
  );
}

// ---------------------------------------------------------------------------
// Lazy-cached WAV data URIs
// ---------------------------------------------------------------------------

let _ringUri: string | null = null;
let _callEndUri: string | null = null;
let _recStartUri: string | null = null;
let _recStopUri: string | null = null;
let _sendUri: string | null = null;

function getRingUri() {
  if (!_ringUri) _ringUri = toWavDataUri(buildRingCycle(), SAMPLE_RATE);
  return _ringUri;
}
function getCallEndUri() {
  if (!_callEndUri) _callEndUri = toWavDataUri(buildCallEndTone(), SAMPLE_RATE);
  return _callEndUri;
}
function getRecStartUri() {
  if (!_recStartUri) _recStartUri = toWavDataUri(buildRecordStartTone(), SAMPLE_RATE);
  return _recStartUri;
}
function getRecStopUri() {
  if (!_recStopUri) _recStopUri = toWavDataUri(buildRecordStopTone(), SAMPLE_RATE);
  return _recStopUri;
}
function getSendUri() {
  if (!_sendUri) _sendUri = toWavDataUri(buildSendTone(), SAMPLE_RATE);
  return _sendUri;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/** Play a one-shot sound effect. Returns the Sound instance for manual control. */
async function playOnce(uri: string, isLooping = false): Promise<Audio.Sound> {
  const { sound } = await Audio.Sound.createAsync(
    { uri },
    { shouldPlay: true, isLooping, volume: 1.0 },
  );
  if (!isLooping) {
    // Auto-unload after playback
    sound.setOnPlaybackStatusUpdate((status) => {
      if ('didJustFinish' in status && status.didJustFinish) {
        sound.unloadAsync().catch(() => {});
      }
    });
  }
  return sound;
}

/** Start looping ringtone. Returns a stop function. */
export async function startRingtone(): Promise<() => void> {
  try {
    const sound = await playOnce(getRingUri(), true);
    return () => {
      sound.stopAsync().catch(() => {});
      sound.unloadAsync().catch(() => {});
    };
  } catch {
    return () => {};
  }
}

/** Play call-end tone. */
export async function playCallEnd(): Promise<void> {
  try {
    await playOnce(getCallEndUri());
  } catch {}
}

/** Play recording-start blip. */
export async function playRecordStart(): Promise<void> {
  try {
    await playOnce(getRecStartUri());
  } catch {}
}

/** Play recording-stop blip. */
export async function playRecordStop(): Promise<void> {
  try {
    await playOnce(getRecStopUri());
  } catch {}
}

/** Play message-sent blip. */
export async function playSendSound(): Promise<void> {
  try {
    await playOnce(getSendUri());
  } catch {}
}
