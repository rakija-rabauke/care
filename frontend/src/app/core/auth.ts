import {Role} from './mock-data';
import {inject, Injectable, signal} from '@angular/core';
import {HttpClient, HttpParams} from '@angular/common/http';
import {firstValueFrom} from 'rxjs';

export type UserRole = Role | 'organisation';

export interface AuthUser {
  id: number;
  email: string;
  role: UserRole;
  fullName: string;
}

export interface RegisterInput {
  email: string;
  password: string;
  role: Role;
  fullName: string;
}

@Injectable({ providedIn: 'root' })
export class Auth {
  private readonly http = inject(HttpClient);
  private readonly currentUser = signal<AuthUser | null>(null);
  readonly user = this.currentUser.asReadonly();

  async loadMe(): Promise<void> {
    try {
      await this.fetchMe();
    } catch {
      this.clear();
    }
  }

  async register(input: RegisterInput): Promise<void> {
    await firstValueFrom(this.http.post('/api/register', input));
  }

  async login(email: string, password: string): Promise<void> {
    const body = new HttpParams({ fromObject: { email, password } });
    await firstValueFrom(this.http.post('/api/login', body));
    await this.fetchMe();
  }

  async logout(): Promise<void> {
    await firstValueFrom(this.http.post('/api/logout', null));
    await this.loadMe();
  }

  private async fetchMe(): Promise<void> {
    this.currentUser.set(await firstValueFrom(this.http.get<AuthUser>('/api/me')));
  }

  clear(): void {
    this.currentUser.set(null);
  }
}
