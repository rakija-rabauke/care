import { HttpErrorResponse, HttpEvent, HttpHandlerFn, HttpInterceptorFn, HttpParams, HttpRequest, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of, tap, throwError } from 'rxjs';
import { ActivityInput } from '../activities';
import { AdminUser } from '../admin';
import { AuthUser, RegisterInput } from '../auth';
import { CertificateInput } from '../certificates';
import { FaqInput } from '../faqs';
import { TrainingInput } from '../trainings';
import { FIRST_MOCK_ID, MockAccount, MockState, initialState } from './mock-state';

const STATE_KEY = 'care-mock-backend-2';
const SESSION_KEY = 'care-mock-session';

/** Addresses that only exist here until the backend has them */
const MOCKED = /^\/api\/(faqs|trainings|activities|support|organisation|admin\/support|admin\/activities)(\/|$)/;

interface Session {
  userId: number;
  /** Logged in with an example account, the real backend knows nothing about it */
  example: boolean;
}

class MockError {
  constructor(readonly status: number) {}
}

/**
 * Stand-in for functions the backend does not have yet: organisations, support chat, FAQs, training and activities.
 * Nothing here is secure, everything stays in this browser: the data in localStorage (shared by all tabs), the login of an example account in sessionStorage (one per tab).
 * All other accounts (also admins) use the real backend for registration, login, approval and blocking.
 *
 * When the backend offers these addresses (docs/backend-api.md), delete this folder and
 * remove `mockBackendInterceptor` from app.config.ts. Nothing else has to change.
 */
@Injectable({ providedIn: 'root' })
export class MockBackend {
  private state = this.read<MockState>(STATE_KEY, 'localStorage') ?? initialState();
  private session = this.read<Session>(SESSION_KEY, 'sessionStorage');

  handle(req: HttpRequest<unknown>, next: HttpHandlerFn): Observable<HttpEvent<unknown>> {
    // another tab may have changed the data
    this.state = this.read<MockState>(STATE_KEY, 'localStorage') ?? this.state;
    switch (req.url) {
      case '/api/login':
        return this.login(req, next);
      case '/api/me':
        return this.me(req, next);
      case '/api/logout':
        return this.logout(req, next);
      case '/api/register':
        return (req.body as RegisterInput).role === 'organisation'
          ? this.respond(req, () => this.registerOrganisation(req.body as RegisterInput))
          : next(req);
    }
    if (req.url.startsWith('/api/admin/users')) return this.users(req, next);
    return MOCKED.test(req.url) ? this.respond(req, () => this.route(req)) : next(req);
  }

  // ---------- accounts ----------

  private login(req: HttpRequest<unknown>, next: HttpHandlerFn): Observable<HttpEvent<unknown>> {
    const email = (req.body as HttpParams).get('email') ?? '';
    const account = this.accountByEmail(email);
    // Example accounts accept every password. All others need a real account.
    if (account && this.isExample(account)) {
      if (account.blocked) return this.respond(req, () => this.fail(423));
      return this.respond(req, () => this.setSession({ userId: account.id, example: true }));
    }
    return next(req).pipe(tap((e) => e instanceof HttpResponse && this.setSession(null)));
  }

  private me(req: HttpRequest<unknown>, next: HttpHandlerFn): Observable<HttpEvent<unknown>> {
    if (this.session?.example) return this.respond(req, () => this.toUser(this.current()));
    return next(req).pipe(
      map((event) => {
        if (!(event instanceof HttpResponse)) return event;
        const user = event.body as AuthUser;
        const known = this.state.accounts.find((a) => a.id === user.id);
        const account = {
          ...user,
          blocked: false,
          createdAt: known?.createdAt ?? new Date().toISOString(),
        };
        this.state.accounts = [...this.state.accounts.filter((a) => a.id !== user.id), account];
        this.save();
        this.setSession({ userId: user.id, example: false });
        return event;
      }),
    );
  }

  private logout(req: HttpRequest<unknown>, next: HttpHandlerFn): Observable<HttpEvent<unknown>> {
    const example = this.session?.example;
    if (!example) return next(req).pipe(tap((e) => e instanceof HttpResponse && this.setSession(null)));
    this.setSession(null);
    // also end a real session that may be left from before
    return next(req).pipe(catchError(() => of(new HttpResponse({ status: 200 }))));
  }

