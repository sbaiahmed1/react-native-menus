package com.menu

import android.app.Dialog
import android.content.Context
import android.graphics.Color
import android.graphics.Rect
import android.graphics.drawable.ColorDrawable
import android.os.Bundle
import android.view.Gravity
import android.view.KeyEvent
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.Button
import android.widget.CheckBox
import android.widget.PopupWindow
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.RadioButton
import android.widget.ScrollView
import android.widget.TextView
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReactContext
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.bridge.WritableMap
import com.facebook.react.uimanager.events.RCTEventEmitter
import com.facebook.react.views.imagehelper.ImageSource
import com.facebook.drawee.backends.pipeline.Fresco
import com.facebook.drawee.generic.RoundingParams
import com.facebook.drawee.view.SimpleDraweeView
import com.facebook.imagepipeline.common.ResizeOptions
import com.facebook.imagepipeline.request.ImageRequestBuilder

class MenuView(context: Context) : FrameLayout(context) {
    private var themeVariant: String = "system"
    private var title: String = ""
    private var previewDirty = false
    private fun previewProp() = kotlin.properties.Delegates.observable("") { _, old, new ->
        if (old != new) previewDirty = true
    }
    var previewTitle by previewProp()
    var previewBody by previewProp()
    private val hasPreview get() = previewTitle.isNotBlank() || previewBody.isNotBlank()
    private var menuItems: List<MenuEntry> = emptyList()
    private var flatItems: List<MenuEntry> = emptyList()
    private var checkedItems = emptySet<String>()
    private var multiple = false
    private var presentationDirty = false
    private fun <T> presentationProp(initial: T) = kotlin.properties.Delegates.observable(initial) { _, old, new ->
        if (old != new) presentationDirty = true
    }

    var androidMenuWidth by presentationProp(0)
    var androidMenuMaxHeight by presentationProp(0)
    var androidMenuCornerRadius by presentationProp(-1)
    var androidMenuElevation by presentationProp(-1)
    var menuOffsetX by presentationProp(0)
    var menuOffsetY by presentationProp(0)
    private fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()
    private val radius get() = if (androidMenuCornerRadius < 0) 24f else dp(androidMenuCornerRadius).toFloat()
    var selectionHaptic = false
    var openHaptic = false
    var menuAlignment by presentationProp("auto")
    private val path = mutableListOf<MenuEntry>()
    private var mixedItems = emptySet<String>()
    private val rowUpdates = mutableListOf<() -> Unit>()
    private var content: FrameLayout? = null
    private var anchoredMenu: PopupWindow? = null
    private var selectedItemIdentifier: String? = null
    private var checkedColor: String = "#007AFF" // Default iOS blue
    private var uncheckedColor: String = "#8E8E93" // Default iOS gray
    private var textColor: String? = null
    private var longPress = false
    var hasPrimaryPress = false
    private var disabled: Boolean = false
    private var androidDisplayMode: String? = "dialog"
    private var accessibilityLabelProp: String? = null
    private var menuAccessibilityHint: String? = null
    private var enforceMinimumTouchTarget: Boolean = true

    init {
        setupMenuTrigger()
    }

    private fun setupMenuTrigger() {
        // Set click listener on the container itself
        // Children will be added by React Native
        isClickable = true
        isFocusable = true
        // Screen readers need to land on the trigger as a single control, not on the
        // decorative child text, so it is announced as an actionable button.
        importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_YES
        accessibilityDelegate = createAccessibilityDelegate()
    }

    /**
     * Deliberately a function, not a `val`. `init {}` calls `setupMenuTrigger()` before a
     * property declared further down has been initialised, so assigning from a `val` here
     * silently installed `null` — the delegate never ran and the trigger kept reporting as
     * a bare FrameLayout with no role, state, or expand/collapse actions.
     */
    private fun createAccessibilityDelegate() = object : View.AccessibilityDelegate() {
        override fun onInitializeAccessibilityNodeInfo(host: View, info: AccessibilityNodeInfo) {
            super.onInitializeAccessibilityNodeInfo(host, info)
            info.className = android.widget.Button::class.java.name
            info.isEnabled = !disabled
            info.isClickable = !disabled
            info.contentDescription = resolveAccessibilityLabel()

            if (!disabled) {
                // Leave the standard click available to activate the row.
                val menuAction = if (hasPrimaryPress) AccessibilityNodeInfo.ACTION_LONG_CLICK
                    else AccessibilityNodeInfo.ACTION_CLICK
                info.addAction(
                    AccessibilityNodeInfo.AccessibilityAction(
                        menuAction, menuAccessibilityHint ?: DEFAULT_MENU_HINT
                    )
                )
            }

            // Expose the open/closed state so TalkBack can announce and drive it.
            if (isMenuShowing()) {
                info.addAction(AccessibilityNodeInfo.AccessibilityAction.ACTION_COLLAPSE)
            } else if (!disabled) {
                info.addAction(AccessibilityNodeInfo.AccessibilityAction.ACTION_EXPAND)
            }
        }

        override fun performAccessibilityAction(host: View, action: Int, args: Bundle?): Boolean {
            if (action == AccessibilityNodeInfo.ACTION_CLICK && hasPrimaryPress) return performClick()
            return when (action) {
                AccessibilityNodeInfo.ACTION_CLICK, AccessibilityNodeInfo.ACTION_EXPAND -> {
                    if (disabled || menuItems.isEmpty()) return false
                    open()
                    true
                }
                AccessibilityNodeInfo.ACTION_COLLAPSE -> {
                    close()
                    true
                }
                else -> super.performAccessibilityAction(host, action, args)
            }
        }
    }

    /**
     * Label precedence mirrors iOS: explicit prop, then the selected item, then `title`.
     * Falls back to the child content so the trigger is never announced nameless.
     */
    private fun resolveAccessibilityLabel(): CharSequence? {
        accessibilityLabelProp?.takeIf { it.isNotEmpty() }?.let { return it }

        selectedItemIdentifier?.let { selected ->
            flatItems.firstOrNull { it.identifier == selected && isSelected(selected) }?.let { item ->
                // Fall through rather than return an empty name: setMenuItems stores an
                // absent title as "", so a selected item with neither a label nor a title
                // would otherwise leave the trigger announced with no name at all.
                val resolved = item.accessibilityLabel?.takeIf { it.isNotEmpty() }
                    ?: item.title.takeIf { it.isNotEmpty() }
                if (resolved != null) {
                    return resolved
                }
            }
        }

        if (title.isNotEmpty()) {
            return title
        }

        return flattenChildText().takeIf { it.isNotEmpty() }
    }

