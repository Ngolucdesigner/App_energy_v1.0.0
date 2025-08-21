// Web-compatible AsyncStorage fallback with graceful degradation
class WebAsyncStorage {
  private memory = new Map<string, string>();
  private backend: 'local' | 'session' | 'memory' = 'memory';
  private initialized = false;

  private init(): void {
    if (this.initialized) return;
    this.initialized = true;
    if (typeof window === 'undefined') {
      this.backend = 'memory';
      return;
    }
    // Prefer localStorage; fallback to sessionStorage; else memory
    try {
      const k = '__ws_test__';
      window.localStorage.setItem(k, '1');
      window.localStorage.removeItem(k);
      this.backend = 'local';
      return;
    } catch {}
    try {
      const k = '__ws_test__';
      window.sessionStorage.setItem(k, '1');
      window.sessionStorage.removeItem(k);
      this.backend = 'session';
      return;
    } catch {}
    this.backend = 'memory';
  }

  private getStore(): Storage | null {
    this.init();
    if (typeof window === 'undefined') return null;
    if (this.backend === 'local') return window.localStorage;
    if (this.backend === 'session') return window.sessionStorage;
    return null;
  }

  async getItem(key: string): Promise<string | null> {
    const store = this.getStore();
    if (store) {
      try { return store.getItem(key); } catch {}
    }
    return this.memory.get(key) || null;
  }

  async setItem(key: string, value: string): Promise<void> {
    const store = this.getStore();
    if (store) {
      try { store.setItem(key, value); return; } catch {}
    }
    this.memory.set(key, value);
  }

  async removeItem(key: string): Promise<void> {
    const store = this.getStore();
    if (store) {
      try { store.removeItem(key); return; } catch {}
    }
    this.memory.delete(key);
  }

  async multiRemove(keys: string[]): Promise<void> {
    for (const key of keys) {
      await this.removeItem(key);
    }
  }

  async getAllKeys(): Promise<string[]> {
    const store = this.getStore();
    if (store) {
      try { return Object.keys(store); } catch {}
    }
    return Array.from(this.memory.keys());
  }
}

export default new WebAsyncStorage();