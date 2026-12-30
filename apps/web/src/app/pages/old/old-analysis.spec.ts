import { calculateAnalysis } from './old-analysis';

describe('calculateAnalysis', () => {
  it('returns a deterministic bounded top ten', () => {
    const first = calculateAnalysis(20, 42, 1);
    const second = calculateAnalysis(20, 42, 1);

    expect(first).toEqual(second);
    expect(first.topTen).toHaveLength(10);
    expect(first.topTen).toEqual([...first.topTen].sort((a, b) => b.value - a.value));
  });
});