    /**
     * Starts at the content views, never at this view: reading our own contentDescription
     * here would feed the value we just derived back into the derivation.
     *
     * On Android the JS wrapper renders MenuView as an absolutely-positioned overlay with
     * the app's content as a SIBLING rather than a child (see `src/index.tsx`), so this
     * view usually has no children at all. Fall back to the siblings in that case.
     */
    private fun flattenChildText(): String {
        val sources: List<View> = if (childCount > 0) {
            (0 until childCount).map { getChildAt(it) }
        } else {
            (parent as? ViewGroup)
                ?.let { p -> (0 until p.childCount).map { p.getChildAt(it) } }
                // Never another MenuView: their descriptions are themselves derived, so
                // including them makes each pass swallow and re-swallow the others.
                ?.filter { it !== this && it !is MenuView }
                ?: emptyList()
        }

        return sources
            .map { textOf(it) }
            .filter { it.isNotEmpty() }
            .joinToString(" ")
            .take(MAX_DERIVED_LABEL_CHARS)
    }

    private fun textOf(view: View): String {
        if (view is TextView && !view.text.isNullOrEmpty()) {
            return view.text.toString()
        }
        view.contentDescription?.takeIf { it.isNotEmpty() }?.let { return it.toString() }
        if (view is ViewGroup) {
            return (0 until view.childCount)
                .map { textOf(view.getChildAt(it)) }
                .filter { it.isNotEmpty() }
                .joinToString(" ")
        }
        return ""
    }

    /**
     * Mirrors the resolved label onto the View itself. The AccessibilityDelegate already sets
     * it on the node, but TalkBack and inspection tooling also read View.contentDescription,
     * and RN leaves it null whenever the app supplied no explicit accessibilityLabel.
     */
    private fun syncContentDescription() {
        val resolved = resolveAccessibilityLabel()
        if (contentDescription?.toString() != resolved?.toString()) {
            contentDescription = resolved
        }
    }

    /**
     * Collapses the trigger to a single screen-reader element by hiding the content views,
     * which this view already announces.
     *
     * A native backstop for the `importantForAccessibility` prop the JS wrapper already sets,
     * so the behaviour does not depend on that wrapper surviving view flattening.
     *
     * Safe to walk siblings because the JS wrapper is marked `collapsable={false}`, so this
     * view's parent is always that wrapper and never the surrounding screen.
     *
     * To verify this, dump the COMPRESSED hierarchy — `uiautomator dump --compressed`, the
     * tree a screen reader actually walks. A plain `uiautomator dump` deliberately includes
     * views that are not important for accessibility, so the hidden content still shows up
     * there and looks like a failure.
     */
    private fun hideContentFromAccessibility() {
        val targets: List<View> = if (childCount > 0) {
            (0 until childCount).map { getChildAt(it) }
        } else {
            (parent as? ViewGroup)
                ?.let { p -> (0 until p.childCount).map { p.getChildAt(it) } }
                ?.filter { it !== this && it !is MenuView }
                ?: emptyList()
        }

        targets.forEach { view ->
            if (view.importantForAccessibility != IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS) {
                view.importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
            }
        }
    }

    fun setAccessibilityLabelProp(label: String?) {
        this.accessibilityLabelProp = label
        syncContentDescription()
    }

    fun setMenuAccessibilityHint(hint: String?) {
        this.menuAccessibilityHint = hint
    }

    fun setEnforceMinimumTouchTarget(enforce: Boolean) {
        this.enforceMinimumTouchTarget = enforce
        requestLayout()
    }

    /**
     * Grows the *touch* area to at least 48dp via a TouchDelegate on the parent. Layout is
     * untouched, so nothing moves on screen — only hit-testing changes (WCAG 2.2 target size).
     */
    override fun onLayout(changed: Boolean, left: Int, top: Int, right: Int, bottom: Int) {
        super.onLayout(changed, left, top, right, bottom)
        applyMinimumTouchTarget()
        hideContentFromAccessibility()
        // Resolved here, not at prop time: the child-text fallback depends on text React
        // Native lays out asynchronously.
        syncContentDescription()
    }

    private fun applyMinimumTouchTarget() {
        val parentView = parent as? View ?: return
        if (!enforceMinimumTouchTarget) {
            parentView.touchDelegate = null
            return
        }

        val minPx = (MIN_TOUCH_TARGET_DP * resources.displayMetrics.density).toInt()
        val widthDeficit = maxOf(0, minPx - width)
        val heightDeficit = maxOf(0, minPx - height)
        if (widthDeficit == 0 && heightDeficit == 0) {
            // Clear, don't just skip: a delegate installed while the view was smaller would
            // otherwise keep its stale oversized rect once the view grows past the minimum.
            parentView.touchDelegate = null
            return
        }

        val rect = android.graphics.Rect()
        getHitRect(rect)
        rect.inset(-widthDeficit / 2, -heightDeficit / 2)
        parentView.touchDelegate = android.view.TouchDelegate(rect, this)
    }

    override fun onViewAdded(child: View) {
        super.onViewAdded(child)
        // This view already intercepts every touch, so children are never interactive and
        // are decorative to a screen reader — the trigger itself carries the announcement.
        // `labelFromChildren` still reads their text directly for the label fallback.
        child.importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
    }

    override fun onInterceptTouchEvent(ev: android.view.MotionEvent?): Boolean {
        // Intercept all touch events to handle them at the parent level
        return true
    }

    fun setActivationMode(mode: String?) {
        longPress = mode == "longPress"
        updateDisabledState()
    }

    // Let View handle long-press timing, movement and cancellation by scrolling.
    override fun performLongClick(): Boolean {
        if (!longPress || disabled) return false
        showMenu()
        return true
    }

    override fun performClick(): Boolean {
        if (disabled || isMenuShowing() || menuItems.isEmpty()) return false
        if (longPress && !hasPrimaryPress) return false
        super.performClick()
        if (longPress) sendMenuEvent("onPrimaryPress") else showMenu()
        return true
    }

    fun setAndroidDisplayMode(mode: String?) {
        this.androidDisplayMode = mode
    }
    
    fun setColor(color: String?) {
        // Store text color for potential future use with child views
        textColor = color
    }

    fun setCheckedColor(color: String?) {
        color?.let {
            try {
                Color.parseColor(it) // Validate color format
                checkedColor = it
            } catch (e: IllegalArgumentException) {
                // Handle invalid color format, keep default
            }
        }
    }

