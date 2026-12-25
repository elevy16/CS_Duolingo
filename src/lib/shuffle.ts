/** Deterministic seeded shuffle: stable per attempt, no position bias. */
export function seedFrom(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function seededShuffle<T>(items: readonly T[], seedText: string): T[] {
  const out = [...items];
  let state = seedFrom(seedText) || 1;
  const rand = () => { state ^= state << 13; state ^= state >>> 17; state ^= state << 5; state >>>= 0; return state / 4294967296; };
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
export interface ShuffledQuestion { choices: string[]; answer: number }
export function shuffleChoices(choices: string[], answer: number, seedText: string): ShuffledQuestion {
  const order = seededShuffle(choices.map((_, i) => i), seedText);
  return { choices: order.map((i) => choices[i]), answer: order.indexOf(answer) };
}
