
(() => {
  if (typeof window === 'undefined') return;
  const KEY = 'hashconnectData';

  try {
    const ls = window.localStorage;
    const ss = window.sessionStorage;

    const originalSetItem = ls.setItem.bind(ls);
    ls.setItem = (key, value) => {
      try {
        return originalSetItem(key, value);
      } catch (e) {
        if (key === KEY) {
          try {
            ss.setItem(key, value);
            return;
          } catch {}
          try { originalSetItem(key, ''); } catch {}
          return;
        }
        throw e;
      }
    };

    const originalGetItem = ls.getItem.bind(ls);
    ls.getItem = (key) => {
      const v = originalGetItem(key);
      if (v !== null) return v;
      if (key === KEY) {
        try { return ss.getItem(key); } catch {}
      }
      return null;
    };

    const originalRemoveItem = ls.removeItem.bind(ls);
    ls.removeItem = (key) => {
      try { originalRemoveItem(key); } catch {}
      if (key === KEY) {
        try { ss.removeItem(key); } catch {}
      }
    };

    try {
      const current = originalGetItem(KEY);
      if (current && current.length > 2_000_000) { // ~2MB guard
        try { ss.setItem(KEY, current); } catch {}
        try { originalRemoveItem(KEY); } catch {}
      }
    } catch {}
  } catch {}
})();