    fun setUncheckedColor(color: String?) {
        color?.let {
            try {
                Color.parseColor(it) // Validate color format
                uncheckedColor = it
            } catch (e: IllegalArgumentException) {
                // Handle invalid color format, keep default
            }
        }
    }

    fun setSelectedIdentifier(selectedIdentifier: String?) {
        this.selectedItemIdentifier = selectedIdentifier
        updateChecks()
        // The announced label is derived from the selection, so it must be recomputed here:
        // a prop change alone does not trigger a layout pass.
        syncContentDescription()
    }

    fun setDisabled(disabled: Boolean) {
        this.disabled = disabled
        if (disabled) close()
        updateDisabledState()
    }

    private fun updateDisabledState() {
        isClickable = !disabled
        isLongClickable = longPress && !disabled
        isFocusable = !disabled
    }

    fun setTitle(title: String?) {
        this.title = title ?: ""
        syncContentDescription()
    }

    fun setThemeVariant(themeVariant: String?) {
        this.themeVariant = themeVariant ?: "system"
    }

    private fun isDarkMode(): Boolean {
        return when (themeVariant) {
            "dark" -> true
            "light" -> false
            else -> {
                val currentNightMode = context.resources.configuration.uiMode and android.content.res.Configuration.UI_MODE_NIGHT_MASK
                currentNightMode == android.content.res.Configuration.UI_MODE_NIGHT_YES
            }
        }
    }

    private fun getBackgroundColor(): Int {
        return if (isDarkMode()) {
            Color.parseColor("#1C1C1E") // iOS Dark Gray
        } else {
            Color.WHITE
        }
    }

    private fun getTextColor(): Int {
        return if (isDarkMode()) {
            Color.WHITE
        } else {
            Color.BLACK
        }
    }

    fun setMultiple(value: Boolean) {
        if (multiple == value) return
        multiple = value
        refreshLevel()
    }

    fun setMenuItems(items: ReadableArray?) {
        val flat = mutableListOf<MenuEntry>()
        val roots = mutableListOf<MenuEntry>()
        val checked = mutableSetOf<String>()
        val mixed = mutableSetOf<String>()
        for (i in 0 until (items?.size() ?: 0)) {
            val raw = items?.getMap(i) ?: continue
            val entry = MenuEntry(raw)
            val parent = if (raw.hasKey("parent")) raw.getInt("parent") else 0
            (flat.getOrNull(parent - 1)?.children ?: roots).add(entry)
            if (raw.flag("mixed")) mixed.add(entry.identifier)
            else if (raw.flag("checked")) checked.add(entry.identifier)
            flat.add(entry)
        }

        val itemsChanged = menuItems != roots
        if (currentPopup != null && roots.isNotEmpty() && (itemsChanged || checkedItems != checked || mixedItems != mixed)) {
            // The system popup snapshots rows on open and cannot display a mixed indicator.
            // Hand it off once at the end of this prop transaction.
            presentationDirty = true
        }
        mixedItems = mixed
        checkedItems = checked
        if (itemsChanged) {
            // TalkBack also needs the replacement for a disabled status row
            // (e.g. loading to empty). Only enabled rows get keyboard focus.
            val wasDisabled = content != null && currentItems().none { !it.disabled && !it.isSection }
            menuItems = roots
            flatItems = flat
            // Preserve a valid submenu path when the app replaces its items.
            val previous = path.map { it.identifier }
            path.clear()
            for (id in previous) {
                val next = currentItems().find {
                    it.identifier == id && !it.disabled && !it.isSection && it.children.isNotEmpty()
                } ?: break
                path.add(next)
            }
            if (roots.isEmpty()) close() else refreshLevel(
                preserveScroll = path.size == previous.size,
                focusNewRows = wasDisabled
            )
        } else {
            // Updating checkmarks in place keeps scroll position and accessibility focus.
            updateChecks()
        }
        syncContentDescription()
    }

    // Expand only inline sections. Real submenus still own a separate navigation level.
    private fun currentItems(): List<MenuEntry> {
        val level = path.lastOrNull()?.children ?: menuItems
        if (level.none { it.isSection }) return level
        val rows = mutableListOf<MenuEntry>()
        fun append(entries: List<MenuEntry>) {
            for (entry in entries) {
                rows.add(entry)
                if (entry.isSection) append(entry.children)
            }
        }
        append(level)
        return rows
    }

    private fun isSelected(id: String) = id in checkedItems

    private fun updateChecks() {
        rowUpdates.forEach { it() }
    }

    private fun navigateBack(): Boolean {
        if (path.isEmpty()) return false
        path.removeAt(path.lastIndex)
        refreshLevel()
        return true
    }

    private var pendingScrollY = 0
    private var typedPrefix = ""
    private var lastTypedAt = 0L

    private fun handleTypeahead(host: ViewGroup, event: KeyEvent): Boolean {
        if (event.action != KeyEvent.ACTION_DOWN || event.isCanceled) return false
        if (event.keyCode == KeyEvent.KEYCODE_SHIFT_LEFT || event.keyCode == KeyEvent.KEYCODE_SHIFT_RIGHT) {
            return false
        }
        val code = event.unicodeChar
        val active = typedPrefix.isNotEmpty() && event.eventTime - lastTypedAt < 700
        val searchSpace = active && code == ' '.code
        // Dead keys have a negative code. Leave shortcuts and activation keys to Android.
        if (event.isCtrlPressed || event.isAltPressed || event.isMetaPressed ||
            code <= 0 || Character.isISOControl(code) || (!searchSpace && Character.isSpaceChar(code))) {
            typedPrefix = ""
            return false
        }

        val key = String(Character.toChars(code)).lowercase()
        val extend = active && typedPrefix != key
        typedPrefix = if (extend) typedPrefix + key else key
        lastTypedAt = event.eventTime

        // Inline children share this level. Only a fresh or repeated letter skips the current match.
        val items = currentItems()
        val focused = host.findFocus()?.tag
        val index = items.indexOfFirst { it.identifier == focused }
        val start = if (extend && index >= 0) index else index + 1
        for (offset in items.indices) {
            val item = items[(start + offset) % items.size]
            if (item.disabled || item.isSection || !item.title.trimStart().lowercase().startsWith(typedPrefix)) continue
            val row = host.findViewWithTag<View>(item.identifier) ?: continue
            // Re-requesting focus alone won't scroll an already focused row back into view.
            if (row.isFocused) {
                row.requestRectangleOnScreen(Rect(0, 0, row.width, row.height), true)
            } else {
                row.requestFocus()
            }
            return true
        }
        typedPrefix = ""
        // Preserve the usual Space action if no enabled title continues with a space.
        return !searchSpace
    }

