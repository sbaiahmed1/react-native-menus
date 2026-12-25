import { useEffect, useRef } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
} from 'react-native';
import type { SearchDialogProps } from './withMenuSearch';

export function SearchDialog({
  children,
  onDismiss,
  onShow,
}: SearchDialogProps) {
  const focusTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );
  useEffect(() => () => clearTimeout(focusTimer.current), []);

  return (
    <Modal
      transparent
      supportedOrientations={[
        'portrait',
        'portrait-upside-down',
        'landscape-left',
        'landscape-right',
      ]}
      onRequestClose={onDismiss}
      onShow={() => {
        // Android clears FLAG_NOT_FOCUSABLE after onShow. Let the input
        // method attach to the new window before requesting focus.
        if (Platform.OS === 'android') {
          clearTimeout(focusTimer.current);
          focusTimer.current = setTimeout(onShow, 150);
        } else onShow();
      }}
    >
      <KeyboardAvoidingView
        accessibilityViewIsModal
        style={styles.container}
        behavior="padding"
        onAccessibilityEscape={onDismiss}
      >
        {children}
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({ container: { flex: 1 } });
