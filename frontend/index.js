import { getMessaging, setBackgroundMessageHandler } from '@react-native-firebase/messaging';
import { initializeApp } from './src/navigation/appBootstrap';
import { handleBackgroundRemoteMessage } from './src/utils/notifications';

// Must be registered at the top level before app launch.
try {
  const messagingInstance = getMessaging();
  setBackgroundMessageHandler(messagingInstance, handleBackgroundRemoteMessage);
} catch {
  // Safe fallback in test / non-native environments.
}

initializeApp();
