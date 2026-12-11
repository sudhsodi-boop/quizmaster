import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import './polish.css';
import { installViewportWatcher } from './utils/viewport';

// Publish the visual-viewport height as --qm-vvh before the first paint, so a
// dialog opened on a phone whose keyboard is already up is capped correctly.
installViewportWatcher();

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
