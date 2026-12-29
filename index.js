/**
 * @format
 */

import './global.css';
import { AppRegistry } from 'react-native';
import App from './App';
import { getDatabase } from './src/database';
import { name as appName } from './app.json';

// Keep the offline preview available even if local storage cannot be opened.
getDatabase().catch(() => {
  console.warn('ParaPo storage unavailable. Continuing in demo mode.');
});

AppRegistry.registerComponent(appName, () => App);
