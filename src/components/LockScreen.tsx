import React, { useEffect, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Copy, Eye, EyeOff, Lock, Wifi } from 'lucide-react';
import {
  DEFAULT_SYNC_DB_URL,
  buildFirebaseRulesForRoom,
  deriveRoomFromPassword,
  verifyAppPassword,
} from '../utils/sync';

interface LockScreenProps {
  dbUrl?: string;
  onUnlocked: (room: string, dbUrl: string) => void;
}

export const LockScreen: React.FC<LockScreenProps> = ({
  dbUrl = DEFAULT_SYNC_DB_URL,
  onUnlocked,
}) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSetup, setShowSetup] = useState(false);
  const [rulesJson, setRulesJson] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const effectiveDbUrl = dbUrl || DEFAULT_SYNC_DB_URL;

  useEffect(() => {
    if (!showSetup) return;
    let cancelled = false;
    const trimmed = password.trim();
    if (!trimmed) {
      setRulesJson('');
      return;
    }
    deriveRoomFromPassword(trimmed).then((room) => {
      if (!cancelled) setRulesJson(buildFirebaseRulesForRoom(room));
    });
    return () => {
      cancelled = true;
    };
  }, [password, showSetup]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (checking) return;
    setError(null);
    setChecking(true);
    try {
      const result = await verifyAppPassword(password, effectiveDbUrl);
      if (result.ok) {
        onUnlocked(result.room, effectiveDbUrl);
      } else {
        setError(result.message);
      }
    } finally {
      setChecking(false);
    }
  };

  const handleCopyRules = async () => {
    if (!rulesJson) return;
    try {
      await navigator.clipboard.writeText(rulesJson);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = rulesJson;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="app-shell">
      <div className="app-glow" />
      <main
        className="main-content"
        style={{
          minHeight: '100dvh',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          paddingTop: 28,
          paddingBottom: 36,
          gap: 16,
        }}
      >
        <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 58,
              height: 58,
              borderRadius: '50%',
              background: 'var(--accent-soft, rgba(212, 245, 76, 0.14))',
              border: '1px solid var(--accent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Lock size={26} color="var(--accent)" />
          </div>
          <div>
            <div className="brand-title" style={{ justifyContent: 'center', fontSize: 19 }}>
              <span className="brand-dot" />
              GYM CLUB
            </div>
            <div className="brand-sub" style={{ textAlign: 'center', marginTop: 2 }}>
              Leighton & Kini
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="card"
          style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          <div>
            <h1 style={{ fontSize: 18, margin: '0 0 4px' }}>Enter Password</h1>
            <p className="xsmall muted" style={{ margin: 0 }}>
              Unlock once on your phone. Your workouts stay automatically synced between both phones.
            </p>
          </div>

          <div style={{ position: 'relative' }}>
            <input
              type={showPassword ? 'text' : 'password'}
              className="text-input"
              placeholder="Gym Club password"
              autoComplete="current-password"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              autoFocus
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError(null);
              }}
              style={{ width: '100%', paddingRight: 42, fontSize: 16 }}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              style={{
                position: 'absolute',
                right: 8,
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'transparent',
                border: 'none',
                color: 'var(--muted, #888)',
                padding: 6,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="xsmall"
              style={{ color: 'var(--danger)', fontWeight: 600 }}
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            className="btn-primary"
            disabled={checking || !password.trim()}
            style={{ minHeight: 46, fontSize: 15 }}
          >
            {checking ? 'Checking…' : 'Unlock & Sync'}
          </button>

          <div
            className="xsmall muted"
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
          >
            <Wifi size={12} color="var(--accent)" />
            <span>Auto-syncs to everyone unlocked with this password</span>
          </div>
        </form>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button
            type="button"
            onClick={() => setShowSetup((v) => !v)}
            style={{
              background: 'transparent',
              border: 'none',
              padding: 0,
              color: 'var(--muted, #999)',
              fontSize: 12,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
              width: '100%',
            }}
          >
            <span>First-time setup? Set or change the password</span>
            {showSetup ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>

          {showSetup && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <p className="xsmall muted" style={{ margin: 0 }}>
                1. Type your chosen password in the box above.
                <br />
                2. Copy the rules below and paste them into Firebase Console →{' '}
                <strong>Realtime Database → Rules → Publish</strong>.
                <br />
                3. Tap <strong>Unlock & Sync</strong> above, then share that password with Kini.
              </p>

              {rulesJson ? (
                <>
                  <pre
                    style={{
                      margin: 0,
                      padding: 10,
                      borderRadius: 10,
                      background: 'rgba(0, 0, 0, 0.35)',
                      border: '1px solid var(--border)',
                      fontSize: 11,
                      lineHeight: 1.4,
                      overflowX: 'auto',
                      whiteSpace: 'pre',
                    }}
                  >
                    {rulesJson}
                  </pre>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ minHeight: 38, fontSize: 12 }}
                    onClick={handleCopyRules}
                  >
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                    {copied ? 'Copied Firebase Rules!' : 'Copy Firebase Rules'}
                  </button>
                </>
              ) : (
                <div className="xsmall muted" style={{ fontStyle: 'italic' }}>
                  Type your chosen password above to generate your Firebase Rules snippet.
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
