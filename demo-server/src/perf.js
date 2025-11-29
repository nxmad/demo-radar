import { performance } from 'node:perf_hooks';

const ENABLE_PERF_DEBUG = 1;

export const measure = async (log, fn) => {
  const start = performance.now();
  const result = await fn();
  const latency = performance.now() - start;

  if (ENABLE_PERF_DEBUG) {
    console.log(`${log} took ${latency.toFixed(2)} ms`);
  }
  
  return {
    result, latency,
  };
}
