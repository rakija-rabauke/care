import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { NO_CONTENT, answerLoad, loginAs, settle } from '../../core/data.testing';
import { Messages } from './messages';

const ISABELLA = { userId: 7, name: 'Isabella M.', role: 'volunteer', requestTitle: 'Spaziergang', unread: 0, messages: [] as unknown[] };
const HELLO = { id: 1, fromMe: false, text: 'Hallo!', sentAt: '2026-12-01T10:00:00Z' };

describe('Messages', () => {
  let http: HttpTestingController;

  beforeEach(() => (http = loginAs('relative')));

  const open = async (id: string, chats: unknown[]) => {
    const f = TestBed.createComponent(Messages);
    f.componentRef.setInput('id', id);
    await answerLoad(http, [], [], chats);
    return f.nativeElement as HTMLElement;
  };

  it('does not link the team, which has no profile', async () => {
    const h1 = (await open('team', [])).querySelector('#conversation')!;
    expect(h1.textContent).toContain('C.A.R.E. Team');
    expect(h1.querySelector('a')).toBeNull();
  });

  it('marks new messages as read and sends an answer', async () => {
    const el = await open('7', [{ ...ISABELLA, unread: 1, messages: [HELLO] }]);
    expect(el.querySelector('.bubble')?.textContent).toContain('Hallo!');
    http.expectOne('/api/conversations/7/read').flush(null, NO_CONTENT);

    const field = el.querySelector('textarea')!;
    field.value = 'Guten Tag';
    field.dispatchEvent(new Event('input'));
    await settle();
    el.querySelector<HTMLButtonElement>('form button[type=submit]')!.click();
    const req = http.expectOne({ method: 'POST', url: '/api/conversations/7' });
    expect(req.request.body).toEqual({ text: 'Guten Tag' });
    req.flush({ ...HELLO, id: 2, fromMe: true, text: 'Guten Tag' });
    await answerLoad(http, [], [], [{ ...ISABELLA, messages: [HELLO, { ...HELLO, id: 2, fromMe: true, text: 'Guten Tag' }] }]);
    expect(el.querySelector('.bubble--me')?.textContent).toContain('Guten Tag');
  });

  it('opens a conversation that has no messages yet', async () => {
    const el = await open('7', []);
    http.expectOne('/api/conversations/7').flush(ISABELLA);
    await settle();
    expect(el.querySelector('#conversation')?.textContent).toContain('Isabella M.');
    expect(el.textContent).toContain('Schreiben Sie die erste Nachricht.');
  });
});
