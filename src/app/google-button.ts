// Arranca el marco del botón de Google (google-button.html) con la aplicación que lo contiene. Queda
// fuera de la cobertura (ADR-006): lo que hace está en packages/sign-in, con pruebas.
import { startGoogleFrame } from '@carlos-illobre/sign-in/browser';
import './google-button.css';

startGoogleFrame(document.getElementById('google-button') as HTMLElement, window.parent);
