const base = import.meta.env?.BASE_URL ?? '/';
const worker = (import.meta.env?.VITE_WORKER_ORIGIN ?? '').replace(/\/$/, '');

export const apiUrl = path => worker + path;
export const assetUrl = path => path?.startsWith('/') && !path.startsWith('//')
  ? base + path.slice(1)
  : path;
