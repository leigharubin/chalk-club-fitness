import { Eye, EyeOff } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { buildFirebaseRulesForRoom, deriveRoomFromPassword, verifyAppPassword } from '../lib/sync/config';

export const LockScreen: React.FC<{ dbUrl: string; onUnlocked: (room: string) => void }> = ({ dbUrl, onUnlocked }) => {
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    const res = await verifyAppPassword(password, dbUrl);
    setBusy(false);
    if (res.ok) onUnlocked(res.room);
    else setError(res.message);
  };

  return (
    <main className="lock">
      <img src="./icon-192.png" alt="" width={72} height={72} />
      <h1 className="h1">Gym Club</h1>
      <p className="sub">Enter the password you two share. You only need it once on each phone.</p>
      <form onSubmit={submit}>
        <div className="pass">
          <input
            className="field"
            type={show ? 'text' : 'password'}
            aria-label="Password"
            placeholder="Password"
            autoComplete="current-password"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            autoFocus
            value={password}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'lock-error' : undefined}
            onChange={(e) => {
              setPassword(e.target.value);
              setError('');
            }}
          />
          <button type="button" className="icon quiet" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>
            {show ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        </div>
        {error && (
          <p id="lock-error" className="bad" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn primary wide" disabled={busy || !password.trim()}>
          {busy ? 'Checking' : 'Unlock'}
        </button>
      </form>
      <Setup password={password} />
    </main>
  );
};

/** For setting or changing the password: the database rules that open only that password's room. */
const Setup: React.FC<{ password: string }> = ({ password }) => {
  const [open, setOpen] = useState(false);
  const [rules, setRules] = useState('');
  const [copied, setCopied] = useState(false);
  const word = password.trim();
  useEffect(() => {
    setCopied(false);
    if (!open || !word) return setRules('');
    let live = true;
    void deriveRoomFromPassword(word).then((room) => live && setRules(buildFirebaseRulesForRoom(room)));
    return () => {
      live = false;
    };
  }, [open, word]);
  return (
    <details onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}>
      <summary className="link" style={{ cursor: 'pointer', color: 'var(--text-2)', fontSize: 14 }}>
        Set or change the password
      </summary>
      <ol className="howto sub" style={{ margin: '0 -16px' }}>
        <li>Type the new password in the box above.</li>
        <li>Copy these rules into the Firebase console, under Realtime Database, Rules, and publish.</li>
        <li>Unlock both phones with the new password.</li>
      </ol>
      {rules && (
        <>
          <pre className="code" tabIndex={0} aria-label="Firebase rules">
            {rules}
          </pre>
          <button type="button" className="btn wide" onClick={() => void navigator.clipboard?.writeText(rules).then(() => setCopied(true))}>
            {copied ? 'Copied' : 'Copy rules'}
          </button>
        </>
      )}
    </details>
  );
};
