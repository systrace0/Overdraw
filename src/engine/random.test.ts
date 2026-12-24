import { describe, expect, it } from "vitest";
import { createRandomStreams, randomInt, shuffle, type RandomState } from "./random";

function rollMany(start: RandomState, count: number, bound = 1000) {
  const values: number[] = [];
  let random = start;
  for (let i = 0; i < count; i++) {
    const roll = randomInt(random, bound);
    values.push(roll.value);
    random = roll.random;
  }
  return { values, random };
}

describe("createRandomStreams", () => {
  it("gives the same results for the same seed", () => {
    const first = rollMany(createRandomStreams("seed").shop, 50);
    const second = rollMany(createRandomStreams("seed").shop, 50);
    expect(second).toEqual(first);
  });

  // From a separate implementation of xmur3 and sfc32. If these change, every seed, saved run and
  // replay changes too. This also covers the largest valid bound.
  it.each([
    { seed: "seed", expected: [1645071926, 1561809553, 2167987762, 3659100947] },
    { seed: "", expected: [2744218299, 1508118149, 114038413, 3369807767] },
  ])('keeps the known sequence of seed "$seed"', ({ seed, expected }) => {
    expect(rollMany(createRandomStreams(seed).shop, 4, 2 ** 32).values).toEqual(expected);
  });

  it("gives different results for different seeds", () => {
    const seeds = ["", "a", "b", "seed-1", "seed-2"];
    const sequences = seeds.map((seed) => rollMany(createRandomStreams(seed).shop, 10).values);
    expect(new Set(sequences.map(String)).size).toBe(seeds.length);
  });

  it("gives every stream of a seed its own sequence", () => {
    const sequences = Object.values(createRandomStreams("seed")).map(
      (random) => rollMany(random, 10).values,
    );
    expect(sequences).toHaveLength(4);
    expect(new Set(sequences.map(String)).size).toBe(4);
  });

  it("does not change the other streams when one is used", () => {
    const untouched = createRandomStreams("seed");
    const before = createRandomStreams("seed");
    const after = { ...before, shop: rollMany(before.shop, 100).random };
    expect(after.shop).not.toEqual(untouched.shop);
    for (const name of ["playerDeck", "dealerDeck", "tableRules"] as const) {
      expect(rollMany(after[name], 20)).toEqual(rollMany(untouched[name], 20));
    }
  });

  it("continues the same sequence after a JSON round trip", () => {
    const { random } = rollMany(createRandomStreams("seed").playerDeck, 25);
    const restored = JSON.parse(JSON.stringify(random)) as RandomState;
    expect(rollMany(restored, 25)).toEqual(rollMany(random, 25));
  });
});

describe("randomInt", () => {
  it("returns every value below the bound about equally often", () => {
    const { values } = rollMany(createRandomStreams("seed").shop, 13_000, 13);
    const counts = Array.from({ length: 13 }, (_, n) => values.filter((v) => v === n).length);
    expect(counts.reduce((sum, count) => sum + count, 0)).toBe(13_000);
    // Expected 1000 each. 150 is almost five standard deviations.
    for (const count of counts) {
      expect(Math.abs(count - 1000)).toBeLessThan(150);
    }
  });

  it("does not favor small values when the bound does not divide 2^32", () => {
    // A plain modulo would put half of the results in the lowest third.
    const bound = 3 * 2 ** 30;
    const { values } = rollMany(createRandomStreams("seed").shop, 10_000, bound);
    const lowerThird = values.filter((value) => value < 2 ** 30).length;
    expect(Math.abs(lowerThird / 10_000 - 1 / 3)).toBeLessThan(0.03);
  });

  it("returns 0 for a bound of 1", () => {
    expect(randomInt(createRandomStreams("seed").shop, 1).value).toBe(0);
  });

  it.each([0, -1, 1.5, NaN, 2 ** 32 + 1])("rejects the invalid bound %s", (bound) => {
    expect(() => randomInt(createRandomStreams("seed").shop, bound)).toThrow(RangeError);
  });
});

describe("shuffle", () => {
  const items = Array.from({ length: 52 }, (_, i) => i);
  const random = createRandomStreams("seed").playerDeck;

  it("keeps every item exactly once, in a new order", () => {
    const shuffled = shuffle(items, random).items;
    expect(shuffled).not.toEqual(items);
    expect([...shuffled].sort((a, b) => a - b)).toEqual(items);
  });

  it("leaves its input alone", () => {
    const input = [...items];
    const inputRandom: RandomState = [...random];
    shuffle(input, inputRandom);
    expect(input).toEqual(items);
    expect(inputRandom).toEqual(random);
  });

  it("produces every order of three items about equally often", () => {
    const counts = new Map<string, number>();
    let current = random;
    for (let i = 0; i < 6000; i++) {
      const result = shuffle(["a", "b", "c"], current);
      current = result.random;
      const order = result.items.join("");
      counts.set(order, (counts.get(order) ?? 0) + 1);
    }
    expect(counts.size).toBe(6);
    // Expected 1000 each. 150 is about five standard deviations.
    for (const count of counts.values()) {
      expect(Math.abs(count - 1000)).toBeLessThan(150);
    }
  });

  it("handles an empty list", () => {
    expect(shuffle([], random).items).toEqual([]);
  });
});
