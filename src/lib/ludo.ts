export const ludoColors = ['Amber', 'Blue', 'Rose', 'Teal'] as const;
export type LudoColor = typeof ludoColors[number];
type Cell = readonly [number, number];
type Token = { color: number; index: number; progress: number };
export type LudoGame = {
  tokens: Token[]; players: number[]; turn: number; die: number | null;
  ready: boolean; winner: number | null; message: string;
};
export const ludoFinish = 56;
const quadrant: Cell[] = [[1,6],[2,6],[3,6],[4,6],[5,6],[6,5],[6,4],[6,3],[6,2],[6,1],[6,0],[7,0],[8,0]];

function rotate(cell: Cell, times: number): Cell {
  let [x,y] = cell;
  for (let step = 0; step < times; step++) [x,y] = [14 - y,x];
  return [x,y];
}

export const ludoTrack = ludoColors.flatMap((_, color) => quadrant.map(cell => rotate(cell, color)));
export const ludoLanes = ludoColors.map((_, color) => Array.from({length: 6}, (_, index) => rotate([index + 1,7], color)));
export const ludoYards = ludoColors.map((_, color) => ([[1,1],[4,1],[1,4],[4,4]] as const).map(cell => rotate(cell, color)));
export const safeLudoIndex = (index: number) => index % 13 === 0 || index % 13 === 8;

export function newLudoGame(playerCount: number, tokenCount: number): LudoGame {
  const players = playerCount === 2 ? [0,2] : Array.from({length: playerCount}, (_, index) => index);
  const tokens = players.flatMap(color => Array.from({length: tokenCount}, (_, index) => ({ color, index, progress: -1 })));
  return { tokens, players, turn: 0, die: null, ready: false, winner: null, message: 'Amber rolls first.' };
}

function trackIndex(token: Token) {
  return (token.color * 13 + token.progress) % ludoTrack.length;
}

export function ludoCell(token: Token): Cell {
  if (token.progress < 0) return ludoYards[token.color][token.index];
  if (token.progress < 51) return ludoTrack[trackIndex(token)];
  return ludoLanes[token.color][token.progress - 51];
}

function advance(token: Token, die: number) {
  return token.progress < 0 ? 0 : token.progress + die;
}

export function legalLudoTokens(game: LudoGame) {
  if (!game.ready || game.die === null || game.winner !== null) return [];
  const die = game.die;
  return game.tokens.filter(token => token.color === game.turn && token.progress !== ludoFinish
    && (token.progress < 0 ? die === 6 : advance(token, die) <= ludoFinish));
}

function advanceTurn(game: LudoGame) {
  return game.players[(game.players.indexOf(game.turn) + 1) % game.players.length];
}

export function rollLudo(game: LudoGame, die: number): LudoGame {
  if (game.ready || game.winner !== null) return game;
  const next = { ...game, die, ready: true };
  if (legalLudoTokens(next).length) {
    return { ...next, message: `${ludoColors[game.turn]} rolled ${die}. Choose a token.` };
  }
  return { ...next, turn: advanceTurn(game), ready: false, message: `${ludoColors[game.turn]} rolled ${die}. No legal move.` };
}

function capturable(tokens: Token[], moved: Token) {
  if (moved.progress < 0 || moved.progress >= 51 || safeLudoIndex(trackIndex(moved))) return [];
  return tokens.filter(token => token.color !== moved.color && token.progress >= 0 &&
    token.progress < 51 && trackIndex(moved) === trackIndex(token));
}

export function moveLudoToken(game: LudoGame, token: Token): { game: LudoGame; capture: boolean; home: boolean } {
  const moved = { ...token, progress: advance(token, game.die!) };
  const victims = capturable(game.tokens, moved);
  const tokens = game.tokens.map(item => item === token ? moved : victims.includes(item) ? { ...item, progress: -1 } : item);
  const home = moved.progress === ludoFinish;
  const winner = tokens.every(item => item.color !== game.turn || item.progress === ludoFinish) ? game.turn : null;
  const turn = game.die === 6 || winner !== null ? game.turn : advanceTurn(game);
  const action = home ? 'reached home' : victims.length ? `captured ${victims.length === 1 ? 'a token' : victims.length + ' tokens'}` : 'moved';
  return { capture: !!victims.length, home, game: { ...game, tokens, turn, winner, ready: false,
    message: winner !== null ? `${ludoColors[winner]} wins!`
      : `${ludoColors[game.turn]} ${action}.${turn === game.turn ? ' Roll again.' : ''}` } };
}

export function chooseLudoToken(game: LudoGame) {
  return legalLudoTokens(game).map(token => {
    const progress = advance(token, game.die!);
    return { token, score: (progress === ludoFinish ? 40 : 0)
      + capturable(game.tokens, {...token,progress}).length * 30
      + (token.progress < 0 ? 13 : 0) + progress / 10 + Math.random() * 2 };
  }).sort((a,b) => b.score - a.score)[0]?.token;
}
