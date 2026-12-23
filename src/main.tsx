import '@fontsource-variable/newsreader/standard.css';
import '@fontsource-variable/figtree/wght.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { boot } from './app/store';

void boot();
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
