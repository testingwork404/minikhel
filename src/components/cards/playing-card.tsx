import { cardName, isRed, rankLabel, suitMark, type Card } from '@/lib/cards';

type Props = {
  card?: Card;
  back?: boolean;
  label?: string;
  placeholder?: string;
  selected?: boolean;
  disabled?: boolean;
  onClick?: () => void;
};

export default function PlayingCard({ card, back, label, placeholder, selected, disabled, onClick }: Props) {
  const name = label ?? (back ? 'Face-down card' : card ? cardName(card) : 'Empty slot');
  const className = ['playing-card', back ? 'playing-back' : card ? 'playing-face' : 'playing-empty',
    card && !back && isRed(card.suit) ? 'playing-red' : '', selected ? 'playing-selected' : ''].join(' ');
  const content = back ? <span aria-hidden>◇</span> : card ? <>
    <span className="playing-corner" aria-hidden>{rankLabel(card.rank)}{suitMark[card.suit]}</span>
    <span className="playing-suit" aria-hidden>{suitMark[card.suit]}</span>
  </> : <span aria-hidden>{placeholder}</span>;
  return onClick
    ? <button type="button" className={className} aria-label={name} aria-pressed={selected}
        disabled={disabled} onClick={onClick}>{content}</button>
    : <span role="img" aria-label={name} className={className}>{content}</span>;
}
