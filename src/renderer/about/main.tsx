import React from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/app.css';
import { AboutApp } from './AboutApp';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AboutApp />
  </React.StrictMode>
);
