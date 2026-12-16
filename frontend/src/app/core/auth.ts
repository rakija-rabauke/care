import {TranslationKey} from './i18n/translations';
import {Role} from './mock-data';
import {computed, inject, Injectable, signal} from '@angular/core';
import {HttpClient, HttpParams} from '@angular/common/http';
import {firstValueFrom} from 'rxjs';

export type UserRole = Role | 'organisation' | 'admin';

export interface AuthUser {
  id: number;
  email: string;
  role: UserRole;
  fullName: string;
  approved: boolean;
  /** Only for volunteers: district, types of help and times are saved */
  hasProfile?: boolean;
  phone?: string | null;
  familyContact?: { name: string; phone: string | null } | null;
}

const MAX_PASSWORD_BYTES = 72;

export function passwordError(password: string): TranslationKey | null {
  if (password.length < 8) return 'register.errPassword';
  return new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES ? 'register.errPasswordLong' : null;
}

export const isEmail = (value: string): boolean => /^\S+@\S+\.\S+$/.test(value.trim());

export interface RegisterInput {
  email: string;
  password: string;
  role: Role | 'organisation';
  fullName: string;
}

@Injectable({ providedIn: 'root' })
export class Auth {
  private readonly http = inject(HttpClient);
  private readonly currentUser = signal<AuthUser | null>(null);
  readonly user = this.currentUser.asReadonly();

  readonly isAdmin = computed(() => this.user()?.role === 'admin');
  readonly isOrganisation = computed(() => this.user()?.role === 'organisation');
  readonly approved = computed(() => this.user()?.approved ?? false);

  readonly home = computed(() => {
    if (!this.user()) return '/login';
    if (this.isAdmin()) return '/admin/users';
    if (this.isOrganisation()) return this.approved() ? '/manage/activities' : '/pending';
    return '/';
  });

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

  /** Also used to see the approval without a new login */
  async fetchMe(): Promise<void> {
    this.currentUser.set(await firstValueFrom(this.http.get<AuthUser>('/api/me')));
  }

  clear(): void {
    this.currentUser.set(null);
  }
}
