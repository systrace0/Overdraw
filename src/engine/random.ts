/** State of one random stream. Plain data, so it can be saved as JSON. */
export type RandomState = readonly [a: number, b: number, c: number, counter: number];

export type RandomStreamName = "playerDeck" | "dealerDeck" | "shop" | "tableRules";

/** One independent stream per purpose, so using one never changes what the others produce. */
export type RandomStreams = Readonly<Record<RandomStreamName, RandomState>>;

const UINT32_RANGE = 2 ** 32;
const WARM_UP_ROUNDS = 15;

export function createRandomStreams(seed: string): RandomStreams {
  return {
    playerDeck: createRandomState(`playerDeck:${seed}`),
    dealerDeck: createRandomState(`dealerDeck:${seed}`),
    shop: createRandomState(`shop:${seed}`),
    tableRules: createRandomState(`tableRules:${seed}`),
  };
}

/** Returns an integer from 0 to `bound - 1`, each equally likely. */
export function randomInt(
  random: RandomState,
  bound: number,
): { value: number; random: RandomState } {
  if (!Number.isInteger(bound) || bound < 1 || bound > UINT32_RANGE) {
    throw new RangeError(`bound must be an integer from 1 to 2^32, got ${bound}`);
  }
  // Values past the last full multiple of `bound` would favor small results, so roll again.
  const limit = UINT32_RANGE - (UINT32_RANGE % bound);
  let roll = nextUint32(random);
  while (roll.value >= limit) {
    roll = nextUint32(roll.random);
  }
  return { value: roll.value % bound, random: roll.random };
}

/** Fisher-Yates shuffle. Returns a new array and leaves the input alone. */
export function shuffle<T>(
  items: readonly T[],
  random: RandomState,
): { items: T[]; random: RandomState } {
  const shuffled = [...items];
  let current = random;
  for (let i = shuffled.length - 1; i > 0; i--) {
    const roll = randomInt(current, i + 1);
    current = roll.random;
    // Both indexes are always inside the array.
    const picked = shuffled[roll.value] as T;
    shuffled[roll.value] = shuffled[i] as T;
    shuffled[i] = picked;
  }
  return { items: shuffled, random: current };
}

/** Hashes text into a start state with xmur3 (public domain, based on MurmurHash3). */
function createRandomState(text: string): RandomState {
  let hash = 1779033703 ^ text.length;
  for (let i = 0; i < text.length; i++) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 3432918353);
    hash = (hash << 13) | (hash >>> 19);
  }
  const nextWord = () => {
    hash = Math.imul(hash ^ (hash >>> 16), 2246822507);
    hash = Math.imul(hash ^ (hash >>> 13), 3266489909);
    hash ^= hash >>> 16;
    return hash >>> 0;
  };

  let random: RandomState = [nextWord(), nextWord(), nextWord(), nextWord()];
  for (let i = 0; i < WARM_UP_ROUNDS; i++) {
    random = nextUint32(random).random;
  }
  return random;
}

/** One step of sfc32 by Chris Doty-Humphrey (PractRand, public domain). */
function nextUint32([a, b, c, counter]: RandomState): { value: number; random: RandomState } {
  const value = (a + b + counter) >>> 0;
  const rotatedC = (c << 21) | (c >>> 11);
  return {
    value,
    random: [
      (b ^ (b >>> 9)) >>> 0,
      (c + (c << 3)) >>> 0,
      (rotatedC + value) >>> 0,
      (counter + 1) >>> 0,
    ],
  };
}
