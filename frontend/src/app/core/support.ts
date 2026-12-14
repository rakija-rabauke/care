import { HttpClient } from '@angular/common/http';
import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Auth, UserRole } from './auth';
import { poll } from './polling';

export interface SupportMessage {
  id: number;
  fromTeam: boolean;
  text: string;
  sentAt: string;
  read: boolean;
}

export const CAN_CHAT: UserRole[] = ['relative', 'volunteer', 'organisation'];

@Injectable({ providedIn: 'root' })
export class Support {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(Auth);

  readonly messages = signal<SupportMessage[]>([]);
  readonly unread = computed(() => this.messages().filter((m) => m.fromTeam && !m.read).length);

  private readonly userId = computed(() => {
    const user = this.auth.user();
    return user && CAN_CHAT.includes(user.role) ? user.id : null;
  });

  constructor() {
    effect(() => {
      this.userId();
      untracked(() => this.messages.set([]));
    });
    poll(this.userId, (id) => void this.load(id));
  }

  async send(text: string): Promise<void> {
    const sent = await firstValueFrom(this.http.post<SupportMessage>('/api/support', { text }));
    this.messages.update((list) => [...list.filter((m) => m.id !== sent.id), sent]);
  }

  async markRead(): Promise<void> {
    this.messages.update((list) => list.map((m) => (m.fromTeam ? { ...m, read: true } : m)));
    try {
      await firstValueFrom(this.http.post('/api/support/read', null));
    } catch {
      // stays unread on the server and is marked again with the next load
    }
  }

  private async load(userId: number): Promise<void> {
    try {
      const messages = await firstValueFrom(this.http.get<SupportMessage[]>('/api/support'));
      if (userId === this.userId()) this.messages.set(messages);
    } catch {
      // keep the last state, the next poll tries again
    }
  }
}
