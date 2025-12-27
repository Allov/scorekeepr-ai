import './GameHeader.css';

interface GameHeaderProps {
  gameName: string;
  isAdmin?: boolean;
}

export default function GameHeader({ gameName, isAdmin }: GameHeaderProps) {
  return (
    <header className="game-header">
      <h1 className="game-name">{gameName}</h1>
      {isAdmin && <span className="admin-badge">Admin</span>}
    </header>
  );
}
