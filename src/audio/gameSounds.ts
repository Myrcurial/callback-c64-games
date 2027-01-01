// Mirrors each game's Sounds.qml: name -> [file, volume]. The cabinet plays them
// because taps (which unlock audio on phones) happen here, not in the game frame.
type Sound = [string, number];
const maps: Record<string, Record<string, Sound>> = {
  '2048': { move: ['move', 0.6], merge: ['merge', 0.7], win: ['win', 1], over: ['over', 1] },
  solitaire: { move: ['move', 0.6], merge: ['merge', 0.7], win: ['win', 1], no: ['no', 0.6] },
  breakout: { brick: ['merge', 0.6], life: ['no', 0.7], serve: ['move', 0.45], paddle: ['move', 0.35], over: ['over', 1] },
  frogger: {
    hop: ['hop', 0.45], death: ['death', 0.75], splash: ['splash', 0.75],
    point: ['point', 0.65], level: ['level', 0.7], over: ['over', 1],
  },
  spaceinvaders: {
    shoot: ['shoot', 0.5], kill: ['kill', 0.6], bunker: ['bunker', 0.5], ufo: ['ufo', 0.4], ufohit: ['ufohit', 0.6],
    hit: ['hit', 0.7], over: ['over', 1], wave: ['wave', 0.6], coin: ['coin', 0.5],
  },
};
const fallbacks: Record<string, string> = {
  '2048': 'move', solitaire: 'move', breakout: 'paddle', frogger: 'hop', spaceinvaders: 'shoot',
};

let context: AudioContext | null = null;
const buffers = new Map<string, Promise<AudioBuffer>>();
let march = 0;

/** Call from a tap or key press so that the browser allows audio. */
export function unlockAudio() {
  try {
    context ??= new AudioContext();
    void context.resume().catch(() => {});
  } catch {
    // Sound is optional.
  }
}

export function playGameSound(game: string, name: string) {
  const audio = context;
  if (!audio) return;
  const [file, volume] = game === 'spaceinvaders' && name === 'march'
    ? [`march${1 + (march++ % 4)}`, 0.55]
    : maps[game]?.[name] ?? maps[game]?.[fallbacks[game]] ?? ['', 0];
  if (!file) return;
  const url = `${import.meta.env.BASE_URL}qt/sounds/${game}/${file}.wav`;
  let buffer = buffers.get(url);
  if (!buffer) {
    buffer = fetch(url).then((response) => response.arrayBuffer()).then((data) => audio.decodeAudioData(data));
    buffers.set(url, buffer);
  }
  void buffer.then((decoded) => {
    const source = audio.createBufferSource();
    const gain = audio.createGain();
    source.buffer = decoded;
    gain.gain.value = volume;
    source.connect(gain).connect(audio.destination);
    source.start();
  }).catch(() => buffers.delete(url));
}
