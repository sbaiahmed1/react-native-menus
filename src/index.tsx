import type { ReactNode } from 'react';
import React, { useRef, useImperativeHandle } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import type {
  MenuSelectEvent,
  MenuViewRef,
  MenuViewProps as NativeMenuViewProps,
} from './MenuViewNativeComponent';
import { flattenMenuItems, selectionProps, type MenuItem } from './menuItems';
import NativeMenuView, { Commands } from './MenuViewNativeComponent';
import { withMenuSearch, type MenuSearchOptions } from './withMenuSearch';
import type { MenuAsyncOptions } from './useAsyncMenuItems';
import { SearchDialog } from './SearchDialog.native';

/**
 * `Commands` is declared with the ref type React Native's codegen parser demands
 * (`React.ComponentRef<HostComponent<...>>`), which TypeScript resolves to `never` under
 * the `react-native-strict-api` condition. Re-narrow it here to the instance type a host
 * ref actually holds. See the comment in ./MenuViewNativeComponent.ts before changing this.
 */
const MenuCommands = Commands as unknown as {
  open: (viewRef: MenuViewRef) => void;
  close: (viewRef: MenuViewRef) => void;
};

export type { MenuItem, MenuSelectEvent, MenuSearchOptions, MenuAsyncOptions };
export type MenuItemRole = NonNullable<MenuItem['role']>;
export type MenuItemState = NonNullable<MenuItem['state']>;
export type MenuAlignment = NonNullable<NativeMenuViewProps['menuAlignment']>;
export type IOSMenuElementSize = NonNullable<
  NativeMenuViewProps['iosElementSize']
>;
export type AndroidMenuDisplayMode = NonNullable<
  NativeMenuViewProps['androidDisplayMode']
>;
export { getMenuCapabilities, type MenuCapabilities } from './capabilities';

// Re-export SF Symbols helpers for consumers
export type { SFSymbol } from './sf-symbols';
export { asSFSymbol, isLikelySFSymbol, CommonSFSymbols } from './sf-symbols';

export interface MenuViewProps
  extends Omit<
    NativeMenuViewProps,
    | 'children'
    | 'menuItems'
    | 'multiple'
    | 'hasSelectedIdentifier'
    | 'hasPrimaryPress'
    | 'previewTitle'
    | 'previewBody'
    | 'onPrimaryPress'
  > {
  /** Read-only context shown above actions in longPress mode. */
  preview?: { title: string; body: string };
  /** Control menu visibility. Opening requires iOS 17.4+, Android or web. */
  isOpen?: boolean;
  /** Visibility changes requested by gestures, dismissal or a controlled ref. */
  onOpenChange?: (open: boolean) => void;
  /** Short tap in longPress mode. Holding the trigger opens the menu instead. */
  onPrimaryPress?: () => void;
  menuItems?: readonly MenuItem[];
  /** Fetch a fresh item tree on each open. Takes precedence over menuItems. */
  loadMenuItems?: (signal: AbortSignal) => Promise<readonly MenuItem[]>;
  /** Labels for loading, empty and failed requests. */
  asyncOptions?: MenuAsyncOptions;
  /** Add a Search action for finding items across menu levels. Defaults to false. */
  searchable?: boolean | MenuSearchOptions;
  /** Controlled multi-selection. Takes precedence over selectedIdentifier. */
  selectedIdentifiers?: readonly string[];
  /** Keep the menu visible after a leaf action (iOS 16+, Android and web). */
  keepOpenOnSelect?: boolean;
  children?: ReactNode;
  disabled?: boolean;
}

export interface NativeRef {
  /**
   * Opens the menu programmatically. No-op while `disabled`.
   *
   * On iOS this requires 17.4 or newer — older versions have no public API for
   * presenting a `UIButton`'s menu, so the call logs a warning and does nothing.
   */
  open: () => void;
  /** Dismisses the menu if it is currently open. */
  close: () => void;
}

const PlatformMenuView = React.forwardRef<NativeRef, MenuViewProps>(
  (props, ref) => {
    const {
      children,
      menuItems,
      selectedIdentifiers,
      selectedIdentifier,
      keepOpenOnSelect,
      onPrimaryPress,
      preview,
      ...rest
    } = props;
    const items = React.useMemo(
      () =>
        flattenMenuItems(
          menuItems,
          selectedIdentifiers,
          keepOpenOnSelect,
          selectedIdentifier
        ),
      [menuItems, selectedIdentifiers, keepOpenOnSelect, selectedIdentifier]
    );
    const multiple = selectedIdentifiers !== undefined;
    const selection = React.useMemo(
      () => selectionProps(items, multiple),
      [items, multiple]
    );
    const primary = rest.activationMode === 'longPress' && onPrimaryPress;
    const nativeProps = {
      ...rest,
      menuItems: items,
      ...selection,
      previewTitle:
        rest.activationMode === 'longPress' ? preview?.title : undefined,
      previewBody:
        rest.activationMode === 'longPress' ? preview?.body : undefined,
      hasPrimaryPress: !!primary,
      onPrimaryPress: primary ? () => primary() : undefined,
    };
    const nativeRef = useRef<MenuViewRef>(null);

    useImperativeHandle(
      ref,
      () => ({
        open: () => {
          if (nativeRef.current) {
            MenuCommands.open(nativeRef.current);
          }
        },
        close: () => {
          if (nativeRef.current) {
            MenuCommands.close(nativeRef.current);
          }
        },
      }),
      []
    );

    if (Platform.OS === 'ios') {
      return (
        <NativeMenuView ref={nativeRef} {...nativeProps}>
          {/* A style-sized anchor still needs a native child to install the UIButton. */}
          {nativeProps.style &&
          (children == null || typeof children === 'boolean') ? (
            <View collapsable={false} />
          ) : (
            children
          )}
        </NativeMenuView>
      );
    }

    // `collapsable={false}` below is load-bearing: React Native's view flattening would
    // otherwise remove the wrapper, leaving the native overlay parented to the whole scroll
    // content. The native label fallback walks siblings to find the trigger's text, so a
    // collapsed wrapper makes it swallow the entire screen.
    return (
      <View style={styles.relative} collapsable={false}>
        <NativeMenuView
          ref={nativeRef}
          {...nativeProps}
          style={[StyleSheet.absoluteFill, styles.overlay, nativeProps.style]}
        />
        {/*
          The overlay above announces this content's text, so hide the content itself or a
          screen reader reads the trigger and then the same words again as loose text.
          `collapsable={false}` keeps React Native's view flattening from removing this
          wrapper and taking the accessibility prop with it. MenuView.kt applies the same
          thing natively as a backstop.
        */}
        <View
          importantForAccessibility="no-hide-descendants"
          collapsable={false}
        >
          {children}
        </View>
      </View>
    );
  }
);

export const MenuView = withMenuSearch(PlatformMenuView, SearchDialog);

const styles = StyleSheet.create({
  overlay: { zIndex: 1 },
  relative: {
    position: 'relative',
  },
});

export default MenuView;
