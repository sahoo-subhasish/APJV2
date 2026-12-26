import {
  dialogStore,
  type DialogConfig,
  type DialogVariant,
} from '../store/dialogStore';

export function showDialog(config: DialogConfig): void {
  dialogStore.show(config);
}

export function closeDialog(): void {
  dialogStore.close(false);
}

export function showAlert(
  title: string,
  message?: string,
  variant: DialogVariant = 'info',
  onPress?: () => void,
  buttonLabel = 'OK'
): void {
  dialogStore.show({
    title,
    message,
    variant,
    dismissible: true,
    onDismiss: onPress,
    actions: [
      {
        label: buttonLabel,
        style:
          variant === 'danger'
            ? 'danger'
            : variant === 'success'
            ? 'success'
            : 'primary',
        onPress,
      },
    ],
  });
}

export interface ConfirmOptions {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: DialogVariant;
  onConfirm: () => void | Promise<void>;
}

export function showConfirm({
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'warning',
  onConfirm,
}: ConfirmOptions): void {
  dialogStore.show({
    title,
    message,
    variant,
    dismissible: true,
    actions: [
      {
        label: cancelLabel,
        style: 'cancel',
      },
      {
        label: confirmLabel,
        style:
          variant === 'danger'
            ? 'danger'
            : variant === 'success'
            ? 'success'
            : 'primary',
        onPress: onConfirm,
      },
    ],
  });
}
