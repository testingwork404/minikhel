import { gamePath, type Game } from '@/data/games';

export default function GameJump({ game, score, playedAt }: {game: Game; score?: number; playedAt?: number}) {
  return <a className="game-jump" href={gamePath(game.slug)}>
    <span className="game-jump-content">
      <span className={'badge badge-'+game.color}>{game.category}</span>
      <strong>{game.title}</strong>
      {score !== undefined && playedAt !== undefined && <small>
        Score {score} · <time dateTime={new Date(playedAt).toISOString()}>{new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric'}).format(playedAt)}</time>
      </small>}
    </span>
    <span className="game-jump-arrow" aria-hidden>↗</span>
  </a>;
}
