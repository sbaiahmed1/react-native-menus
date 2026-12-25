import type { ViewProps, HostComponent, HostInstance } from 'react-native';
import { codegenNativeComponent, codegenNativeCommands } from 'react-native';
import type {
  BubblingEventHandler,
  DirectEventHandler,
  WithDefault,
  Int32,
} from 'react-native/Libraries/Types/CodegenTypesNamespace';

export interface NativeMenuItem {
  /** One-based index into the flattened list, or zero at the root. */
  parent: Int32;
  /** Explicit leaf role. Absent for submenus and legacy rows. */
  role?: string;
  checked: boolean;
  mixed: boolean;
  /** Override the menu default for this action (iOS 16+ and Android). */
  keepOpenOnSelect?: boolean;
  /** Android title color and fallback iOS symbol tint (#RRGGBB). */
  color?: string;
  /** Icon or Android checked indicator tint (#RRGGBB). */
  tintColor?: string;
  identifier: string;
  title: string;
  subtitle?: string;
  destructive?: boolean;
  /** Show the item without allowing selection. */
  disabled?: boolean;
  /**
   * Start a new group before this item. Ignored for the first item.
   * Simple Android tooltips show dividers on API 28 and later. Use the default
   * dialog mode if you need visible dividers on API 24–27.
   */
  separatorBefore?: boolean;
  /** Show children under a non-selectable heading in the current menu. */
  displayInline?: boolean;
  /** Present children inline on iOS only. Either inline flag enables it on iOS. */
  iosDisplayInline?: boolean;
  // iOS-only: SF Symbol name to show beside the title
  iosSymbol?: string;
  /** Name in the iOS app asset catalog. Falls back to iosSymbol. */
  iosImage?: string;
  /** Drawable in the app, or a public android: drawable. */
  androidIcon?: string;
  /** Requested icon size in points or dp, bounded to 12–48. */
  iconSize?: Int32;
  /**
   * What a screen reader announces for this item, replacing the visible text.
   * Defaults to `title`, followed by `subtitle` when present.
   */
  accessibilityLabel?: string;
  /**
   * Extra guidance announced after the label, e.g. "Permanently deletes the item".
   * Destructive items already announce as destructive without this.
   */
  accessibilityHint?: string;
  /**
   * Test identifier for this item, for E2E frameworks that drive the UI through the
   * accessibility layer (Detox, Appium, XCUITest).
   *
   * Defaults to `identifier`, so every item is already addressable without setting this —
   * use it only to decouple the test handle from your business identifier.
   *
   * Simple Android tooltips use system menu rows. Those rows are
   * `MenuItem`s rather than views, and have nowhere to carry a resource id.
   */
  testID?: string;
}

export interface MenuSelectEvent {
  identifier: string;
  title: string;
}

export interface NativeProps extends ViewProps {
  title?: string;
  themeVariant?: WithDefault<'light' | 'dark' | 'system', 'system'>;
  color?: string;
  checkedColor?: string;
  uncheckedColor?: string;
  menuItems?: ReadonlyArray<NativeMenuItem>;
  multiple?: boolean;
  /** Fabric string props collapse absent and explicitly empty values. */
  hasSelectedIdentifier?: boolean;
  iosElementSize?: WithDefault<'auto' | 'small' | 'medium' | 'large', 'auto'>;
  androidMenuWidth?: Int32;
  androidMenuMaxHeight?: Int32;
  androidMenuCornerRadius?: Int32;
  androidMenuElevation?: Int32;
  menuOffsetX?: Int32;
  menuOffsetY?: Int32;

  /** Preferred trigger alignment on iOS and in Android tooltip mode. */
  menuAlignment?: WithDefault<'auto' | 'start' | 'center' | 'end', 'auto'>;
  selectedIdentifier?: string;
  disabled?: boolean;
  androidDisplayMode?: WithDefault<'dialog' | 'tooltip', 'dialog'>;
  /** Additional selection feedback. Device settings still apply. */
  hapticFeedback?: WithDefault<'none' | 'selection', 'none'>;
  hapticOnOpen?: boolean;
  activationMode?: WithDefault<'press' | 'longPress', 'press'>;
  /** Fabric event listeners aren't available as props to the native trigger. */
  hasPrimaryPress?: boolean;
  onPrimaryPress?: DirectEventHandler<null>;
  onMenuOpen?: DirectEventHandler<null>;
  onMenuClose?: DirectEventHandler<null>;
  onMenuSelect?: BubblingEventHandler<MenuSelectEvent>;
  /**
   * Expands the trigger's *hit area* to at least 44pt (iOS) / 48dp (Android) when the
   * rendered view is smaller, satisfying WCAG 2.2 target-size guidance.
   *
   * This only affects touch and accessibility hit-testing — it never changes layout, so
   * nothing moves on screen. Set to `false` to opt out.
   */
  enforceMinimumTouchTarget?: WithDefault<boolean, true>;
  /**
   * Announced after the trigger's label to explain what activating it does.
   * Defaults to a platform-appropriate phrase such as "Opens a menu".
   */
  menuAccessibilityHint?: string;
}

// The ref a host component hands back.
type MenuViewRef = HostInstance;

type ComponentType = HostComponent<NativeProps>;

/**
 * Two incompatible requirements meet here, so read before changing:
 *
 *  - React Native's codegen parser checks this annotation *syntactically* and rejects
 *    anything that is not literally `React.ElementRef<>` or `React.ComponentRef<>`. Using
 *    an alias makes codegen fail with "The first argument of method open must be of type
 *    React.ElementRef<> or React.ComponentRef<>" and emit an EMPTY props struct — every
 *    prop silently disappears from the native side.
 *  - TypeScript resolves `React.ComponentRef<HostComponent<...>>` to `never` under the
 *    `react-native-strict-api` condition this project compiles with (see tsconfig.json),
 *    where `HostComponent` is a function type. That makes every command call a type error.
 *
 * So: keep the codegen-required syntax here, verbatim. Do NOT add an `as` cast to the
 * export either — that wraps the call in an expression codegen cannot parse, and commands
 * stop being generated (props still are, so the breakage is easy to miss). Callers
 * re-narrow the ref type instead; see `MenuViewRef` use in ./index.tsx.
 */
interface NativeCommands {
  open: (viewRef: React.ComponentRef<ComponentType>) => void;
  close: (viewRef: React.ComponentRef<ComponentType>) => void;
}

export const Commands: NativeCommands = codegenNativeCommands<NativeCommands>({
  supportedCommands: ['open', 'close'],
});

// Must stay a direct `export default codegenNativeComponent<...>(...)` call. React Native's
// codegen parser looks for exactly this shape; assigning it to a const first and exporting
// the const makes codegen emit an EMPTY props struct, silently dropping every prop.
export default codegenNativeComponent<NativeProps>('MenuView');
export type { NativeProps as MenuViewProps, MenuViewRef };
