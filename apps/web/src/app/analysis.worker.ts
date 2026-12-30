/// <reference lib="webworker" />
addEventListener(
  'message',
  ({ data }: { data: { count: number; seed: number; durationMs: number } }) => {
    const started = performance.now();
    const deadline = started + data.durationMs;
    let state = data.seed >>> 0;
    const random = () => (state = (state * 1664525 + 1013904223) >>> 0) / 4294967296;
    const result = {
      totalValue: 0,
      outOfStock: 0,
      lowStock: 0,
      byCategory: {} as Record<string, number>,
      byWarehouse: {} as Record<string, number>,
      topTen: [] as Array<{ sku: string; name: string; value: number }>,
    };

    for (let i = 0; i < data.count; i++) {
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
      if (i % 5000 === 0)
        postMessage({ type: 'progress', value: Math.round((i / data.count) * 5) });
    }

    let scenarioScore = 0;
    let cursor = 0;
    let lastProgress = 5;
    while (performance.now() < deadline) {
      for (let batch = 0; batch < 512; batch++) {
        const index = cursor++ % data.count;
        let risk = ((index * 2654435761 + data.seed) >>> 0) / 4294967296;
        for (let scenario = 0; scenario < 24; scenario++) {
          risk =
            Math.sin(risk * 1.000001 + scenario) * Math.cos(risk - scenario) +
            Math.log1p(Math.abs(risk));
        }
        scenarioScore += risk;
      }
      const progress = Math.min(
        99,
        Math.floor(((performance.now() - started) / data.durationMs) * 100),
      );
      if (progress > lastProgress) {
        lastProgress = progress;
        postMessage({ type: 'progress', value: progress });
      }
    }
    if (!Number.isFinite(scenarioScore))
      throw new Error('El cálculo produjo un resultado inválido');

    postMessage({ type: 'complete', result });
  },
);
