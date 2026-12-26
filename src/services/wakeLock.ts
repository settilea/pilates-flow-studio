export interface WakeLockController {
  request(): Promise<boolean>;
  release(): Promise<void>;
  isActive(): boolean;
}

export function createWakeLockController(): WakeLockController {
  let sentinel: WakeLockSentinel | null = null;

  return {
    async request(): Promise<boolean> {
      if (sentinel && !sentinel.released) {
        return true;
      }

      try {
        if (
          typeof navigator === 'undefined' ||
          !('wakeLock' in navigator) ||
          typeof navigator.wakeLock?.request !== 'function'
        ) {
          return false;
        }

        const acquired = await navigator.wakeLock.request('screen');
        sentinel = acquired;

        if (typeof acquired.addEventListener === 'function') {
          acquired.addEventListener('release', () => {
            if (sentinel === acquired) {
              sentinel = null;
            }
          });
        }

        return true;
      } catch {
        sentinel = null;
        return false;
      }
    },

    async release(): Promise<void> {
      const current = sentinel;
      sentinel = null;
      if (!current) {
        return;
      }
      try {
        await current.release();
      } catch {
        // Ignorar errores al liberar Wake Lock
      }
    },

    isActive(): boolean {
      return Boolean(sentinel && !sentinel.released);
    },
  };
}
