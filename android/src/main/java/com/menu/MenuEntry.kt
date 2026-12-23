package com.menu

import android.graphics.Color
import com.facebook.react.bridge.ReadableMap

internal data class MenuEntry(
    val identifier: String,
    val title: String,
    val subtitle: String?,
    val disabled: Boolean,
    val destructive: Boolean,
    val separatorBefore: Boolean,
    val keepOpenOnSelect: Boolean,
    val color: Int?,
    val tintColor: Int?,
    val accessibilityLabel: String?,
    val accessibilityHint: String?,
    val testID: String?,
    val children: MutableList<MenuEntry> = mutableListOf()
) {
    constructor(item: ReadableMap) : this(
        identifier = item.getString("identifier").orEmpty(),
        title = item.getString("title").orEmpty(),
        subtitle = item.getString("subtitle"),
        disabled = item.flag("disabled"),
        destructive = item.flag("destructive"),
        separatorBefore = item.flag("separatorBefore"),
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
