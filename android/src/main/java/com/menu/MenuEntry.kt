package com.menu

import android.graphics.Color
import com.facebook.react.bridge.ReadableMap

internal data class MenuEntry(
    val identifier: String,
    val title: String,
    val role: String?,
    val androidIcon: String?,
    val iconUri: String?,
    val iconCircular: Boolean,
    val iconSize: Int,
    val subtitle: String?,
    val disabled: Boolean,
    val destructive: Boolean,
    val separatorBefore: Boolean,
    val displayInline: Boolean,
    val keepOpenOnSelect: Boolean,
    val color: Int?,
    val tintColor: Int?,
    val accessibilityLabel: String?,
    val accessibilityHint: String?,
    val testID: String?,
    val children: MutableList<MenuEntry> = mutableListOf()
) {
    val isSection: Boolean get() = displayInline && !disabled && children.isNotEmpty()

    constructor(item: ReadableMap) : this(
        identifier = item.getString("identifier").orEmpty(),
        title = item.getString("title").orEmpty(),
        role = item.getString("role"),
        androidIcon = item.getString("androidIcon")?.takeIf { it.isNotBlank() },
        iconUri = item.getString("iconUri")?.takeIf { it.isNotBlank() },
        iconCircular = item.flag("iconCircular"),
        iconSize = if (item.hasKey("iconSize") && !item.isNull("iconSize") && item.getInt("iconSize") > 0)
            item.getInt("iconSize").coerceIn(12, 48) else 22,
        subtitle = item.getString("subtitle"),
        disabled = item.flag("disabled"),
        destructive = item.flag("destructive"),
        separatorBefore = item.flag("separatorBefore"),
        displayInline = item.flag("displayInline"),
        keepOpenOnSelect = item.flag("keepOpenOnSelect"),
        color = item.hexColor("color"),
        tintColor = item.hexColor("tintColor"),
        accessibilityLabel = item.getString("accessibilityLabel"),
        accessibilityHint = item.getString("accessibilityHint"),
        testID = item.getString("testID")
    )
}

internal fun ReadableMap.flag(key: String) = hasKey(key) && !isNull(key) && getBoolean(key)

private fun ReadableMap.hexColor(key: String): Int? {
    val value = getString(key)?.removePrefix("#") ?: return null
    if (value.length != 6) return null
    return value.toIntOrNull(16)?.let { it or Color.BLACK }
}
