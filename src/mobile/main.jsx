import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/dm-sans';
import '@fontsource-variable/bricolage-grotesque';
import '../style.css';
import '../care-tools.css';
import '../studio-layout.css';
import '../studios.css';
import '../aurora-ui.css';
import './mobile.css';
import '../care-design.css';
import '../fieldnotes.css';
import '../studio-console.css';
import '../theme.css';
import '../theme-layouts.css';
import '../nursery.css';
import '../theme-signatures.css';
import '../workspace-refresh.css';
import '../studio-workspaces.css';
import '../lifelog-reframe.css';
import '../family.css';
import '../new-ui.css';
import MobileApp from './MobileApp.jsx';
import './phone.css';

createRoot(document.getElementById('root')).render(<MobileApp />);

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    window.__lifelogInstallPrompt = event;
    window.dispatchEvent(new Event('lifelog-install-ready'));
  });
  if (
    !navigator.webdriver &&
    'serviceWorker' in navigator &&
    (location.protocol === 'https:' ||
      location.hostname === '127.0.0.1' ||
      location.hostname === 'localhost')
  ) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    });
  }
}
