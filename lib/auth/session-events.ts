type SessionInvalidatedListener = () => void;

const sessionInvalidatedListeners = new Set<SessionInvalidatedListener>();

export function subscribeToSessionInvalidation(
  listener: SessionInvalidatedListener,
) {
  sessionInvalidatedListeners.add(listener);

  return () => {
    sessionInvalidatedListeners.delete(listener);
  };
}

export function notifySessionInvalidated() {
  sessionInvalidatedListeners.forEach((listener) => {
    listener();
  });
}
