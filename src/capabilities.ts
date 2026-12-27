import { Platform } from 'react-native';

/** Feature availability by OS, independent of user settings or hardware. */
export function capabilitiesFor(os: string, version: string | number) {
  const ios = os === 'ios';
  const android = os === 'android';
  const web = os === 'web';
  const supported = ios || android;
  const [major = 0, minor = 0] = String(version).split('.').map(Number);
  return {
    supportsProgrammaticOpen:
      web || android || (ios && (major > 17 || (major === 17 && minor >= 4))),
    supportsKeepOpenOnSelect: web || android || (ios && major >= 16),
    supportsSubmenus: web || supported,
    supportsMixedState: web || supported,
    supportsCustomIcons: supported,
    supportsImageIcons: web || supported,
    supportsInlineSections: web || supported,
    supportsKeyboardTypeahead: web || android,
    supportsSearch: web || supported,
    supportsAsyncMenuItems: web || supported,
    supportsElementSize: ios && major >= 16,
    supportsHapticFeedback: supported,
  } as const;
}

export type MenuCapabilities = ReturnType<typeof capabilitiesFor>;

export function getMenuCapabilities(): MenuCapabilities {
  return capabilitiesFor(Platform.OS, Platform.Version);
}
