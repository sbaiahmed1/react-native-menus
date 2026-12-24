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

## Proposed features

### Per-item roles

In a multi-select menu, [web](../src/MenuPanel.web.tsx) and [Android custom rows](../android/src/main/java/com/menu/MenuView.kt) currently treat every leaf as a checkbox, even Done. Let apps specify actions, checkboxes and radio choices on individual rows. Keep the current behavior when the role is omitted.

In [Inbox filters](../example/src/AdvancedMenu.tsx), Unread and Pinned should toggle independently, Date and Name should be mutually exclusive under Sort, and Done should close the menu without being announced as an unchecked option. React should continue to own selection.

### Inline sections across platforms

Allow the Priority heading and its Urgent and Low items to appear directly inside Labels on all three platforms. Keyboard navigation should skip the heading. Preserve `iosDisplayInline`, keep submenus as the default and update [capability reporting](../src/capabilities.ts).

### Keyboard typeahead

Give the [60-folder picker](../example/src/App.tsx) realistic folder names to test typeahead on web and Android custom rows. Typing “mar” should focus Marketing without selecting it. Test repeated letters, disabled rows and submenu boundaries. Evaluate touch search separately.
