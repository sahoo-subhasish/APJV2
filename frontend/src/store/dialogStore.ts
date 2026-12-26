import { Navigation } from 'react-native-navigation';

export type DialogVariant = 'info' | 'success' | 'warning' | 'danger';
export type DialogActionStyle = 'default' | 'cancel' | 'primary' | 'success' | 'danger';

export interface DialogAction {
  label: string;
  style?: DialogActionStyle;
  onPress?: () => void | Promise<void>;
}

export interface DialogConfig {
  title: string;
  message?: string;
  variant?: DialogVariant;
  actions?: DialogAction[];
  dismissible?: boolean;
  onDismiss?: () => void;
}

export interface DialogState {
  id: number;
  visible: boolean;
  targetId: string | null;
  config: DialogConfig | null;
}

type Listener = () => void;

const listeners = new Set<Listener>();
let nextId = 1;
let focusedComponentId: string | null = null;
let lastRegisteredComponentId: string | null = null;
let appearanceListenerRegistered = false;

let state: DialogState = {
  id: 0,
  visible: false,
  targetId: null,
  config: null,
};

function emit(): void {
  listeners.forEach((listener) => listener());
}

export function ensureDialogAppearanceListener(): void {
  if (appearanceListenerRegistered) return;
  appearanceListenerRegistered = true;
  try {
    Navigation.events().registerComponentDidAppearListener(({ componentId }) => {
      focusedComponentId = componentId;
      if (state.visible && state.targetId && state.targetId !== componentId) {
        // Keep the dialog bound to the screen currently on top when navigating
        state = { ...state, targetId: componentId };
        emit();
      }
    });
  } catch {
    // Safe fallback in unit tests where RNN native bridge is mocked.
  }
}

export const dialogStore = {
  getState(): DialogState {
    return state;
  },

  getFocusedComponentId(): string | null {
    return focusedComponentId ?? lastRegisteredComponentId;
  },

  registerMountedComponent(componentId: string): void {
    lastRegisteredComponentId = componentId;
    if (!focusedComponentId) {
      focusedComponentId = componentId;
    }
  },

  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  show(config: DialogConfig): void {
    ensureDialogAppearanceListener();
    state = {
      id: nextId++,
      visible: true,
      targetId: focusedComponentId ?? lastRegisteredComponentId,
      config,
    };
    emit();
  },

  close(triggerOnDismiss = false): void {
    const onDismiss = triggerOnDismiss ? state.config?.onDismiss : undefined;
    if (!state.visible) return;
    state = { ...state, visible: false };
    emit();
    if (onDismiss) {
      onDismiss();
    }
  },
};
