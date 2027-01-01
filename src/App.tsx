import { ArcadeCabinet } from './components/ArcadeCabinet';
import type { ArcadeGame } from './components/ArcadeScreen';

const availableGames: ArcadeGame[] = [
  {
    id: '2048',
    title: '2048',
    icon: `${import.meta.env.BASE_URL}games/2048/icon.png`,
    descriptor: 'Number puzzle',
  },
  {
    id: 'breakout',
    title: 'Breakout',
    icon: `${import.meta.env.BASE_URL}games/breakout/icon.png`,
    descriptor: 'Brick breaker',
  },
  {
    id: 'frogger',
    title: 'Frogger',
    icon: `${import.meta.env.BASE_URL}games/frogger/icon.png`,
    descriptor: 'Cross the road',
  },
  {
    id: 'solitaire',
    title: 'Solitaire',
    icon: `${import.meta.env.BASE_URL}games/solitaire/icon.png`,
    descriptor: 'Card patience',
  },
  {
    id: 'spaceinvaders',
    title: 'Space Invaders',
    icon: `${import.meta.env.BASE_URL}games/spaceinvaders/icon.png`,
    descriptor: 'Arcade shooter',
  },
];

function App() {
  return <ArcadeCabinet games={availableGames} />;
}

export default App;
