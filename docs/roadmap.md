# React Native Menus roadmap

## Tap and hold

The [scrolling inbox](../example/src/Inbox.tsx) demonstrates [`onPrimaryPress`](../README.md#tap-and-hold). Tap a message to read it or hold the same row for Reply and Archive. One gesture should produce at most one action.

Use the [browser suite](../e2e/menu.web.ts) and the [example app](../example/README.md) to check these interactions. Try both Android presentations and check menu access with TalkBack and VoiceOver, including on iOS devices without [programmatic opening](../README.md#programmatic-control).

| Interaction | Expected result |
| --- | --- |
| Tap or click | Open the message once. No menu events fire. |
| Hold and release, or right-click on web | Open the menu once. Releasing, selecting or dismissing never opens the message. |
| Scroll before the hold completes, cancel the gesture or interact with a disabled row | Neither action fires. |
| Tap again after the menu closes | The first new tap opens the message. |
| Web keyboard | Enter and Space open the message. Arrow Up, Arrow Down and Shift+F10 open the menu. Escape restores focus to the row. |
| Screen reader | Activate the row and access its menu independently. |
| Call `ref.open()` on a supported platform | Open only the menu. |

## Per-item roles

[Inbox filters](../example/src/AdvancedMenu.tsx) demonstrates [actions, checkboxes and radio buttons](../README.md#inbox-filters) in one controlled menu. Check that Pinned and Unread toggle independently and only one of Date and Name is selected under Sort. Done should dismiss the menu without a selection indicator. Reopen to verify the choices.

## Inline sections across platforms

[Inbox filters](../example/src/AdvancedMenu.tsx) uses [`displayInline`](../README.md#inline-sections) to show Priority, Urgent and Low directly inside Labels on all three platforms. Check that the keyboard moves from Personal to Urgent, skipping disabled Shared and the heading.

In the [playground](https://sbaiahmed1.github.io/react-native-menus/playground/?preset=inline), select the **iOS** preview and edit **Theme**. Turn off **Inline section** to restore the default submenu. Then enable **Inline on iOS**. Theme should appear inline on iOS and open as a submenu on Android and web.

## Keyboard typeahead

Open the [60-folder picker](../example/src/App.tsx) on web or Android. Type **mar** to focus Marketing without selecting it. Check that repeated **m** presses cycle through enabled matches, skipping Market Research. Press Enter to select or Escape to dismiss.

In [Inbox filters](../example/src/AdvancedMenu.tsx), type **l** to focus Labels, then open it. Type **u** to focus Urgent inside the inline Priority section. Go back and type **u** again to focus Unread. See [keyboard typeahead](../README.md#keyboard-typeahead) for supported presentations.

## Touch search

Use [touch search](../README.md#touch-search) when people know part of an item's name but would have to scroll to find it. Short menus can leave it off to save a row.

In the [60-folder picker](../example/src/App.tsx), tap **Search folders**, enter **notes** and select Meeting Notes. Try **market** to check that Market Research stays disabled. Cancel and reopen to verify the query resets and the selected folder persists. The [browser tests](../e2e/search.web.ts) also cover nested results and menus that stay open after selection.

## Compatibility and performance

Run `yarn prepare && yarn test:types` to check the package declarations that apps import. The [consumer fixture](../e2e/consumer/menu.tsx) exercises the original single-select picker and a menu with newer options. Both must compile with standard and strict React Native types. Keep the standard check's `skipLibCheck` disabled so an invalid import in a generated declaration fails CI.

In the [example app](../example/README.md), turn on **Use 1,000 folders** under **Long menus**. Open **Search folders**, type **folder** one letter at a time, then narrow the query to **folder 999**. While every title matches, unchanged rows should not render again on each keystroke. Check that clearing the query restores the list, that selection updates appear immediately and that keyboard users can reach the last result.

## Async menu items

Open [Assign to](../README.md#async-menu-items) on iOS, Android and web. The menu fetches JSONPlaceholder users on each open. Select a person, reopen and verify the checkmark. Search by name and select another person without starting a second request.

The [browser tests](../e2e/async.web.ts) control the responses so CI can check loading, empty results, retry and out-of-order delivery without depending on the public service. Dismiss during loading and reopen. Only the new response should populate the menu.

On iOS, try a loader that returns `Promise.resolve([])`. Dismiss and reopen before the previous dismissal animation finishes. Each open should settle on the empty message.

On Android, use a loader that returns an empty list after two seconds. With TalkBack on, check that accessibility focus moves from **Loading…** to **No items**. Neither message should receive keyboard focus. Return a list of choices and verify that the first enabled action gets keyboard focus.

For a static Android submenu with only disabled items, focus **Back** with a keyboard and update a row's title. Press Enter to verify that **Back** still returns to the parent menu.