  private registerOrganisation(input: RegisterInput): AuthUser {
    if (this.accountByEmail(input.email)) this.fail(409);
    const account: MockAccount = {
      id: this.state.nextId++,
      email: input.email,
      role: 'organisation',
      fullName: input.fullName,
      createdAt: new Date().toISOString(),
      blocked: false,
      approved: false,
    };
    this.state.accounts.push(account);
    return this.toUser(account);
  }

  /** The list comes from the backend, the organisations from here */
  private users(req: HttpRequest<unknown>, next: HttpHandlerFn): Observable<HttpEvent<unknown>> {
    const [id, action] = req.url.split('/').slice(4);
    if (Number(id) >= FIRST_MOCK_ID) {
      return this.respond(req, () => {
        const account = this.account(Number(id));
        if (action === 'approval') account.approved = true;
        else account.blocked = req.method === 'PUT';
      });
    }
    if (id) return next(req);
    return next(req).pipe(
      map((event) => {
        if (!(event instanceof HttpResponse)) return event;
        const all = [...(event.body as AdminUser[]), ...this.state.accounts.filter((a) => a.id >= FIRST_MOCK_ID)]
          .sort((a, b) => a.fullName.localeCompare(b.fullName))
          .map((a) => ({ ...a, certificates: this.state.certificates.filter((c) => c.email === a.email) }));
        return event.clone({ body: all });
      }),
    );
  }

  // ---------- mocked addresses ----------

  private route(req: HttpRequest<unknown>): unknown {
    const [area, ...path] = req.url.replace('/api/', '').split('/');
    const call = `${req.method} ${area}`;
    if (call === 'GET faqs') return this.state.faqs;
    const me = this.current();
    switch (area) {
      case 'faqs':
        return this.edit(req.method, this.state.faqs, path[0], { ...(req.body as FaqInput), ...this.editedBy(me) });
      case 'trainings':
        if (req.method === 'GET') return this.state.trainings;
        return this.edit(req.method, this.state.trainings, path[0], { ...(req.body as TrainingInput), ...this.editedBy(me) });
      case 'activities':
        return this.upcomingActivities();
      case 'support':
        return this.support(req, me.id, false, path[0]);
      case 'organisation':
        return path[0] === 'certificates' ? this.certificates(req, me, path[1]) : this.ownActivities(req, me, path[1]);
      default:
        return this.admin(req, path);
    }
  }

  private admin(req: HttpRequest<unknown>, [area, id, action]: string[]): unknown {
    if (area === 'activities') return this.edit('DELETE', this.state.activities, id);
    return id ? this.support(req, Number(id), true, action) : this.supportConversations();
  }

  /** Chat between one user and the team, seen from one of the two sides */
  private support(req: HttpRequest<unknown>, userId: number, asTeam: boolean, action?: string): unknown {
    const messages = this.state.messages.filter((m) => m.userId === userId);
    if (req.method === 'GET') return messages;
    if (action === 'read') {
      for (const m of messages) if (m.fromTeam !== asTeam) m.read = true;
      return null;
    }
    const message = {
      id: this.state.nextId++,
      userId,
      fromTeam: asTeam,
      text: (req.body as { text: string }).text,
      sentAt: new Date().toISOString(),
      read: false,
    };
    this.state.messages.push(message);
    return message;
  }

  private supportConversations(): unknown {
    return this.state.accounts
      .flatMap((a) => {
        const messages = this.state.messages.filter((m) => m.userId === a.id);
        const last = messages.at(-1);
        if (!last) return [];
        return {
          userId: a.id,
          fullName: a.fullName,
          role: a.role,
          blocked: a.blocked,
          lastText: last.text,
          lastAt: last.sentAt,
          unread: messages.filter((m) => !m.fromTeam && !m.read).length,
        };
      })
      .sort((a, b) => b.lastAt.localeCompare(a.lastAt));
  }

  private upcomingActivities(): unknown {
    const visible = new Set(this.state.accounts.filter((a) => a.approved && !a.blocked).map((a) => a.id));
    return this.state.activities
      .filter((a) => visible.has(a.organisationId) && new Date(`${a.date}T${a.end}`) > new Date())
      .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  }

