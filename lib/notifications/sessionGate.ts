export type PushSession = { userId: string; revision: number };

/** Serializes credential changes with push writes, without holding the lock for
 * permission dialogs or native token acquisition. */
export class PushSessionGate {
  private tail: Promise<unknown> = Promise.resolve();
  private revision = 0;
  private userId: string | null = null;
  private changing = false;
  private listeners = new Set<() => void>();
  getRevision() { return this.revision; }

  subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  }

  private emit() { this.listeners.forEach((listener) => listener()); }

  snapshot(): PushSession | null {
    return !this.changing && this.userId
      ? { userId: this.userId, revision: this.revision }
      : null;
  }

  isCurrent(session: PushSession): boolean {
    const current = this.snapshot();
    return current?.revision === session.revision && current.userId === session.userId;
  }

  restore(userId: string) {
    // A late cached profile must never overwrite a login/logout in progress.
    if (!this.changing && this.userId === null) {
      this.userId = userId;
      this.emit();
    }
  }

  invalidate() {
    if (this.changing) return;
    this.revision++;
    this.userId = null;
    this.emit();
  }

  private enqueue<T>(operation: () => Promise<T>): Promise<T> {
    const result = this.tail.then(operation);
    this.tail = result.catch(() => undefined);
    return result;
  }

  change<T>(userId: string | null, operation: () => Promise<T>): Promise<T> {
    const revision = ++this.revision;
    this.changing = true;
    this.userId = null;
    this.emit();
    return this.enqueue(async () => {
      try {
        const result = await operation();
        if (this.revision === revision) this.userId = userId;
        return result;
      } finally {
        if (this.revision === revision) {
          this.changing = false;
          this.emit();
        }
      }
    });
  }

  write<T>(session: PushSession, operation: () => Promise<T>): Promise<T | null> {
    return this.enqueue(async () => this.isCurrent(session) ? operation() : null);
  }
}

export const pushSessionGate = new PushSessionGate();
