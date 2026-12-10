'use client';

import { Chess, type Move, type Square } from 'chess.js';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import ChessPiece, { pieceNames } from '@/components/chess-piece';
import { chooseComputerMove, difficulties, type Difficulty } from '@/lib/chess-ai';
import type { BoardProps } from './types';

type Mode = 'local' | 'computer';
type Promotion = Pick<Move, 'from' | 'to' | 'color'>;
const promotionTypes = ['q', 'r', 'b', 'n'] as const;
const names = { w: 'White', b: 'Black' };

function outcome(game: Chess) {
  if (game.isCheckmate()) return `Checkmate. ${names[game.turn() === 'w' ? 'b' : 'w']} wins.`;
  if (game.isStalemate()) return 'Draw by stalemate.';
  if (game.isInsufficientMaterial()) return 'Draw by insufficient material.';
  if (game.isThreefoldRepetition()) return 'Draw by threefold repetition.';
  if (game.isDrawByFiftyMoves()) return 'Draw by the fifty-move rule.';
  return '';
}

export default function ChessBoard({ actions }: BoardProps) {
  const [mode, setMode] = useState<Mode>('local');
  const [difficulty, setDifficulty] = useState<Difficulty>('Beginner');
  const [game, setGame] = useState(() => new Chess());
  const [last, setLast] = useState<Move | null>(null);
  const [selected, setSelected] = useState<Square | null>(null);
  const [promotion, setPromotion] = useState<Promotion | null>(null);
  const [finished, setFinished] = useState('');
  const humanTurn = mode === 'local' || game.turn() === 'w';
  const legal = selected && !finished && humanTurn ? game.moves({ square: selected, verbose: true }) : [];
  const history = game.history({ verbose: true });
  const promotionButton = useRef<HTMLButtonElement>(null);
  const selectedButton = useRef<HTMLButtonElement>(null);

  function restart(nextMode = mode) {
    setMode(nextMode);
    setGame(new Chess());
    setLast(null);
    setSelected(null);
    setPromotion(null);
    setFinished('');
    actions.resetScore();
    actions.shareDetails('');
    actions.result(null);
  }

  function commit(move: Pick<Move, 'from' | 'to' | 'promotion'>) {
    if (finished) return;
    if (!last) actions.play();
    const played = game.move(move);
    const result = outcome(game);
    setLast(played);
    setSelected(null);
    setPromotion(null);
    setFinished(result);
    const label = mode === 'local' ? 'Pass & Play' : `vs. AI (${difficulty})`;
    actions.shareDetails(`${label} · ${history.length + 1} half-moves · ${result || 'Last move: ' + played.san}`);
    actions.beep(result ? game.isCheckmate() ? 840 : 480 : played.captured ? 290 : 460);
    if (result) {
      actions.score(Number(game.isCheckmate() && (mode === 'local' || played.color === 'w')));
      actions.result({ replay: () => restart() });
    }
  }

  const playComputer = useEffectEvent(() => {
    if (mode !== 'computer' || game.turn() !== 'b' || finished) return;
    const move = chooseComputerMove(game, difficulty);
    if (move) commit(move);
  });
  useEffect(() => {
    if (mode !== 'computer' || humanTurn || finished) return;
    const timer = window.setTimeout(playComputer, 400);
    return () => window.clearTimeout(timer);
  }, [mode, humanTurn, finished, game]);

  useEffect(() => { if (promotion) promotionButton.current?.focus(); }, [promotion]);

  function selectSquare(square: Square) {
    if (!humanTurn || finished || promotion) return;
    const move = legal.find(item => item.to === square);
    if (move) {
      if (move.promotion) setPromotion({ from: move.from, to: move.to, color: move.color });
      else commit(move);
      return;
    }
    setSelected(selected !== square && game.get(square)?.color === game.turn() ? square : null);
  }

  const message = finished || (promotion ? 'Choose a promotion piece.'
    : !humanTurn ? `Black is thinking${game.isCheck() ? ' while in check' : ''}…`
      : `${names[game.turn()]} to move${game.isCheck() ? ' · Check' : ''}`);

  return <section className="chess-game" aria-label="Chess game">
    <div className="chess-modes" role="group" aria-label="Game mode">
      <button className="button" aria-pressed={mode === 'local'} onClick={() => { if (mode !== 'local') restart('local'); }}>2-Player Pass &amp; Play</button>
      <button className="button" aria-pressed={mode === 'computer'} onClick={() => { if (mode !== 'computer') restart('computer'); }}>vs. AI</button>
    </div>
    {mode === 'computer' && <div className="chess-modes" role="group" aria-label="AI difficulty">
      {difficulties.map(level => <button key={level} type="button" className="button"
        aria-pressed={difficulty === level} onClick={() => setDifficulty(level)}>{level}</button>)}
    </div>}
    <p className="chess-status" role="status">{message}</p>
    <div className="chess-position">
      <div className="chess-board" role="group" aria-label="Chessboard">
        {game.board().map((rank, row) => rank.map((piece, column) => {
          const square = ('abcdefgh'[column] + (8 - row)) as Square;
          const isSelected = square === selected;
          const isTarget = legal.some(move => move.to === square);
          const isLast = square === last?.from || square === last?.to;
          const inCheck = piece?.type === 'k' && piece.color === game.turn() && game.isCheck();
          return <button key={square} id={'chess-square-' + square} ref={isSelected ? selectedButton : undefined}
            type="button" className={'chess-square ' + ((row + column) % 2 ? 'chess-dark' : 'chess-light')}
            data-last={isLast || undefined} data-target={isTarget ? piece ? 'capture' : 'move' : undefined}
            data-check={inCheck || undefined} aria-pressed={isSelected} aria-disabled={!humanTurn || !!finished || !!promotion}
            aria-label={square + (piece ? `, ${names[piece.color]} ${pieceNames[piece.type]}` : ', empty') + (isTarget ? ', legal move' : '')}
            onClick={() => selectSquare(square)}>
            {piece && <ChessPiece type={piece.type} color={piece.color}/>}
            {column === 0 && <span className="chess-rank" aria-hidden>{8 - row}</span>}
            {row === 7 && <span className="chess-file" aria-hidden>{square[0]}</span>}
          </button>;
        }))}
      </div>
      {promotion && <div className="chess-promotion" role="group" aria-label="Promote pawn">
        <strong>Promote pawn</strong>
        <div>
          {promotionTypes.map((type, index) => <button key={type} type="button" className="button"
            ref={index === 0 ? promotionButton : undefined} onClick={() => {
              commit({ ...promotion, promotion: type });
              document.getElementById('chess-square-' + promotion.to)?.focus();
            }}>
            <ChessPiece type={type} color={promotion.color}/>{pieceNames[type]}
          </button>)}
        </div>
        <button type="button" className="button" onClick={() => { setPromotion(null); selectedButton.current?.focus(); }}>Cancel</button>
      </div>}
    </div>
    <div className="chess-captures">
      {(['w', 'b'] as const).map(color => {
        const captures = history.filter(move => move.color === color && move.captured);
        const enemy = color === 'w' ? 'b' : 'w';
        return <div key={color}>
          <strong>{names[color]} captured</strong>
          <span className="chess-capture-list" aria-label={captures.map(move => pieceNames[move.captured!]).join(', ') || 'None'}>
            {captures.length ? captures.map(move => <ChessPiece key={move.before} type={move.captured!} color={enemy}/>) : '—'}
          </span>
        </div>;
      })}
    </div>
  </section>;
}
