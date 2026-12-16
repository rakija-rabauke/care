import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Auth, UserRole } from './auth';
import { Certificate } from './certificates';
import { poll } from './polling';
import { SupportMessage } from './support';

export interface AdminUser {
  id: number;
  email: string;
  role: UserRole;
  fullName: string;
  createdAt: string;
  blocked: boolean;
  approved: boolean;
  certificates: Certificate[];
  /** Only for volunteers, null until they have filled in their profile */
  district?: string | null;
  about?: string | null;
}

export interface SupportConversation {
  userId: number;
  fullName: string;
  role: UserRole;
  blocked: boolean;
  lastText: string;
  lastAt: string;
  unread: number;
}

@Injectable({ providedIn: 'root' })
export class Admin {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(Auth);

  readonly users = signal<AdminUser[] | null>(null);
  readonly conversations = signal<SupportConversation[]>([]);
  readonly unread = computed(() => this.conversations().reduce((sum, c) => sum + c.unread, 0));

  constructor() {
    poll(
      () => (this.auth.isAdmin() ? this.auth.user()!.id : null),
      () => void this.loadConversations(),
    );
  }

  async loadUsers(): Promise<void> {
    this.users.set(await firstValueFrom(this.http.get<AdminUser[]>('/api/admin/users')));
  }

  async setBlocked(id: number, blocked: boolean): Promise<void> {
    const url = `/api/admin/users/${id}/block`;
    await firstValueFrom(blocked ? this.http.put(url, null) : this.http.delete(url));
    this.users.update((list) => list?.map((u) => (u.id === id ? { ...u, blocked } : u)) ?? null);
  }

  /** Only works for blocked accounts */
  async delete(id: number): Promise<void> {
    await firstValueFrom(this.http.delete(`/api/admin/users/${id}`));
    this.users.update((list) => list?.filter((u) => u.id !== id) ?? null);
    this.conversations.update((list) => list.filter((c) => c.userId !== id));
  }

  async approve(id: number): Promise<void> {
    await firstValueFrom(this.http.put(`/api/admin/users/${id}/approval`, null));
    this.users.update((list) => list?.map((u) => (u.id === id ? { ...u, approved: true } : u)) ?? null);
  }

  async loadConversations(): Promise<void> {
    try {
      this.conversations.set(await firstValueFrom(this.http.get<SupportConversation[]>('/api/admin/support')));
    } catch {
      // keep the last state, the next poll tries again
    }
  }

  thread(userId: number): Promise<SupportMessage[]> {
    return firstValueFrom(this.http.get<SupportMessage[]>(`/api/admin/support/${userId}`));
  }

  async send(userId: number, text: string): Promise<SupportMessage> {
    const sent = await firstValueFrom(this.http.post<SupportMessage>(`/api/admin/support/${userId}`, { text }));
    void this.loadConversations();
    return sent;
  }

  async markRead(userId: number): Promise<void> {
    await firstValueFrom(this.http.post(`/api/admin/support/${userId}/read`, null));
    this.conversations.update((list) => list.map((c) => (c.userId === userId ? { ...c, unread: 0 } : c)));
  }
}
