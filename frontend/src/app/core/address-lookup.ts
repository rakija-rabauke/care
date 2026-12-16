import { Injectable, inject, signal } from '@angular/core';

export interface FoundAddress {
  label: string;
  district: string;
}

interface NominatimHit {
  address?: Record<string, string>;
}

const URL = 'https://nominatim.openstreetmap.org/search';

@Injectable({ providedIn: 'root' })
export class AddressLookup {
  async find(address: string, signal?: AbortSignal): Promise<FoundAddress | null> {
    const params = new URLSearchParams({ format: 'jsonv2', addressdetails: '1', limit: '1', countrycodes: 'at', q: address });
    const response = await fetch(`${URL}?${params}`, { signal, headers: { 'Accept-Language': 'de' } });
    if (!response.ok) throw new Error(`lookup failed: ${response.status}`);
    const hits = (await response.json()) as NominatimHit[];
    const a = hits[0]?.address;
    return a ? toFound(a) : null;
  }
}

function toFound(a: Record<string, string>): FoundAddress {
  const town = a['city'] ?? a['town'] ?? a['village'] ?? a['municipality'] ?? '';
  const part = a['city_district'] ?? a['suburb'] ?? a['borough'] ?? a['quarter'] ?? '';
  const street = [a['road'] ?? a['pedestrian'] ?? '', a['house_number'] ?? ''].join(' ').trim();
  const place = [a['postcode'] ?? '', town].join(' ').trim();
  return {
    label: [street, place].filter(Boolean).join(', '),
    district: part && part !== town ? `${town}-${stripTown(part, town)}` : town,
  };
}

function stripTown(part: string, town: string): string {
  return part.startsWith(`${town}-`) ? part.slice(town.length + 1) : part;
}

export class AddressCheck {
  private readonly lookup = inject(AddressLookup);
  private controller: AbortController | null = null;
  private checked = '';
  private running: Promise<void> = Promise.resolve();

  readonly state = signal<'idle' | 'searching' | 'found' | 'notFound'>('idle');
  readonly found = signal<FoundAddress | null>(null);

  constructor(private readonly onFound: (found: FoundAddress) => void) {}

  check(address: string): Promise<void> {
    const text = address.trim();
    if (text === this.checked) return this.running;
    this.checked = text;
    this.controller?.abort();
    this.found.set(null);
    if (!text) {
      this.state.set('idle');
      return (this.running = Promise.resolve());
    }
    return (this.running = this.search(text));
  }

  reset(): void {
    this.controller?.abort();
    this.checked = '';
    this.running = Promise.resolve();
    this.found.set(null);
    this.state.set('idle');
  }

  private async search(text: string): Promise<void> {
    const controller = (this.controller = new AbortController());
    this.state.set('searching');
    try {
      const found = await this.lookup.find(text, controller.signal);
      if (controller.signal.aborted) return;
      this.found.set(found);
      this.state.set(found ? 'found' : 'notFound');
      if (found) this.onFound(found);
    } catch {
      if (!controller.signal.aborted) this.state.set('idle');
    }
  }
}
