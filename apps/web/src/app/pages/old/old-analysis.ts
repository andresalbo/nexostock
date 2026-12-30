import type { AnalysisResult } from '@nexostock/api-contract';

export function calculateAnalysis(
  count: number,
  seed: number,
  durationMs = 60000,
  onProgress?: (value: number) => void,
): AnalysisResult {
  const started = performance.now();
  const deadline = started + durationMs;
  let state = seed >>> 0;
  const random = () => (state = (state * 1664525 + 1013904223) >>> 0) / 4294967296;
  const result: AnalysisResult = {
    totalValue: 0,
    outOfStock: 0,
    lowStock: 0,
    byCategory: {},
    byWarehouse: {},
    topTen: [],
  };

  for (let i = 0; i < count; i++) {
    const stock = Math.floor(random() * 501);
    const price = 5 + random() * 4995;
    const category = `Categoría ${1 + Math.floor(random() * 5)}`;
    const warehouse = `Depósito ${1 + Math.floor(random() * 3)}`;
    const value = stock * price;
    result.totalValue += value;
    if (stock === 0) result.outOfStock++;
    if (stock < 10) result.lowStock++;
    result.byCategory[category] = (result.byCategory[category] ?? 0) + value;
    result.byWarehouse[warehouse] = (result.byWarehouse[warehouse] ?? 0) + value;
    result.topTen.push({
      sku: `NX-${String(i + 1).padStart(7, '0')}`,
      name: `Producto sintético ${i + 1}`,
      value,
    });
    result.topTen.sort((a, b) => b.value - a.value);
    result.topTen.length = Math.min(10, result.topTen.length);
    if (i % 5000 === 0) onProgress?.(Math.round((i / count) * 5));
  }

  let scenarioScore = 0;
  let cursor = 0;
  let lastProgress = 5;
  while (performance.now() < deadline) {
    for (let batch = 0; batch < 512; batch++) {
      const index = cursor++ % count;
      let risk = ((index * 2654435761 + seed) >>> 0) / 4294967296;
      for (let scenario = 0; scenario < 24; scenario++) {
        risk =
          Math.sin(risk * 1.000001 + scenario) * Math.cos(risk - scenario) +
          Math.log1p(Math.abs(risk));
      }
      scenarioScore += risk;
    }
    const progress = Math.min(99, Math.floor(((performance.now() - started) / durationMs) * 100));
    if (progress > lastProgress) {
      lastProgress = progress;
      onProgress?.(progress);
    }
  }
  if (!Number.isFinite(scenarioScore)) throw new Error('El cálculo produjo un resultado inválido');

  return result;
}
