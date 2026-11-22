import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AppStoreProvider } from './store/appStore';
import { AuthProvider } from './store/authContext';
import { SimulationProvider } from './store/simulationContext';
import './styles/index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AppStoreProvider><AuthProvider><BrowserRouter><SimulationProvider><App /></SimulationProvider></BrowserRouter></AuthProvider></AppStoreProvider>
  </React.StrictMode>,
);
