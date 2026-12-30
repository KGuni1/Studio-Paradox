import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Register offline service worker (skipped in portal/Capacitor builds)
if ('serviceWorker' in navigator && import.meta.env.VITE_PORTAL_BUILD !== 'true') {
  registerSW({ immediate: true });
}

createRoot(document.getElementById('root')!).render(<App />);
