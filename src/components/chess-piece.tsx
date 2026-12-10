import type { Color, PieceSymbol } from 'chess.js';

export const pieceNames: Record<PieceSymbol, string> = {
  p: 'Pawn', n: 'Knight', b: 'Bishop', r: 'Rook', q: 'Queen', k: 'King',
};

export default function ChessPiece({ type, color }: { type: PieceSymbol; color: Color }) {
  const fill = color === 'w' ? '#fff8e8' : '#172535';
  const edge = color === 'w' ? '#263849' : '#eef4ee';
  return <svg className="chess-piece" viewBox="0 0 48 48" aria-hidden="true" focusable="false"
    fill={fill} stroke={edge} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
    {type === 'p' && <path d="M17 38c0-8 5-9 5-16a7 7 0 1 1 4 0c0 7 5 8 5 16z"/>}
    {type === 'n' && <path d="M12 38c0-6 3-10 8-13l4-6-5 2-5-2-5 3-3-5 9-8 2-6 5 5c11 0 17 7 17 17v13z"/>}
    {type === 'n' && <circle cx="19" cy="13" r="1" fill={edge} stroke="none"/>}
    {type === 'b' && <>
      <path d="M15 38l4-10c-6-3-8-8-5-13l10-10 10 10c3 5 1 10-5 13l4 10z"/>
      <path d="m27 12-5 8" fill="none"/>
    </>}
    {type === 'r' && <>
      <path d="M13 38l3-18-5-5V7h6v5h4V7h6v5h4V7h6v8l-5 5 3 18z"/>
      <path d="M16 20h16" fill="none"/>
    </>}
    {type === 'q' && <>
      <path d="m13 38 2-10-6-15 9 7 6-12 6 12 9-7-6 15 2 10z"/>
      <circle cx="8" cy="11" r="2.5"/><circle cx="24" cy="7" r="2.5"/><circle cx="40" cy="11" r="2.5"/>
      <path d="M15 28h18" fill="none"/>
    </>}
    {type === 'k' && <>
      <path d="M24 4v11m-5-6h10" strokeWidth="2.6" fill="none"/>
      <path d="m13 38 3-11c-9-5-6-14 1-14 3 0 6 2 7 5 1-3 4-5 7-5 7 0 10 9 1 14l3 11z"/>
      <path d="M16 27h16" fill="none"/>
    </>}
    <path d="M13 36h22l3 7H10z"/>
  </svg>;
}
