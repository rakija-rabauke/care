import { DestroyRef, DOCUMENT, effect, inject } from '@angular/core';

const INTERVAL_MS = 10_000;

export function poll<T>(key: () => T | null | undefined, load: (key: T) => void): void {
  const document = inject(DOCUMENT);
  let timer: ReturnType<typeof setInterval> | undefined;
  inject(DestroyRef).onDestroy(() => clearInterval(timer));
  effect(() => {
    const value = key();
    clearInterval(timer);
    if (value === null || value === undefined) return;
    load(value);
    timer = setInterval(() => {
      if (!document.hidden) load(value);
    }, INTERVAL_MS);
  });
}
