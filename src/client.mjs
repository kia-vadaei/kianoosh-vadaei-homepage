import React from 'react';
import {createRoot,hydrateRoot} from 'react-dom/client';
import {App,routeFor} from './app.mjs';
import './styles.css';
const root=document.getElementById('root');
const app=React.createElement(App,{route:routeFor(window.location.pathname)});
if(root.hasChildNodes())hydrateRoot(root,app);else createRoot(root).render(app);
