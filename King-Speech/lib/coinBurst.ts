// Every coin credit (levels, Show Time, ads, Oscar's bonus, module rewards,
// purchases) raises a little burst of coins over whatever screen is open —
// GameContext.addCoins fires it, CoinRiseHost (in the root layout) draws it.
type Listener = (amount: number) => void;
const listeners = new Set<Listener>();

export function emitCoinBurst(amount: number) {
  if (!Number.isFinite(amount) || amount <= 0) return;
  listeners.forEach((l) => l(Math.floor(amount)));
}

export function onCoinBurst(l: Listener): () => void {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
