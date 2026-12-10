export type Category = 'Puzzle' | 'Arcade' | '2-Player';
type GameDefinition = {
  slug: string;
  title: string;
  category: Category;
  color: string;
  description: string;
  controls: string;
  rules: string;
  tip: string;
  keywords: readonly string[];
  pad?: 'directions' | 'horizontal';
};

export const games = [
  {
    slug:'2048',
    pad:'directions',
    keywords:['2048 online', 'number merging puzzle'],
    title:'2048',
    category:'Puzzle',
    color:'amber',
    description:'Slide, stack, and merge tiles to reach the legendary 2048.',
    controls:'Arrow keys, swipe, or directional buttons.',
    rules:'Slide all tiles in one direction. Equal tiles merge once per move and add their new value to your score. A new tile appears after each successful move.',
    tip:'Keep your largest tile in a corner. You can undo one move per game.',
  },
  {
    slug:'snake',
    pad:'directions',
    keywords:['classic snake game', 'snake online'],
    title:'Snake Classic',
    category:'Arcade',
    color:'green',
    description:'Chase the fruit, grow your tail, and watch where you turn.',
    controls:'Arrow keys, WASD, or the directional buttons.',
    rules:'Eat fruit to grow and earn points. Each fruit makes the snake faster. Choose wrap-around or solid walls before starting.',
    tip:'Leave yourself room to turn as your tail grows.',
  },
  {
    slug:'tic-tac-toe',
    keywords:['tic-tac-toe vs AI', 'local tic-tac-toe'],
    title:'Tic-Tac-Toe',
    category:'2-Player',
    color:'purple',
    description:'Get three in a row against a friend or an unbeatable AI.',
    controls:'Click, tap, or tab to a square and press Enter.',
    rules:'X starts. Take turns placing marks and connect three in a row, column, or diagonal. Choose Smart AI, Casual AI, or Pass & Play.',
    tip:'The center gives you four possible winning lines.',
  },
  {
    slug:'memory-flip',
    keywords:['memory matching game', 'flip card pairs'],
    title:'Memory Flip',
    category:'Puzzle',
    color:'pink',
    description:'Flip cards and find every pair before the clock runs up.',
    controls:'Click, tap, or use Tab and Enter to flip cards.',
    rules:'Flip two cards each turn. Matching cards stay face up. Clear the deck on a 4×4 or 6×6 board. The timer starts on your first flip.',
    tip:'Remember where each symbol appeared and aim to finish in fewer moves.',
  },
  {
    slug:'brick-breaker',
    pad:'horizontal',
    keywords:['paddle and ball game', 'brick breaker online'],
    title:'Brick Breaker',
    category:'Arcade',
    color:'blue',
    description:'Bounce the ball, clear the bricks, and keep your lives.',
    controls:'Arrow keys, mouse, touch drag, or directional buttons. Press Space to launch.',
    rules:'Bounce the ball off your paddle to break bricks. Clear all bricks before losing three balls.',
    tip:'Hit near the edge of the paddle to send the ball sideways.',
  },
  {
    slug:'dots-and-boxes',
    keywords:['dots and boxes online', 'two-player strategy'],
    title:'Dots & Boxes',
    category:'2-Player',
    color:'orange',
    description:'Connect the dots and claim more boxes than your opponent.',
    controls:'Click, tap, or tab to an edge and press Enter.',
    rules:'Players take turns drawing one line. Completing a box claims it and grants another turn. The player with more boxes wins.',
    tip:'Avoid drawing the third side of a box unless you can control the next turn.',
  },
  {
    slug:'sudoku',
    keywords:['4x4 Sudoku', '6x6 Sudoku', 'timed Sudoku'],
    title:'Mini Sudoku',
    category:'Puzzle',
    color:'teal',
    description:'Fill a 4×4 or 6×6 grid and beat your best time.',
    controls:'Select a cell, then type a number or use the number pad. Arrow keys move between cells. Delete clears a cell.',
    rules:'Use each number once per row, column, and outlined box. Use pencil mode for possible numbers. Checks mark incorrect entries and hints reveal a cell. Hints deduct points and assisted times are excluded from records.',
    tip:'Start with the rows or boxes that already contain the most numbers.',
  },
  {
    slug:'wordle',
    keywords:['daily word puzzle', 'five-letter word guessing game'],
    title:'Wordle',
    category:'Puzzle',
    color:'mint',
    description:'Find the five-letter word in six guesses.',
    controls:'Type with your keyboard or tap the letters. Press Enter to submit and Backspace to erase.',
    rules:'Green marks the right letter in the right spot. Gold marks a letter in the wrong spot. Gray means no unmatched instance of that letter remains. Daily puzzles change at midnight UTC.',
    tip:'Try to cover a few common vowels with your first guess.',
  },
  {
    slug:'flappy-bird',
    keywords:['tap to fly arcade game', 'pipe obstacle game'],
    title:'Flappy Bird',
    category:'Arcade',
    color:'sky',
    description:'Tap to climb and fly through a run of pipe gaps.',
    controls:'Press Space, click the playfield, or tap the playfield to flap.',
    rules:'Fly through each gap for one point. The pipes move faster as you score. Hitting a pipe or the edge of the playfield ends the run.',
    tip:'Tap in short bursts and aim for the middle of the gap.',
  },
  {
    slug:'connect-4',
    keywords:['Connect 4 vs AI', 'local four in a row'],
    title:'Connect 4',
    category:'2-Player',
    color:'coral',
    description:'Drop discs and line up four against a friend or the AI.',
    controls:'Click or tap a column, press 1–7, or tab to a column and press Enter.',
    rules:'Players drop one disc at a time. Four in a row horizontally, vertically, or diagonally wins. Choose Pass & Play or Smart AI.',
    tip:'Look for moves that set up two winning lines at the same time.',
  },
  {
    slug:'speed-tap',
    keywords:['speed tap game', 'keyboard reflex challenge', 'timed reaction game'],
    title:'Speed Tap',
    category:'Arcade',
    color:'coral',
    description:'Match numbers or colors against the clock as the targets speed up.',
    controls:'Tap the matching tile or press its number key (1–4).',
    rules:'Match as many targets as you can in 30 seconds. Each hit earns a point and shortens the next prompt. Wrong targets and missed prompts count as strikes. The round ends after three strikes.',
    tip:'Learn where the four targets are so you can keep your eyes on the prompt.',
  },
  {
    slug:'minesweeper',
    keywords:['minesweeper online', '8x8 minesweeper', '10x10 minefield'],
    title:'Minesweeper',
    category:'Puzzle',
    color:'teal',
    description:'Reveal safe squares, flag mines, and clear the field against the clock.',
    controls:'Tap or click to reveal, use Flag mode on touch, or right-click to flag. Tab to the board, use arrows to move and Enter to act. Press F to flag.',
    rules:'The first reveal and its neighbors are safe. Each number shows how many neighboring squares contain mines. Reveal every safe square to win. Faster clears earn bonus points.',
    tip:'If a number already touches that many flags, every other neighboring square should be safe.',
  },
  {
    slug:'word-scramble',
    keywords:['word unscramble game', 'anagram puzzle', 'word scramble with hints'],
    title:'Word Scramble',
    category:'Puzzle',
    color:'mint',
    description:'Unscramble ten words, use category clues, and build a solving streak.',
    controls:'Type with your physical or on-screen keyboard. Press Enter or Check word to submit. Show hint and Skip word are available for each puzzle.',
    rules:'Use every shown letter once. A correct answer earns 100 points, or 50 with a hint. Consecutive solves give bonus points. An incorrect guess or skip resets your streak.',
    tip:'Start with the category and look for common letter groups before using a hint.',
  },
  {
    slug:'rock-paper-scissors',
    keywords:['rock paper scissors online', 'rock paper scissors against AI', 'pass and play'],
    title:'Rock Paper Scissors',
    category:'2-Player',
    color:'orange',
    description:'Play quick hands against the AI or pass the device to a friend.',
    controls:'Tap a hand or press R, P, or S. Number keys 1–3 also work. In Pass & Play, hand over the device after the first choice locks.',
    rules:'Rock beats scissors, scissors beat paper, and paper beats rock. First to three wins takes the match. Draws preserve streaks. Your score is the longest winning streak this match.',
    tip:'Use Next round for another hand and Play Again for a rematch. The recent hand history stays visible through rematches.',
  },
] as const satisfies readonly GameDefinition[];
export type Game = typeof games[number];

export function gamePath(slug: Game['slug']) {
  return '/games/' + slug + '/';
}