    private fun refreshLevel(preserveScroll: Boolean = false, focusNewRows: Boolean = false) {
        val host = content ?: return
        typedPrefix = ""
        val needsFocus = !preserveScroll || focusNewRows
        val keyboard = (host.hasFocus() || needsFocus) && !host.isInTouchMode
        // Back can hold keyboard focus even when all items are disabled.
        val previousTarget = if (preserveScroll && keyboard) host.findFocus()?.tag else null
        // A second prop transaction can replace a new scroll view before its first layout.
        pendingScrollY = if (preserveScroll) maxOf(pendingScrollY, host.getChildAt(0)?.scrollY ?: 0) else 0
        rowUpdates.clear()
        host.removeAllViews()
        host.addView(createModalMenuView())
        anchoredMenu?.let { positionPopup(it, host) }
        if (host.isAttachedToWindow && (keyboard || needsFocus)) {
            focusMenuAction(host, keyboard, previousTarget)
        }
    }

    private fun menuDismissed() {
        typedPrefix = ""
        pendingScrollY = 0
        path.clear()
        rowUpdates.clear()
        content = null
        sendMenuEvent("onMenuClose")
        returnAccessibilityFocusToTrigger()
    }

    private var currentDialog: Dialog? = null
    private var currentPopup: android.widget.PopupMenu? = null
    
    fun open() {
        if (!disabled) {
            showMenu()
        }
    }

    fun close() {
        currentDialog?.dismiss()
        currentPopup?.dismiss()
        anchoredMenu?.dismiss()
    }

    private fun isMenuShowing(): Boolean = currentDialog?.isShowing == true || currentPopup != null || anchoredMenu != null

    override fun onDetachedFromWindow() {
        // Dismiss before the host window goes away, otherwise Android leaks the window
        close()
        super.onDetachedFromWindow()
    }

    private fun showMenu() {
        // A second menu would orphan the first one's reference, leaving it undismissable
        if (disabled || menuItems.isEmpty() || isMenuShowing()) {
            return
        }
        // Dialog posts its dismissal listener. A synchronous close/open pair
        // must finish the old session before the new one starts loading.
        currentDialog?.let { dialogDismissed(it) }

        // A platform PopupMenu always dismisses on click. Use our native rows
        // for persistent actions, nested levels, and custom checked indicators.
        val tooltip = androidDisplayMode == "tooltip"
        if (tooltip && !hasPreview && !multiple && menuAlignment == "auto" &&
            androidMenuWidth <= 0 && androidMenuMaxHeight <= 0 && androidMenuCornerRadius < 0 &&
            androidMenuElevation < 0 && menuOffsetX == 0 && menuOffsetY == 0 &&
            mixedItems.isEmpty() && menuItems.none {
                it.role == "checkbox" || it.role == "radio" || !it.subtitle.isNullOrEmpty() ||
                    it.children.isNotEmpty() || it.keepOpenOnSelect || it.tintColor != null ||
                    it.androidIcon != null || it.iconUri != null
            }) {
            showTooltipMenu()
            return
        }

        showCustomMenu(tooltip)
        menuOpened()
    }

