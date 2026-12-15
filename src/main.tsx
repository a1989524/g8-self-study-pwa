import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import './styles/app.css';

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let hasReloadedForUpdate = false;

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // Only auto-reload when upgrading from an existing SW controller (never double-reload first visit)
    if (!hadController || hasReloadedForUpdate) return;
    hasReloadedForUpdate = true;
    window.location.reload();
  });

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js', { scope: './', updateViaCache: 'none' })
      .then((reg) => {
        // Trigger immediate freshness check against GitHub Pages bypassing HTTP cache
        reg.update().catch((err) => console.debug('ServiceWorker update check skipped:', err));

        const scheduleWarmCache = () => {
          const worker = reg.active ?? navigator.serviceWorker.controller;
          if (worker) {
            worker.postMessage({ type: 'WARM_CACHE' });
          }
        };
        window.setTimeout(scheduleWarmCache, 1500);

        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            reg.update().catch((err) => console.debug('ServiceWorker foreground update skipped:', err));
          }
        });
      })
      .catch((err) => console.warn('ServiceWorker registration failed:', err));
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
