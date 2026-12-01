import './style.css';
import { Game } from './ui/game';

const root = document.querySelector<HTMLDivElement>('#app')!;
new Game(root);
