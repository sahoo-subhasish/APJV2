import { Navigation } from 'react-native-navigation';
import { SCREENS, STACKS } from './screenNames';

export function setAuthRoot(): Promise<string> {
  return Navigation.setRoot({
    root: {
      stack: {
        id: STACKS.AUTH,
        children: [
          {
            component: {
              name: SCREENS.AUTH_LOGIN,
            },
          },
        ],
      },
    },
  });
}
