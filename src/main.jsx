import React from 'react';
import { createRoot } from 'react-dom/client';
import 'bootstrap/dist/css/bootstrap.min.css';
import './style.css';
import './app.css';
import App from './App';

const root = document.getElementById('root');
if (!root) throw new Error('CampusKart root element was not found.');

createRoot(root).render(<App />);
