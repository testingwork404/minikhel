export type AdPlacement = 'top-banner' | 'sidebar' | 'below-game' | 'game-over-modal';

const client = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID?.trim();
export const adClient = client && /^ca-pub-\d{16}$/.test(client) ? client : undefined;

const slots: Record<AdPlacement, string | undefined> = {
  'top-banner': process.env.NEXT_PUBLIC_ADSENSE_SLOT_TOP_BANNER,
  sidebar: process.env.NEXT_PUBLIC_ADSENSE_SLOT_SIDEBAR,
  'below-game': process.env.NEXT_PUBLIC_ADSENSE_SLOT_BELOW_GAME,
  'game-over-modal': process.env.NEXT_PUBLIC_ADSENSE_SLOT_GAME_OVER,
};

export function adUnit(placement: AdPlacement, slotId = slots[placement]) {
  const id = slotId?.trim();
  return adClient && id && /^\d+$/.test(id) ? {client: adClient, id} : undefined;
}
