function range(first: number, last: number) {
  return Array.from({ length: last - first + 1 }, (_, index) => first + index);
}

function permutation(prefix: readonly number[]) {
  return [...prefix, ...range(1, 54).filter((number) => !prefix.includes(number))];
}

export const layouts = {
  A: { id: 1, cells: range(1, 16) },
  B: { id: 2, cells: [...range(1, 14), 17, 16] },
  C: { id: 3, cells: [...range(1, 13), 18, 19, 16] },
} as const;

export const interactiveRound = {
  tables: [layouts.A, layouts.B],
  regular: permutation([...range(1, 15), 17, 16]),
  tiebreak: permutation([8, 42]),
  expected: {
    draws: 17,
    finishers: [1, 2],
    tiebreak: [{ tableId: 1, cardNumber: 8 }, { tableId: 2, cardNumber: 42 }],
    winnerId: 2,
  },
};

export const reloadRound = {
  tables: interactiveRound.tables,
  regular: permutation(range(20, 39)),
  expected: { drawn: 20, remaining: 34, recent: [37, 38, 39], next: 1 },
};

export const comparison = {
  tables: [layouts.A, layouts.B, layouts.C],
  rounds: [
    {
      regular: permutation([...range(1, 15), ...range(20, 43), 16]),
      tiebreak: permutation([]),
      expected: { draws: 40, finishers: [1], tiebreak: [], winnerId: 1 },
    },
    {
      regular: permutation([...range(1, 15), 17, ...range(20, 46), 16]),
      tiebreak: permutation([8, 42]),
      expected: { ...interactiveRound.expected, draws: 44 },
    },
    {
      regular: permutation([...range(1, 15), ...range(17, 19), ...range(20, 48), 16]),
      tiebreak: permutation([8, 42, 54]),
      expected: {
        draws: 48,
        finishers: [1, 2, 3],
        tiebreak: [...interactiveRound.expected.tiebreak, { tableId: 3, cardNumber: 54 }],
        winnerId: 3,
      },
    },
  ],
  expected: {
    completionCounts: { one: 1, two: 1, threeOrMore: 1 },
    regularDraws: { min: 40, sum: 132, mean: 44, max: 48 },
    tableTotals: [
      { tableId: 1, appearances: 3, wins: 1, ties: 2 },
      { tableId: 2, appearances: 3, wins: 1, ties: 2 },
      { tableId: 3, appearances: 3, wins: 1, ties: 1 },
    ],
    pairTotals: [
      { lowerId: 1, higherId: 2, count: 2, shared: [...range(1, 14), 16] },
      { lowerId: 1, higherId: 3, count: 1, shared: [...range(1, 13), 16] },
      { lowerId: 2, higherId: 3, count: 1, shared: [...range(1, 13), 16] },
    ],
  },
};
