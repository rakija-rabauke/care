import { HttpErrorResponse, HttpEvent, HttpHandlerFn, HttpInterceptorFn, HttpRequest, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, of, throwError } from 'rxjs';
import { ActivityInput } from '../activities';
import { AdminUser } from '../admin';
import { Auth, AuthUser } from '../auth';
import { CertificateInput } from '../certificates';
import { FaqInput } from '../faqs';
import { TrainingInput } from '../trainings';
import { MockAccount, MockState, initialState } from './mock-state';

const STATE_KEY = 'care-mock-backend-2';

/** Addresses that only exist here until the backend has them */
const MOCKED = /^\/api\/(faqs|trainings|activities|organisation|admin\/activities)(\/|$)/;

class MockError {
  constructor(readonly status: number) {}
}

/**
 * Stand-in for functions the backend does not have yet: functions of organisations, FAQs, training
 * and activities. Nothing here is secure, everything stays in this browser (localStorage, shared by all tabs).
 * All accounts are in the real backend, which also does the login, approval, blocking and chats.
 *
 * When the backend offers these addresses (docs/backend-api.md), delete this folder and
 * remove `mockBackendInterceptor` from app.config.ts. Nothing else has to change.
 */
@Injectable({ providedIn: 'root' })
export class MockBackend {
  private readonly auth = inject(Auth);
  private state = this.read() ?? initialState();

  handle(req: HttpRequest<unknown>, next: HttpHandlerFn): Observable<HttpEvent<unknown>> {
    // another tab may have changed the data
    this.state = this.read() ?? this.state;
    if (req.url === '/api/me') return this.me(req, next);
    if (req.url.startsWith('/api/admin/users')) return this.users(req, next);
    return MOCKED.test(req.url) ? this.respond(req, () => this.route(req)) : next(req);
  }

  // ---------- accounts ----------

  private me(req: HttpRequest<unknown>, next: HttpHandlerFn): Observable<HttpEvent<unknown>> {
    return next(req).pipe(
      map((event) => {
        if (event instanceof HttpResponse) this.remember([{ ...(event.body as AuthUser), blocked: false }]);
        return event;
      }),
    );
  }

  /** Everything comes from the backend, only the certificates are added */
  private users(req: HttpRequest<unknown>, next: HttpHandlerFn): Observable<HttpEvent<unknown>> {
    const [id, action] = req.url.split('/').slice(4);
    return next(req).pipe(
      map((event) => {
        if (!(event instanceof HttpResponse)) return event;
        if (id) {
          const account = this.state.accounts.find((a) => a.id === Number(id));
          if (account && action === 'approval') account.approved = true;
          if (account && action === 'block') account.blocked = req.method === 'PUT';
          if (account && !action) this.forget(account);
          this.save();
          return event;
        }
        const users = event.body as AdminUser[];
        this.remember(users);
        return event.clone({
          body: users.map((u) => ({ ...u, certificates: this.state.certificates.filter((c) => c.email.toLowerCase() === u.email.toLowerCase()) })),
        });
      }),
    );
  }

  /**
   * Activities and certificates need the accounts of the backend. The e-mail address decides who is who:
   * the example data does not know the id in the database, and a new database gives new ids.
   */
  private remember(users: MockAccount[]): void {
    const newIds = new Map<number, number>();
    for (const u of users) {
      const known = this.accountByEmail(u.email);
      if (known) newIds.set(known.id, u.id);
    }
    for (const entry of [...this.state.activities, ...this.state.certificates]) {
      entry.organisationId = newIds.get(entry.organisationId) ?? entry.organisationId;
    }
    const ids = new Set(users.map((u) => u.id));
    this.state.accounts = [
      ...this.state.accounts.filter((a) => !ids.has(a.id) && !newIds.has(a.id)),
      ...users.map(({ id, email, role, fullName, approved, blocked }) => ({ id, email, role, fullName, approved, blocked })),
    ];
    this.save();
  }

  /** Also the entries, so that a new account with the same e-mail address does not get them */
  private forget(account: MockAccount): void {
    this.state.accounts = this.state.accounts.filter((a) => a !== account);
    this.state.activities = this.state.activities.filter((a) => a.organisationId !== account.id);
    this.state.certificates = this.state.certificates.filter((c) => c.email.toLowerCase() !== account.email.toLowerCase());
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
      case 'organisation':
        return path[0] === 'certificates' ? this.certificates(req, me, path[1]) : this.ownActivities(req, me, path[1]);
      default:
        return this.admin(req, path);
    }
  }

  private admin(req: HttpRequest<unknown>, [area, id]: string[]): unknown {
    if (area === 'activities') return this.edit('DELETE', this.state.activities, id);
    return this.fail(404);
  }

  private upcomingActivities(): unknown {
    const visible = new Set(this.state.accounts.filter((a) => a.approved && !a.blocked).map((a) => a.id));
    return this.state.activities
      .filter((a) => visible.has(a.organisationId) && new Date(`${a.date}T${a.end}`) > new Date())
      .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  }

  private ownActivities(req: HttpRequest<unknown>, me: AuthUser, id?: string): unknown {
    const own = this.state.activities.filter((a) => a.organisationId === me.id);
    if (req.method === 'GET') return own.sort((a, b) => (b.date + b.start).localeCompare(a.date + a.start));
    if (id && !own.some((a) => a.id === Number(id))) this.fail(404);
    const input = { ...(req.body as ActivityInput), organisationId: me.id, organisation: me.fullName };
    return this.edit(req.method, this.state.activities, id, input);
  }

  private certificates(req: HttpRequest<unknown>, me: AuthUser, id?: string): unknown {
    const own = this.state.certificates.filter((c) => c.organisationId === me.id);
    if (req.method === 'GET') return own;
    if (req.method === 'DELETE') {
      if (!own.some((c) => c.id === Number(id))) this.fail(404);
      return this.edit('DELETE', this.state.certificates, id);
    }
    const input = req.body as CertificateInput;
    // accounts that were never seen in this browser are unknown here, but may exist in the backend
    const volunteer = this.accountByEmail(input.email);
    if (volunteer && volunteer.role !== 'volunteer') return this.fail(404);
    return this.edit('POST', this.state.certificates, undefined, {
      ...input,
      email: volunteer?.email ?? input.email,
      volunteer: volunteer?.fullName ?? input.email,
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

  private editedBy(me: AuthUser): { updatedBy: string; updatedAt: string } {
    return { updatedBy: me.fullName, updatedAt: new Date().toISOString() };
  }

  private current(): AuthUser {
    return this.auth.user() ?? this.fail(401);
  }

  private accountByEmail(email: string): MockAccount | undefined {
    return this.state.accounts.find((a) => a.email.toLowerCase() === email.trim().toLowerCase());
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

  private save(): void {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(this.state));
    } catch {
      // storage not available: only until the next reload
    }
  }

  private read(): MockState | null {
    try {
      return JSON.parse(localStorage.getItem(STATE_KEY) ?? 'null') as MockState | null;
    } catch {
      return null;
    }
  }
}

export const mockBackendInterceptor: HttpInterceptorFn = (req, next) => inject(MockBackend).handle(req, next);
