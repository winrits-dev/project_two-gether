import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'framer-motion';
import './index.css';
import App from './App';
import { bump, bumpDaily } from './lib/analytics';
import { installErrorLogging } from './lib/errorLog';
import { startPwaInstallCapture } from './lib/pwaInstall';

installErrorLogging();
startPwaInstallCapture();
addEventListener('appinstalled', () => bump('pwaInstalls'));

try { // one visit per browser session
  if (!sessionStorage.getItem('tg-visit')) { sessionStorage.setItem('tg-visit', '1'); bumpDaily('visits'); }
} catch { /* storage blocked */ }

createRoot(document.getElementById('root')!).render(<StrictMode><MotionConfig reducedMotion="user"><App /></MotionConfig></StrictMode>);