  private ownActivities(req: HttpRequest<unknown>, me: MockAccount, id?: string): unknown {
    const own = this.state.activities.filter((a) => a.organisationId === me.id);
    if (req.method === 'GET') return own.sort((a, b) => (b.date + b.start).localeCompare(a.date + a.start));
    if (id && !own.some((a) => a.id === Number(id))) this.fail(404);
    const input = { ...(req.body as ActivityInput), organisationId: me.id, organisation: me.fullName };
    return this.edit(req.method, this.state.activities, id, input);
  }

  private certificates(req: HttpRequest<unknown>, me: MockAccount, id?: string): unknown {
    const own = this.state.certificates.filter((c) => c.organisationId === me.id);
    if (req.method === 'GET') return own;
    if (req.method === 'DELETE') {
      if (!own.some((c) => c.id === Number(id))) this.fail(404);
      return this.edit('DELETE', this.state.certificates, id);
    }
    const input = req.body as CertificateInput;
    const volunteer = this.accountByEmail(input.email);
    if (volunteer?.role !== 'volunteer') return this.fail(404);
    return this.edit('POST', this.state.certificates, undefined, {
      ...input,
      email: volunteer.email,
      volunteer: volunteer.fullName,
      organisation: me.fullName,
      organisationId: me.id,
    });
  }

  /** Adds, changes or deletes an entry of a list */
  private edit<T extends { id: number }>(method: string, list: T[], id?: string, input?: Omit<T, 'id'>): T | null {
    if (method === 'POST') {
      const item = { ...input, id: this.state.nextId++ } as T;
      list.push(item);
      return item;
    }
    const index = list.findIndex((i) => i.id === Number(id));
    if (index < 0) return this.fail(404);
    if (method === 'DELETE') {
      list.splice(index, 1);
      return null;
    }
    return (list[index] = { ...input, id: Number(id) } as T);
  }

  // ---------- helpers ----------

  private editedBy(me: MockAccount): { updatedBy: string; updatedAt: string } {
    return { updatedBy: me.fullName, updatedAt: new Date().toISOString() };
  }

  /** Logged-in user. Somebody who was blocked in the meantime is logged out. */
  private current(): MockAccount {
    const account = this.state.accounts.find((a) => a.id === this.session?.userId);
    if (account && !account.blocked) return account;
    this.setSession(null);
    return this.fail(401);
  }

  private account(id: number): MockAccount {
    return this.state.accounts.find((a) => a.id === id) ?? this.fail(404);
  }

  private accountByEmail(email: string): MockAccount | undefined {
    return this.state.accounts.find((a) => a.email.toLowerCase() === email.trim().toLowerCase());
  }

  private isExample(account: MockAccount): boolean {
    return account.id >= FIRST_MOCK_ID && account.role === 'organisation';
  }

  private toUser({ id, email, role, fullName, approved }: MockAccount): AuthUser {
    return { id, email, role, fullName, approved };
  }

  private fail(status: number): never {
    throw new MockError(status);
  }

  private error(req: HttpRequest<unknown>, status: number): HttpErrorResponse {
    return new HttpErrorResponse({ status, url: req.url });
  }

  private respond(req: HttpRequest<unknown>, action: () => unknown): Observable<HttpEvent<unknown>> {
    try {
      const body = structuredClone(action() ?? null);
      if (req.method !== 'GET') this.save();
      return of(new HttpResponse({ status: 200, url: req.url, body }));
    } catch (e) {
      if (!(e instanceof MockError)) throw e;
      return throwError(() => this.error(req, e.status));
    }
  }

  private setSession(session: Session | null): void {
    this.session = session;
    try {
      if (session) sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      else sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // storage not available: only until the next reload
    }
  }

  private save(): void {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(this.state));
    } catch {
      // storage not available: only until the next reload
    }
  }

  private read<T>(key: string, storage: 'localStorage' | 'sessionStorage'): T | null {
    try {
      return JSON.parse(window[storage].getItem(key) ?? 'null') as T | null;
    } catch {
      return null;
    }
  }
}

export const mockBackendInterceptor: HttpInterceptorFn = (req, next) => inject(MockBackend).handle(req, next);
