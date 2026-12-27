# Upgrading from 0.6.0

This guide covers the unreleased changes on this branch. Existing pickers can keep their imports, item IDs, selection handlers and trigger children. Rebuild the native app after updating the dependency so Fabric loads the matching component and event definitions.

## Upgrade an existing picker

1. Update the dependency and lockfile to the build you want to test.
2. On iOS, run `pod install` in the app’s `ios` folder for CocoaPods or `npx react-native spm update` from the app root for SwiftPM. Rebuild the corresponding workspace or project.
3. Rebuild Android. For Expo, use a new development build. An over-the-air JavaScript update alone cannot install the new native component.
4. On web, rebuild the bundle with the browser export enabled. Keep the existing React Native Web alias.
5. Exercise the old picker before enabling any new features. Check its selected row, the `nativeEvent.identifier` and `nativeEvent.title` values and the close callback after dismissal.

The [consumer fixture](../e2e/consumer/menu.tsx) keeps the original single-select example alongside the new API. The default export, named `MenuView`, `NativeRef` and selection event shape remain available.

## What changes by default

- A short tap still opens the menu. `activationMode="longPress"` still ignores a short tap unless you provide `onPrimaryPress`.
- Selection stays in React. `selectedIdentifiers` still takes precedence over `selectedIdentifier`, including when the array is empty. Existing rows need no explicit role.
- A plain menu still closes on selection. A ref can still open or dismiss it. The new visibility props are optional.
- On web, if `onMenuSelect` removes the trigger, `onMenuClose` now fires once after selection. On Android, setting `disabled` to `true` dismisses an open menu. Check that selection and dismissal handlers do not repeat cleanup or analytics.
- Android dialogs retain the 0.6.0 default width of the screen minus 24 dp. Custom anchored tooltips default to 280 dp, constrained to the available width. Keep an existing `androidMenuWidth` override to preserve your chosen size.
- On web and in custom Android menus, typing with a hardware keyboard now moves focus to matching titles. It does not select an item. Check any application-level shortcuts that run while a menu is open.
- `supportsInlineSections` now reports support on all three platforms. Existing `iosDisplayInline` remains iOS-only. Use `displayInline` for the shared behavior.

## TypeScript capability checks

Existing `MenuCapabilities` objects and test fixtures with the eight required 0.6.0 flags still compile unchanged. They can omit `supportsImageIcons`, `supportsKeyboardTypeahead`, `supportsSearch` and `supportsAsyncMenuItems`. When reading an older object, use `?? false` if you need a boolean.

`getMenuCapabilities()` always returns all flags as booleans. Let TypeScript infer the result, or use `ReturnType<typeof getMenuCapabilities>` when a helper needs the complete set.

```ts
import { getMenuCapabilities, type MenuCapabilities } from 'react-native-menus';

export function canSearch(capabilities: MenuCapabilities): boolean {
  return capabilities.supportsSearch ?? false;
}

// Override one flag in a test while retaining the complete set.
export const withoutSearch: ReturnType<typeof getMenuCapabilities> = {
  ...getMenuCapabilities(),
  supportsSearch: false,
};
```

## Adopt features individually

| Need | First change | Check |
| --- | --- | --- |
| [Tap and hold](../README.md#tap-and-hold) | Add `onPrimaryPress` to a long-press menu. Optionally pass `preview={{ title, body }}`. | Tapping reads the message once. Holding or dismissing it leaves the read count unchanged. |
| [Mixed rows](../README.md#inbox-filters) | Set a leaf’s `role` to `action`, `checkbox` or `radio`. | An action has no checkmark. Radio choices are exclusive among siblings. |
| [Local search](../README.md#advanced-local-search) | Start with `searchable`. Add `includeSubtitles`, `ignoreAccents` or row `keywords` when needed. | Title-only search preserves the default. Aliases do not change the selected title. |
| [Async items](../README.md#async-menu-items) | Use `loadMenuItems(signal)` for a fresh list per open. | It takes precedence over static items. Test errors, empty results and dismissal during loading. |
| [Remote search](../README.md#remote-search) | Supply `searchable.onSearch(query, signal)`. Forward the signal to the request. | A late reply cannot overwrite a newer query. Local suggestions appear before typing by default. |
| [Images](../README.md#menuitem) | Set `icon` to a bundled image or an HTTPS URI object. Add `iconShape: 'circle'` for avatars. | The label works without an image. Existing platform symbols and drawables still work when `icon` is omitted. |
| [Controlled visibility](../README.md#controlled-visibility) | Pair `isOpen={open}` with `onOpenChange={setOpen}`. | Parent state follows dismissal. Opening search keeps one open and close cycle. Check `supportsProgrammaticOpen` before exposing an external open button on iOS. |

Use unique IDs across the entire item tree, including server results. If an app previously stored unrelated metadata under a new property name such as `icon`, `keywords` or `role`, map it to the documented shape before passing the row to `MenuView`.

## Accessibility checks

- Use the keyboard to open a menu, skip disabled choices, select an enabled result and dismiss with Escape. Check focus returns to the trigger. In the inbox, verify Enter reads a message and Shift+F10 opens the actions.
- On web, if `selectedIdentifier` and a `state` override leave two sibling rows checked, both checks remain visible. For rows without explicit roles, expect `menuitemcheckbox` instead of `menuitemradio` in accessibility tests.
- Check that the trigger announces its current selection, the preview is readable and decorative avatars do not repeat the label. Ensure Retry and Cancel remain reachable when the server is offline.
- Before shipping, test the app’s own labels and gestures on physical devices with VoiceOver and TalkBack, including large text and dark mode. Simulator accessibility trees and browser role checks cover only part of that experience.
