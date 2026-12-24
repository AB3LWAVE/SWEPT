import { createRoot } from 'react-dom/client';
import { analyticsPromise } from './firebase';
import App from './App.tsx';
import './index.css';

// Initialize Firebase Analytics safely when supported by the browser
void analyticsPromise;

createRoot(document.getElementById('root')!).render(<App />);
