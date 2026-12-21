import { useEffect, useState, type ReactNode } from 'react';
import { AUTH_REQUIRED_EVENT, getStoredApiKey, setStoredApiKey } from '../api/client';

interface ApiKeyGateProps {
  children: ReactNode;
}

export function ApiKeyGate({ children }: ApiKeyGateProps) {
  const [hasKey, setHasKey] = useState(
    () => Boolean(getStoredApiKey() || import.meta.env.VITE_GENERATOR_API_KEY),
  );
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handle = () => setHasKey(false);
    window.addEventListener(AUTH_REQUIRED_EVENT, handle);
    return () => window.removeEventListener(AUTH_REQUIRED_EVENT, handle);
  }, []);

  if (hasKey) return <>{children}</>;

  const save = () => {
    const trimmed = value.trim();
    if (!trimmed) {
      setError('Введите API-ключ');
      return;
    }
    if (/[\u0000-\u001f\u007f]/.test(trimmed)) {
      setError('Вставьте только одну строку API-ключа, без переносов и лишних данных');
      return;
    }
    try {
      setStoredApiKey(trimmed);
      window.location.reload();
    } catch {
      setError('Некорректный API-ключ');
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-dialog">
        <h2 className="modal-title">API-ключ генератора</h2>
        <div className="form-group">
          <label className="form-label" htmlFor="generator-api-key">X-API-Key</label>
          <input
            id="generator-api-key"
            className="input-control"
            type="password"
            value={value}
            onChange={(e) => { setValue(e.target.value); setError(null); }}
            onKeyDown={(e) => e.key === 'Enter' && save()}
            autoFocus
          />
          {error && <p className="form-error">{error}</p>}
        </div>
        <div className="modal-actions">
          <button className="btn btn-primary" style={{ flex: 1 }} onClick={save}>Сохранить</button>
        </div>
      </div>
    </div>
  );
}
