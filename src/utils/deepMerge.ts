export function deepMerge<T extends Record<string, unknown>>(target: T, ...sources: Array<Partial<T> | undefined>): T {
  const result: Record<string, unknown> = { ...target };
  for (const source of sources) {
    if (!source) continue;
    for (const key of Object.keys(source)) {
      const value = (source as Record<string, unknown>)[key];
      const existing = result[key];
      if (
        value &&
        typeof value === 'object' &&
        !Array.isArray(value) &&
        existing &&
        typeof existing === 'object' &&
        !Array.isArray(existing)
      ) {
        result[key] = deepMerge(
          existing as Record<string, unknown>,
          value as Record<string, unknown>,
        );
      } else if (value !== undefined) {
        result[key] = value;
      }
    }
  }
  return result as T;
}
