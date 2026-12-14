import { DOCUMENT, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';

/** State of saving or deleting on a page: running, failed or done. */
export class ActionState {
  private readonly document = inject(DOCUMENT);

  readonly pending = signal(false);
  /** HTTP status of the last error, 0 = no connection, null = no error */
  readonly error = signal<number | null>(null);
  /** Success message */
  readonly status = signal('');

  async run(action: () => Promise<void>, done: string): Promise<boolean> {
    if (this.pending()) return false;
    this.reset();
    this.pending.set(true);
    try {
      await action();
      this.status.set(done);
      return true;
    } catch (e) {
      this.error.set(e instanceof HttpErrorResponse ? e.status : 0);
      return false;
    } finally {
      this.pending.set(false);
    }
  }

  reset(): void {
    this.status.set('');
    this.error.set(null);
  }

  /** Waits until the element is rendered */
  focus(id: string): void {
    setTimeout(() => this.document.getElementById(id)?.focus());
  }
}
