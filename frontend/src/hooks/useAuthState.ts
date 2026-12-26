import { useEffect, useState } from 'react';
import { authStore } from '../store/authStore';

export function useAuthState() {
  const [state, setState] = useState(authStore.getState());

  useEffect(() => {
    const unsubscribe = authStore.subscribe(() => {
      setState(authStore.getState());
    });
    return unsubscribe;
  }, []);

  return state;
}
