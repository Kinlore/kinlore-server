import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './theme.css';
import './i18n';
import { App } from './App';

const root = document.getElementById('app');
if (root) createRoot(root).render(<StrictMode><App /></StrictMode>);
