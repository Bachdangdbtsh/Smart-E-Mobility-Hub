import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AppStoreProvider } from './store/appStore';
import { AuthProvider } from './store/authContext';
import './styles/index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AppStoreProvider><AuthProvider><BrowserRouter><App /></BrowserRouter></AuthProvider></AppStoreProvider>
  </React.StrictMode>,
);
