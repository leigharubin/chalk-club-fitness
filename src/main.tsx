import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { exportBackup, loadAppState } from './lib/storage';
import { registerServiceWorker, startUpdates } from './lib/update';
import './styles.css';

/** If a screen ever fails to draw, say so and offer a way out. Nothing logged is lost. */
class Safety extends React.Component<{ children: React.ReactNode }, { error: Error | null }> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch() {
    // Start on the plan next time, and install a fix as soon as one is published.
    localStorage.removeItem('gym_club_ui_v1');
    startUpdates({ busy: () => false, onReady: (apply) => apply() });
  }

  render() {
    if (!this.state.error) return this.props.children;
    const backup = `data:application/json;charset=utf-8,${encodeURIComponent(exportBackup(loadAppState()))}`;
    return (
      <main className="lock">
        <h1 className="h1">That screen broke</h1>
        <p className="sub" style={{ margin: '8px 0 24px' }}>
          Your workouts are safe. Opening the app again usually fixes it.
        </p>
        <button type="button" className="btn primary wide" onClick={() => window.location.reload()}>
          Open again
        </button>
        <a className="btn wide" style={{ marginTop: 8 }} href={backup} download="gym-club-backup.json">
          Download a backup
        </a>
        <p className="sub small" style={{ marginTop: 24 }}>
          {String(this.state.error)}
        </p>
      </main>
    );
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Safety>
      <App />
    </Safety>
  </React.StrictMode>
);

sessionStorage.removeItem('gym_club_recover'); // this version starts fine
registerServiceWorker();
