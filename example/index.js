import { registerRootComponent } from 'expo';
import App from './src/App';

const Root =
  process.env.EXPO_OS === 'web' &&
  process.env.EXPO_PUBLIC_MENU_TESTS === '1' &&
  window.location?.search === '?fixture'
    ? require('./src/MenuFixture').default
    : App;

registerRootComponent(Root);