    private fun showCustomMenu(tooltip: Boolean) {
        val host = object : FrameLayout(context) {
            override fun dispatchKeyEvent(event: KeyEvent): Boolean {
                if (handleTypeahead(this, event)) return true
                val backKey = if (layoutDirection == LAYOUT_DIRECTION_RTL)
                    KeyEvent.KEYCODE_DPAD_RIGHT else KeyEvent.KEYCODE_DPAD_LEFT
                val escape = event.keyCode == KeyEvent.KEYCODE_ESCAPE
                if (escape || (event.keyCode == backKey && path.isNotEmpty())) {
                    if (event.action == KeyEvent.ACTION_UP && !event.isCanceled && !navigateBack()) close()
                    return true
                }
                return super.dispatchKeyEvent(event)
            }


            override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
                val cap = if (androidMenuMaxHeight > 0) dp(androidMenuMaxHeight.coerceAtLeast(96)) else Int.MAX_VALUE
                val limit = if (MeasureSpec.getMode(heightMeasureSpec) == MeasureSpec.UNSPECIFIED)
                    cap else minOf(cap, MeasureSpec.getSize(heightMeasureSpec))
                super.onMeasure(widthMeasureSpec, if (limit == Int.MAX_VALUE) heightMeasureSpec
                    else MeasureSpec.makeMeasureSpec(limit, MeasureSpec.AT_MOST))
            }
        }
        host.layoutDirection = layoutDirection
        content = host
        refreshLevel()
        if (tooltip) showAnchoredMenu(host) else showDialogMenu(host)
    }

    private fun showAnchoredMenu(host: FrameLayout) {
        val popup = PopupWindow(host, 0, ViewGroup.LayoutParams.WRAP_CONTENT, true)
        anchoredMenu = popup
        popup.setBackgroundDrawable(android.graphics.drawable.GradientDrawable().apply {
            setColor(getBackgroundColor())
            cornerRadius = this@MenuView.radius
        })
        if (isReduceMotionEnabled()) popup.animationStyle = 0
        popup.isOutsideTouchable = true
        popup.setOnDismissListener {
            anchoredMenu = null
            menuDismissed()
        }
        positionPopup(popup, host)
    }

    private fun positionPopup(popup: PopupWindow, host: FrameLayout) {
        val popupWidth = minOf(dp(if (androidMenuWidth > 0) androidMenuWidth.coerceAtLeast(160) else 280),
            resources.displayMetrics.widthPixels)
        val popupElevation = dp(if (androidMenuElevation < 0) 8 else androidMenuElevation).toFloat()
        popup.elevation = popupElevation
        (popup.background as? android.graphics.drawable.GradientDrawable)?.cornerRadius = radius
        val rtl = layoutDirection == View.LAYOUT_DIRECTION_RTL
        val offset = when (menuAlignment) {
            "center" -> (width - popupWidth) / 2
            "end" -> if (rtl) 0 else width - popupWidth
            else -> if (rtl) width - popupWidth else 0
        }
        val x = offset + dp(menuOffsetX)
        val y = dp(menuOffsetY)
        val available = popup.getMaxAvailableHeight(this, y).coerceAtLeast(1)
        host.measure(
            MeasureSpec.makeMeasureSpec(popupWidth, MeasureSpec.EXACTLY),
            MeasureSpec.makeMeasureSpec(available, MeasureSpec.AT_MOST)
        )
        if (popup.isShowing) {
            (host.parent as? View)?.elevation = popupElevation
            popup.update(this, x, y, popupWidth, host.measuredHeight)
        } else {
            popup.width = popupWidth
            popup.height = host.measuredHeight
            popup.showAsDropDown(this, x, y, Gravity.LEFT)
        }
    }

    private var defaultDialogElevation = 0f

    private fun sizeDialog(window: android.view.Window) {
        val available = (resources.displayMetrics.widthPixels - dp(24)).coerceAtLeast(1)
        val width = if (androidMenuWidth > 0) minOf(available, dp(androidMenuWidth.coerceAtLeast(160))) else available
        window.setElevation(if (androidMenuElevation < 0) defaultDialogElevation else dp(androidMenuElevation).toFloat())
        window.setLayout(width, WindowManager.LayoutParams.WRAP_CONTENT)
    }

    // Apply both preview fields together, including when a system popup is
    // already visible and needs to hand off to a custom anchored menu.
    fun applyPresentationChanges() {
        if (!presentationDirty && !previewDirty) return
        val rebuildPreview = previewDirty
        previewDirty = false
        presentationDirty = false
        currentPopup?.let { systemPopup ->
            // PopupMenu has no positioning API. Switch surfaces without firing a close/open pair.
            systemPopup.setOnDismissListener(null)
            currentPopup = null
            systemPopup.dismiss()
            showCustomMenu(tooltip = true)
            return
        }
        val host = content ?: return
        if (rebuildPreview && path.isEmpty()) refreshLevel(preserveScroll = true)
        (host.getChildAt(0)?.background as? android.graphics.drawable.GradientDrawable)?.cornerRadius = radius
        host.requestLayout()
        anchoredMenu?.let { positionPopup(it, host) }
        currentDialog?.window?.let { sizeDialog(it) }
    }

    private fun showTooltipMenu() {
        // Apply theme wrapper for PopupMenu
        val contextThemeWrapper = android.view.ContextThemeWrapper(
            context, 
            if (isDarkMode()) android.R.style.Theme_DeviceDefault_NoActionBar
            else android.R.style.Theme_DeviceDefault_Light_NoActionBar
        )
        
        val popup = android.widget.PopupMenu(contextThemeWrapper, this)
        currentPopup = popup
        
        val items = menuItems
        var group = 0
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.P) {
            popup.menu.setGroupDividerEnabled(true)
        }
        items.forEachIndexed { index, item ->
            val title = item.title
            val identifier = item.identifier
            val destructive = item.destructive
            
            if (index > 0 && item.separatorBefore) group++
            val menuItem = popup.menu.add(group, index, index, title)
            menuItem.isEnabled = !item.disabled
            
            val titleColor = if (destructive) Color.RED else item.color
            if (titleColor != null && menuItem.isEnabled) {
                val spannableTitle = android.text.SpannableString(title)
                spannableTitle.setSpan(
                    android.text.style.ForegroundColorSpan(titleColor),
                    0,
                    spannableTitle.length,
                    android.text.Spannable.SPAN_INCLUSIVE_INCLUSIVE
                )
                menuItem.title = spannableTitle
            }
            
            // Handle selection state
            if (isSelected(identifier)) {
                menuItem.isCheckable = true
                menuItem.isChecked = true
            }

            // Let a per-item accessibilityLabel override what TalkBack reads (API 26+).
            val itemLabel = item.accessibilityLabel?.takeIf { it.isNotEmpty() }
            if (itemLabel != null &&
                android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.O
            ) {
                menuItem.contentDescription = itemLabel
            }
        }
        
        // Force show icons/checkmarks if possible (requires internal API or Android Q+)
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.Q) {
            popup.setForceShowIcon(true)
        }
        
        popup.setOnMenuItemClickListener { menuItem ->
            val index = menuItem.itemId
            if (menuItem.isEnabled && index in items.indices) {
                val item = items[index]
                selectMenuItem(item.identifier, item.title)
                true
            } else {
                false
            }
        }
        
        popup.setOnDismissListener {
            currentPopup = null
            sendMenuEvent("onMenuClose")
        }
        
        popup.show()
        menuOpened()
    }

    private fun showDialogMenu(dialogView: View) {
        
        currentDialog = Dialog(context).apply {
            setContentView(dialogView)
            setCancelable(true)
            setOnKeyListener { _, key, event ->
                if (key != KeyEvent.KEYCODE_BACK || path.isEmpty()) false
                else {
                    if (event.action == KeyEvent.ACTION_UP) navigateBack()
                    true
                }
            }
            
            // Set dialog to appear at bottom with side margins
            window?.let { window ->
                window.setBackgroundDrawable(ColorDrawable(Color.TRANSPARENT))
                window.setGravity(Gravity.BOTTOM)
                
                defaultDialogElevation = window.decorView.elevation
                sizeDialog(window)

                // Add slide up animation, unless the user asked for reduced motion
                window.setWindowAnimations(if (isReduceMotionEnabled()) 0 else android.R.style.Animation_Dialog)
            }

            // Name the window so TalkBack announces what just opened.
            val menuName = title.takeIf { it.isNotEmpty() } ?: resolveAccessibilityLabel()
            setTitle(menuName)
            if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.P) {
                dialogView.accessibilityPaneTitle = menuName
            }

            setOnDismissListener { dialogDismissed(this) }
        }

        currentDialog?.show()
    }

    private fun dialogDismissed(dialog: Dialog) {
        if (currentDialog !== dialog) return
        currentDialog = null
        menuDismissed()
    }

    /**
     * TalkBack focus would otherwise be stranded on the dismissed window, so hand it back to
     * the trigger the user activated.
     */
    private fun returnAccessibilityFocusToTrigger() {
        post {
            if (!isMenuShowing()) {
                performAccessibilityAction(AccessibilityNodeInfo.ACTION_ACCESSIBILITY_FOCUS, null)
            }
        }
    }

    /** Honours the system "remove animations" accessibility setting. */
    private fun isReduceMotionEnabled(): Boolean {
        return try {
            android.provider.Settings.Global.getFloat(
                context.contentResolver,
                android.provider.Settings.Global.TRANSITION_ANIMATION_SCALE,
                1f
            ) == 0f
        } catch (e: Exception) {
            false
        }
    }
    
    private fun createModalMenuView(): View {
        val menuItems = currentItems()
        val title = path.lastOrNull()?.title ?: this.title
        val container = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            )
            
            // Set background with rounded corners - based on theme
            val drawable = android.graphics.drawable.GradientDrawable().apply {
                setColor(getBackgroundColor())
                cornerRadius = this@MenuView.radius
            }
            background = drawable
        }
        
        // Header
        if (title.isNotEmpty() || path.isNotEmpty()) {
            val headerText = TextView(context).apply {
                minimumHeight = dp(48)
                text = title
                if (path.isNotEmpty()) {
                    val rtl = this@MenuView.layoutDirection == View.LAYOUT_DIRECTION_RTL
                    text = if (rtl) "$title  ›" else "‹  $title"
                    contentDescription = context.getString(R.string.react_native_menus_back, title)
                    accessibilityDelegate = object : View.AccessibilityDelegate() {
                        override fun onInitializeAccessibilityNodeInfo(host: View, info: AccessibilityNodeInfo) {
                            super.onInitializeAccessibilityNodeInfo(host, info)
                            info.className = Button::class.java.name
                        }
                    }
                    tag = backHeaderTag
                    isFocusable = true
                    setOnClickListener { navigateBack() }
                }
                setTextColor(getTextColor())
                textSize = 18f
                setPadding(60, 40, 60, 40)
                gravity = android.view.Gravity.CENTER
                setTypeface(null, android.graphics.Typeface.BOLD)
            }
            container.addView(headerText)
            
            // Add separator after title
            val separator = View(context).apply {
                layoutParams = LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    (0.5f * resources.displayMetrics.density).toInt().coerceAtLeast(1)
                )
                setBackgroundColor(if (isDarkMode()) Color.parseColor("#38383A") else Color.parseColor("#E0E0E0"))
            }
            container.addView(separator)
        }
        
        // Create a ScrollView to contain the items with dynamic height
        val displayMetrics = context.resources.displayMetrics
        // Max 90% of screen height - allows near full screen, only scrolls when content exceeds this
        val maxScrollHeight = (displayMetrics.heightPixels * 0.9).toInt()
        
        val scrollView = object : ScrollView(context) {
            override fun onLayout(changed: Boolean, left: Int, top: Int, right: Int, bottom: Int) {
                super.onLayout(changed, left, top, right, bottom)
                if (pendingScrollY > 0 && this@MenuView.content?.getChildAt(0) === this) {
                    scrollTo(0, pendingScrollY)
                    pendingScrollY = 0
                }
            }

            override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
                val available = if (MeasureSpec.getMode(heightMeasureSpec) == MeasureSpec.UNSPECIFIED)
                    maxScrollHeight else minOf(maxScrollHeight, MeasureSpec.getSize(heightMeasureSpec))
                super.onMeasure(widthMeasureSpec, MeasureSpec.makeMeasureSpec(available, MeasureSpec.AT_MOST))
            }
        }.apply {
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            )
            isVerticalScrollBarEnabled = true
            scrollBarStyle = View.SCROLLBARS_INSIDE_OVERLAY
            isFillViewport = false
        }
        
        // Selection is controlled by JS. A RadioGroup would also consume arrow keys.
        val rows = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(60, 20, 60, 20)
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            )
        }
        
        // Keep the preview in the scrollable content so actions remain reachable
        // on small screens and at large font scales.
        if (path.isEmpty() && hasPreview) {
            val heading = previewTitle
            val body = previewBody
            rows.addView(LinearLayout(context).apply {
                orientation = LinearLayout.VERTICAL
                setPaddingRelative(dp(8), dp(12), dp(8), dp(16))
                if (heading.isNotBlank()) addView(TextView(context).apply {
                    text = heading
                    setTextColor(getTextColor())
                    textSize = 17f
                    setTypeface(null, android.graphics.Typeface.BOLD)
                    maxLines = 2
                    ellipsize = android.text.TextUtils.TruncateAt.END
                    if (android.os.Build.VERSION.SDK_INT >= 28) isAccessibilityHeading = true
                })
                if (body.isNotBlank()) addView(TextView(context).apply {
                    text = body
                    setTextColor(getTextColor())
                    textSize = 15f
                    setPaddingRelative(0, dp(4), 0, 0)
                    maxLines = 4
                    ellipsize = android.text.TextUtils.TruncateAt.END
                })
            })
            rows.addView(View(context).apply {
                setBackgroundColor(if (isDarkMode()) 0x33FFFFFF else 0x22000000)
            }, LinearLayout.LayoutParams.MATCH_PARENT, dp(1))
        }

        menuItems.forEachIndexed { index, item ->
            if (item.isSection) {
                if (item.title.isNotEmpty()) rows.addView(TextView(context).apply {
                    text = item.title
                    setTextColor(getTextColor())
                    textSize = 14f
                    setTypeface(null, android.graphics.Typeface.BOLD)
                    setPaddingRelative(0, dp(12), 0, dp(4))
                    isFocusable = false
                    if (android.os.Build.VERSION.SDK_INT >= 28) isAccessibilityHeading = true
                    // A heading has no click action to carry its hint.
                    val label = item.accessibilityLabel?.takeIf { it.isNotBlank() }
                    val hint = item.accessibilityHint?.takeIf { it.isNotBlank() }
                    contentDescription = if (hint == null) label else "${label ?: item.title}, $hint"
                    accessibilityDelegate = object : View.AccessibilityDelegate() {
                        override fun onInitializeAccessibilityNodeInfo(host: View, info: AccessibilityNodeInfo) {
                            super.onInitializeAccessibilityNodeInfo(host, info)
                            info.viewIdResourceName = item.testID?.ifEmpty { null } ?: item.identifier
                        }
                    }
                })
                return@forEachIndexed
            }
            val enabled = !item.disabled
            val submenu = item.children.isNotEmpty()
            val indicator = when {
                submenu || item.role == "action" -> null
                item.role == "checkbox" -> CheckBox(context)
                item.role == "radio" -> RadioButton(context)
                multiple -> CheckBox(context)
                else -> RadioButton(context)
            }
            indicator?.apply {
                isEnabled = enabled
                isChecked = isSelected(item.identifier)
                layoutParams = LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.WRAP_CONTENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT
                )
                
                // Custom tinting
                val colorStateList = android.content.res.ColorStateList(
                    arrayOf(
                        intArrayOf(android.R.attr.state_checked),
                        intArrayOf(-android.R.attr.state_checked)
                    ),
                    intArrayOf(
                        item.tintColor ?: Color.parseColor(checkedColor),
                        Color.parseColor(uncheckedColor)
                    )
                )
                buttonTintList = colorStateList

                // Only the row handles clicks, including taps on the indicator.
                isClickable = false
                isFocusable = false
                // Hide from accessibility as the container will represent the item
                importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
            }
            
            val itemContainer = LinearLayout(context).apply {
                orientation = LinearLayout.HORIZONTAL
                layoutParams = LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT
                ).apply {
                    setMargins(0, 16, 0, 16)
                }
                gravity = Gravity.CENTER_VERTICAL
                tag = item.identifier
                importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_YES
                isEnabled = enabled
                isFocusable = enabled
                if (!enabled) alpha = 0.4f
                // WCAG 2.2 target size: rows are the primary controls inside the menu.
                minimumHeight = (MIN_TOUCH_TARGET_DP * resources.displayMetrics.density).toInt()

                if (enabled) {
                    setOnFocusChangeListener { row, focused ->
                        row.setBackgroundColor(if (focused) 0x303B82F6 else Color.TRANSPARENT)
                    }
                    if (submenu) setOnKeyListener { row, key, event ->
                        val forwardKey = if (row.layoutDirection == View.LAYOUT_DIRECTION_RTL)
                            KeyEvent.KEYCODE_DPAD_LEFT else KeyEvent.KEYCODE_DPAD_RIGHT
                        if (key != forwardKey) false else {
                            if (event.action == KeyEvent.ACTION_UP && !event.isCanceled) row.performClick()
                            true
                        }
                    }
                }
                if (enabled) setOnClickListener {
                    if (submenu) {
                        path.add(item)
                        refreshLevel()
                    } else {
                        selectMenuItem(item.identifier, item.title)
                        if (!item.keepOpenOnSelect) close()
                    }
                }

                // The row is the accessible item, so announce it as one node rather than
                // letting TalkBack read the title and subtitle as separate stray text.
                val itemLabel = item.accessibilityLabel?.takeIf { it.isNotEmpty() }
                val itemHint = item.accessibilityHint?.takeIf { it.isNotEmpty() }
                val itemSubtitle = item.subtitle?.takeIf { it.isNotEmpty() }
                val destructive = item.destructive

                contentDescription = buildString {
                    append(itemLabel ?: item.title)
                    if (itemLabel == null && itemSubtitle != null) {
                        append(", ")
                        append(itemSubtitle)
                    }
                    if (destructive) {
                        append(", ")
                        append(DESTRUCTIVE_ANNOUNCEMENT)
                    }
                }

                // Expose the entire row as a single button, checkbox or radio button.
                accessibilityDelegate = object : View.AccessibilityDelegate() {
                    override fun onInitializeAccessibilityNodeInfo(host: View, info: AccessibilityNodeInfo) {
                        super.onInitializeAccessibilityNodeInfo(host, info)
                        val mixed = item.identifier in mixedItems
                        val legacyMixed = mixed && android.os.Build.VERSION.SDK_INT < 30
                        info.className = when {
                            indicator == null || legacyMixed -> Button::class.java.name
                            mixed -> CheckBox::class.java.name
                            else -> indicator.javaClass.name
                        }
                        info.isCheckable = indicator != null && !legacyMixed
                        info.isChecked = !mixed && indicator?.isChecked == true
                        info.isSelected = info.isChecked
                        // Surface the test id the way React Native does for `testID`
                        // (ReactAccessibilityDelegate sets viewIdResourceName), so black-box
                        // E2E tools see it as resource-id instead of it polluting
                        // contentDescription. Defaults to the item's own identifier.
                        val itemTestID = item.testID?.takeIf { it.isNotEmpty() }
                            ?: item.identifier.takeIf { it.isNotEmpty() }
                        if (itemTestID != null) {
                            info.viewIdResourceName = itemTestID
                        }
                        if (enabled && itemHint != null) {
                            info.addAction(
                                AccessibilityNodeInfo.AccessibilityAction(
                                    AccessibilityNodeInfo.ACTION_CLICK,
                                    itemHint
                                )
                            )
                        }
                    }
                }
            }

            val pixels = dp(item.iconSize)
            // A malformed URL from a loader must not prevent the menu opening.
            val request = item.iconUri?.let { source ->
                try {
                    val uri = ImageSource(context, source).uri
                    if (uri.scheme == null) null else ImageRequestBuilder.newBuilderWithSource(uri)
                        .setResizeOptions(ResizeOptions(pixels, pixels))
                        .build()
                } catch (_: IllegalArgumentException) {
                    null
                }
            }
            if (request != null) {
                val image = SimpleDraweeView(context).apply {
                    layoutParams = LinearLayout.LayoutParams(pixels, pixels).apply { marginEnd = dp(12) }
                    importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO
                    if (item.iconCircular) hierarchy.roundingParams = RoundingParams.asCircle()
                    controller = Fresco.newDraweeControllerBuilder().setImageRequest(request).build()
                }
                itemContainer.addView(image)
            } else item.androidIcon?.let { name ->
                val system = name.startsWith("android:")
                val resName = name.removePrefix("android:")
                val pkg = if (system) "android" else context.packageName
                if (resName.matches(Regex("[a-zA-Z0-9_]+"))) {
                    val id = resources.getIdentifier(resName, "drawable", pkg)
                    if (id != 0) {
                        itemContainer.addView(android.widget.ImageView(context).apply {
                            layoutParams = LinearLayout.LayoutParams(pixels, pixels).apply {
                                marginEnd = (12 * displayMetrics.density).toInt()
                            }
                            setImageResource(id)
                            item.tintColor?.let { setColorFilter(it) }
                            importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO
                        })
                    }
                }
            }

            // Text Container (Title + Subtitle)
            val textContainer = LinearLayout(context).apply {
                orientation = LinearLayout.VERTICAL
                layoutParams = LinearLayout.LayoutParams(
                    0,
                    LinearLayout.LayoutParams.WRAP_CONTENT,
                    1.0f
                )
                // The row already carries the full announcement; without this TalkBack
                // would read the title and subtitle a second time as loose text.
                importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
            }

            val titleView = TextView(context).apply {
                text = item.title
                textSize = 16f
                
                val isDestructive = item.destructive
                if (isDestructive) {
                    setTextColor(Color.parseColor("#FF3B30"))
                } else {
                    setTextColor(item.color ?: getTextColor())
                }
            }
            textContainer.addView(titleView)

            val subtitle = item.subtitle
            if (!subtitle.isNullOrEmpty()) {
                val subtitleView = TextView(context).apply {
                    text = subtitle
                    textSize = 14f
                    setTextColor(if (isDarkMode()) Color.LTGRAY else Color.DKGRAY)
                    setPadding(0, 4, 0, 0)
                }
                textContainer.addView(subtitleView)
            }

            itemContainer.addView(textContainer)
            if (submenu) {
                itemContainer.addView(TextView(context).apply {
                    text = if (this@MenuView.layoutDirection == View.LAYOUT_DIRECTION_RTL) "‹" else "›"
                    textSize = 24f
                    setTextColor(item.tintColor ?: getTextColor())
                    importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO
                })
            } else if (indicator != null) {
                itemContainer.addView(indicator)
                val standardMark = indicator.buttonDrawable
                val standardTint = indicator.buttonTintList
                val label = itemContainer.contentDescription
                var showingMixed = false
                // Keep the focusable row attached when a controlled selection changes.
                val update: () -> Unit = {
                    val checked = isSelected(item.identifier)
                    val mixed = item.identifier in mixedItems
                    val changed = indicator.isChecked != checked || mixed != showingMixed
                    indicator.isChecked = checked
                    if (mixed != showingMixed) {
                        showingMixed = mixed
                        val partial = context.getString(R.string.react_native_menus_mixed)
                        if (android.os.Build.VERSION.SDK_INT >= 30) {
                            itemContainer.stateDescription = if (mixed) partial else null
                        } else {
                            itemContainer.contentDescription = if (mixed) "$label, $partial" else label
                        }
                        if (mixed) {
                            indicator.setButtonDrawable(R.drawable.react_native_menus_mixed)
                            indicator.buttonTintList = android.content.res.ColorStateList.valueOf(
                                item.tintColor ?: Color.parseColor(checkedColor)
                            )
                        } else {
                            indicator.buttonDrawable = standardMark
                            indicator.buttonTintList = standardTint
                        }
                    }
                    // The row owns the accessibility node. Changing its hidden
                    // indicator alone leaves the previous radio choice cached.
                    if (changed && itemContainer.isAttachedToWindow) {
                        itemContainer.sendAccessibilityEvent(AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED)
                    }
                }
                rowUpdates.add(update)
                update()
            }

            rows.addView(itemContainer)
            
            // Add divider between items (except after the last item)
            if (index < menuItems.size - 1) {
                val startsGroup = menuItems[index + 1].separatorBefore
                val divider = View(context).apply {
                    layoutParams = LinearLayout.LayoutParams(
                        LinearLayout.LayoutParams.MATCH_PARENT,
                        ((if (startsGroup) 4f else 0.5f) * resources.displayMetrics.density).toInt().coerceAtLeast(1)
                    ).apply {
                        setMargins(0, 8, 0, 8)
                    }
                    setBackgroundColor(if (isDarkMode()) Color.parseColor("#38383A") else Color.parseColor("#E0E0E0"))
                }
                rows.addView(divider)
            }
        }
        
        // Scroll the heading with the actions so a tall title cannot consume the viewport.
        container.addView(rows)
        
        // Add some bottom padding for better visual spacing
        val bottomSpacer = View(context).apply {
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                20
            )
        }
        container.addView(bottomSpacer)
        
        scrollView.background = container.background
        container.background = null
        scrollView.addView(container)
        return scrollView
    }

    private fun focusMenuAction(host: ViewGroup, keyboard: Boolean, previousTarget: Any? = null) {
        fun findTarget(): View? {
            // Exclude the Back header on entry, independently of touch mode.
            previousTarget?.let { tag ->
                host.findViewWithTag<View>(tag)?.takeIf { it.isEnabled }?.let { return it }
            }
            val items = currentItems()
            val initial = items.firstOrNull { !it.isSection && !it.disabled }
                ?: items.firstOrNull { !it.isSection } ?: return null
            return host.findViewWithTag<View>(initial.identifier)
        }

        // Restore immediately so another prop transaction can capture the same focused row.
        if (keyboard && host.isAttachedToWindow) findTarget()?.takeIf { it.isEnabled }?.requestFocus()
        host.post {
            if (content !== host || !host.isAttachedToWindow) return@post
            // A prop transaction can rebuild the rows between opening and this callback.
            val target = findTarget() ?: return@post
            if (keyboard && !host.isInTouchMode && target.isEnabled && !target.hasFocus()) target.requestFocus()
            val manager = context.getSystemService(Context.ACCESSIBILITY_SERVICE) as android.view.accessibility.AccessibilityManager
            if (manager.isTouchExplorationEnabled) {
                // Disabled rows can still be read. Keep keyboard focus on enabled actions only.
                target.performAccessibilityAction(AccessibilityNodeInfo.ACTION_ACCESSIBILITY_FOCUS, null)
            }
        }
    }

    private fun menuOpened() {
        content?.let { focusMenuAction(it, !isInTouchMode) }
        if (openHaptic) performHapticFeedback(android.view.HapticFeedbackConstants.VIRTUAL_KEY)
        sendMenuEvent("onMenuOpen")
    }

    private fun selectMenuItem(identifier: String, title: String) {
        typedPrefix = ""
        if (selectionHaptic) performHapticFeedback(android.view.HapticFeedbackConstants.CLOCK_TICK)
        sendMenuSelection(identifier, title)
    }

    private fun sendMenuSelection(identifier: String, title: String) {
        val event: WritableMap = Arguments.createMap().apply {
            putString("identifier", identifier)
            putString("title", title)
        }
        
        sendMenuEvent("onMenuSelect", event)
    }

    private fun sendMenuEvent(name: String, event: WritableMap = Arguments.createMap()) {
        (context as ReactContext).getJSModule(RCTEventEmitter::class.java)
            .receiveEvent(id, name, event)
    }

    companion object {
        private val backHeaderTag = Any()
        /** WCAG 2.2 minimum target size, in dp. Applied to hit-testing only. */
        private const val MIN_TOUCH_TARGET_DP = 48f
        private const val DEFAULT_MENU_HINT = "Opens a menu"
        private const val DESTRUCTIVE_ANNOUNCEMENT = "destructive"

        /** Backstop so a derived label can never become an unbounded wall of text. */
        private const val MAX_DERIVED_LABEL_CHARS = 200
    }
}
