export const CONSENT_STORAGE_KEY = 'meu-canto-consent-v1';
export const LEGAL_VERSION = '2027-01';

export interface ConsentRecord {
  termsAccepted: boolean;
  termsAcceptedAt: string | null;
  optionalPreferences: boolean;
  optionalMarketing: boolean;
  updatedAt: string;
  version: string;
}

export function loadConsentRecord(): ConsentRecord | null {
  try {
    const raw = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ConsentRecord>;
    if (typeof parsed !== 'object' || parsed === null) return null;
    return {
      termsAccepted: Boolean(parsed.termsAccepted),
      termsAcceptedAt: typeof parsed.termsAcceptedAt === 'string' ? parsed.termsAcceptedAt : null,
      optionalPreferences: Boolean(parsed.optionalPreferences),
      optionalMarketing: Boolean(parsed.optionalMarketing),
      updatedAt:
        typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      version: typeof parsed.version === 'string' ? parsed.version : LEGAL_VERSION,
    };
  } catch {
    return null;
  }
}

export function saveConsentRecord(record: ConsentRecord): boolean {
  try {
    localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}

function collectMeuCantoKeys(): string[] {
  const keys: string[] = [];
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (k && k.startsWith('meu-canto-')) {
        keys.push(k);
      }
    }
  } catch {
    return [];
  }
  return keys.sort();
}

/**
 * Exporta todos os dados locais do usuário em um arquivo JSON (LGPD art. 18).
 */
export function downloadAllUserDataJson(): { ok: boolean; keyCount: number } {
  try {
    const keys = collectMeuCantoKeys();
    const entries: Record<string, unknown> = {};
    for (const key of keys) {
      const raw = localStorage.getItem(key);
      if (raw === null) continue;
      try {
        entries[key] = JSON.parse(raw);
      } catch {
        entries[key] = raw;
      }
    }

    const payload = {
      app: 'Meu Canto',
      exportedAt: new Date().toISOString(),
      storageScope: 'localStorage (armazenamento local do navegador)',
      data: entries,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `meu-canto-meus-dados-${dateStamp}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return { ok: true, keyCount: keys.length };
  } catch {
    return { ok: false, keyCount: 0 };
  }
}

/**
 * Remove todos os dados salvos pelo app neste navegador (LGPD art. 18).
 */
export function clearAllUserData(): number {
  const keys = collectMeuCantoKeys();
  for (const key of keys) {
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignora bloqueio de storage
    }
  }
  return keys.length;
}

export function getLocalStorageSummary(): { itemsCount: number; approxKb: number } {
  const keys = collectMeuCantoKeys();
  let totalBytes = 0;
  for (const key of keys) {
    try {
      const raw = localStorage.getItem(key) ?? '';
      totalBytes += (key.length + raw.length) * 2;
    } catch {
      // Ignora chave inacessível
    }
  }
  return {
    itemsCount: keys.length,
    approxKb: Math.max(1, Math.round(totalBytes / 1024)),
  };
}
