type AudioWindow = Window & { webkitAudioContext?: typeof AudioContext };

export function playDisketteLoad(muted: boolean) {
  if (muted || typeof window === 'undefined') return;
  const AudioContextConstructor = window.AudioContext || (window as AudioWindow).webkitAudioContext;
  if (!AudioContextConstructor) return;

  try {
    const audio = new AudioContextConstructor();
    void audio.resume().catch(() => {
      // Browsers can reject audio playback when the click is not a trusted gesture.
    });
    const start = audio.currentTime + 0.04;
    playClick(audio, start, 92, 0.055);
    playMotor(audio, start + 0.12, 0.85);
    playSeek(audio, start + 0.48, 0.2, 510);
    playSeek(audio, start + 1.05, 0.17, 390);
    playClick(audio, start + 1.86, 70, 0.08);
    window.setTimeout(() => {
      void audio.close().catch(() => {});
    }, 2600);
  } catch {
    // Audio is an enhancement; loading continues if the browser blocks sound.
  }
}

function playClick(audio: AudioContext, at: number, frequency: number, duration: number) {
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = 'square';
  oscillator.frequency.setValueAtTime(frequency, at);
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(28, frequency * 0.48), at + duration);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(0.16, at + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  oscillator.connect(gain);
  gain.connect(audio.destination);
  oscillator.start(at);
  oscillator.stop(at + duration + 0.01);
}

function playMotor(audio: AudioContext, at: number, duration: number) {
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = 'sawtooth';
  oscillator.frequency.setValueAtTime(92, at);
  oscillator.frequency.exponentialRampToValueAtTime(174, at + duration * 0.68);
  oscillator.frequency.exponentialRampToValueAtTime(118, at + duration);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.linearRampToValueAtTime(0.045, at + 0.08);
  gain.gain.setValueAtTime(0.038, at + duration * 0.75);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  oscillator.connect(gain);
  gain.connect(audio.destination);
  oscillator.start(at);
  oscillator.stop(at + duration + 0.01);
}

function playSeek(audio: AudioContext, at: number, duration: number, frequency: number) {
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = 'square';
  oscillator.frequency.setValueAtTime(frequency, at);
  oscillator.frequency.exponentialRampToValueAtTime(frequency * 0.7, at + duration);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(0.08, at + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  oscillator.connect(gain);
  gain.connect(audio.destination);
  oscillator.start(at);
  oscillator.stop(at + duration + 0.01);
}
