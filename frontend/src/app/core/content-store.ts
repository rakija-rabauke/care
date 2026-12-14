import { HttpClient } from '@angular/common/http';
import { inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

/** List of entries from the backend that can be added, changed and deleted under the same address */
export abstract class ContentStore<Input, Item extends Input & { id: number }> {
  protected readonly http = inject(HttpClient);

  /** null = not loaded yet */
  readonly items = signal<Item[] | null>(null);
  readonly failed = signal(false);

  protected constructor(private readonly url: string) {}

  async load(): Promise<void> {
    this.failed.set(false);
    try {
      this.items.set(await firstValueFrom(this.http.get<Item[]>(this.url)));
    } catch {
      this.failed.set(true);
    }
  }

  async save(id: number | null, input: Input): Promise<void> {
    const saved = await firstValueFrom(
      id === null ? this.http.post<Item>(this.url, input) : this.http.put<Item>(`${this.url}/${id}`, input),
    );
    this.items.update((list) =>
      id === null ? [...(list ?? []), saved] : (list?.map((i) => (i.id === id ? saved : i)) ?? null),
    );
  }

  async remove(id: number): Promise<void> {
    await firstValueFrom(this.http.delete(`${this.url}/${id}`));
    this.forget(id);
  }

  protected forget(id: number): void {
    this.items.update((list) => list?.filter((i) => i.id !== id) ?? null);
  }
}

/** Last editor of an entry, null for texts from the start of the platform */
export interface Edited {
  id: number;
  updatedBy: string | null;
  updatedAt: string | null;
}
