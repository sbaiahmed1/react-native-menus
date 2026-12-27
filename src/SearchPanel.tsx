import { memo, useCallback, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useColorScheme,
  useWindowDimensions,
  View,
} from 'react-native';
import type { SearchRow } from './menuSearch';
import type { SelectionOptions } from './menuItems';
import { useSearchResults } from './useSearchResults';
import { MenuIcon } from './MenuIcon';
import type { MenuSearchOptions, SearchDialogProps } from './withMenuSearch';

interface Props {
  Dialog: React.ComponentType<SearchDialogProps>;
  rows: SearchRow[];
  selection: SelectionOptions;
  label: string;
  options: MenuSearchOptions;
  theme?: 'light' | 'dark' | 'system';
  onDismiss: () => void;
  onSelect: (row: SearchRow) => void;
}

const light = {
  surface: '#ffffff',
  field: '#eef0f5',
  text: '#171a21',
  muted: '#596174',
  accent: '#2855ce',
  danger: '#bd2222',
  line: '#e5e8ef',
};
const dark = {
  surface: '#22252c',
  field: '#343842',
  text: '#f5f6fa',
  muted: '#c0c6d3',
  accent: '#a3c2ff',
  danger: '#ff9999',
  line: '#393d45',
};

export function SearchPanel({
  Dialog,
  rows,
  selection,
  label,
  options,
  theme,
  onDismiss,
  onSelect,
}: Props) {
  const system = useColorScheme();
  const { height, width } = useWindowDimensions();
  const colors =
    (theme && theme !== 'system' ? theme : system) === 'dark' ? dark : light;
  const [query, setQuery] = useState('');
  const input = useRef<React.ComponentRef<typeof TextInput>>(null);
  const focusInput = useCallback(() => input.current?.focus(), []);
  const list = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const { matches, message, retry } = useSearchResults(
    rows,
    query,
    options,
    selection
  );
  function change(text: string) {
    setQuery(text);
    list.current?.scrollTo({ y: 0, animated: false });
  }

  return (
    <Dialog label={label} onShow={focusInput} onDismiss={onDismiss}>
      <View style={[styles.overlay, width > height && styles.landscape]}>
        <Pressable
          accessible={false}
          tabIndex={-1}
          aria-hidden
          style={StyleSheet.absoluteFill}
          onPress={onDismiss}
        />
        <View style={styles.frame} pointerEvents="box-none">
          <View style={[styles.panel, { backgroundColor: colors.surface }]}>
            <View style={[styles.header, { borderColor: colors.line }]}>
              <View style={[styles.field, { backgroundColor: colors.field }]}>
                <TextInput
                  ref={input}
                  style={[styles.input, { color: colors.text }]}
                  placeholder={label}
                  placeholderTextColor={colors.muted}
                  accessibilityLabel={label}
                  returnKeyType="search"
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={query}
                  onChangeText={change}
                />
                {!!query && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={options.clearLabel || 'Clear search'}
                    onPress={() => {
                      change('');
                      focusInput();
                    }}
                    style={styles.clear}
                  >
                    <Text style={[styles.cross, { color: colors.muted }]}>
                      ×
                    </Text>
                  </Pressable>
                )}
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={onDismiss}
                style={styles.cancel}
              >
                <Text style={[styles.action, { color: colors.accent }]}>
                  {options.cancelLabel || 'Cancel'}
                </Text>
              </Pressable>
            </View>
            <ScrollView
              ref={list}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
            >
              {!matches.length && (
                <Text
                  accessibilityLiveRegion="polite"
                  style={[styles.empty, { color: colors.muted }]}
                >
                  {message || options.emptyText || 'No results'}
                </Text>
              )}
              {retry && (
                <Pressable
                  accessibilityRole="button"
                  style={styles.retry}
                  onPress={() => {
                    focusInput();
                    retry();
                  }}
                >
                  <Text style={[styles.action, { color: colors.accent }]}>
                    {options.retryLabel || 'Retry'}
                  </Text>
                </Pressable>
              )}
              {matches.map((row, index) => (
                <SearchResult
                  key={row.identifier}
                  row={row}
                  divider={index > 0}
                  colors={colors}
                  onSelect={onSelect}
                />
              ))}
            </ScrollView>
          </View>
        </View>
      </View>
    </Dialog>
  );
}

// Filtering keeps row references stable. Reuse matches while the query changes.
const SearchResult = memo(function Result({
  row,
  divider,
  colors,
  onSelect,
}: {
  row: SearchRow;
  divider: boolean;
  colors: typeof light;
  onSelect: Props['onSelect'];
}) {
  const checked = row.mixed ? 'mixed' : row.checked;
  const role = row.role === 'action' ? 'button' : row.role;
  const secondary = [row.path, row.subtitle].filter(Boolean).join(' · ');
  return (
    <Pressable
      testID={row.testID ?? row.identifier}
      disabled={row.disabled}
      accessibilityRole={role}
      {...(Platform.OS === 'web' &&
        role === 'radio' && {
          dataSet: { radioGroup: row.group },
        })}
      aria-disabled={!!row.disabled}
      aria-checked={role === 'button' ? undefined : checked}
      accessibilityLabel={row.accessibilityLabel}
      accessibilityHint={row.accessibilityHint}
      onPress={() => onSelect(row)}
      style={({ pressed }) => [
        styles.row,
        divider && styles.divider,
        { borderColor: colors.line },
        pressed && { backgroundColor: colors.field },
        row.disabled && styles.disabled,
      ]}
    >
      {!!row.icon && <MenuIcon item={row} />}
      <View style={styles.copy}>
        <Text
          style={[
            styles.title,
            {
              color: row.destructive ? colors.danger : colors.text,
            },
          ]}
        >
          {row.title}
        </Text>
        {!!secondary && (
          <Text style={[styles.detail, { color: colors.muted }]}>
            {secondary}
          </Text>
        )}
      </View>
      {!!checked && (
        <Text aria-hidden style={[styles.mark, { color: colors.accent }]}>
          {row.mixed ? '−' : '✓'}
        </Text>
      )}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 64 : 24,
    paddingBottom: 24,
  },
  landscape: { paddingTop: 8, paddingBottom: 8 },
  frame: { width: '100%', maxWidth: 480, flex: 1, maxHeight: 540 },
  panel: { borderRadius: 20, overflow: 'hidden', maxHeight: '100%' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingStart: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  field: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
  },
  input: {
    flex: 1,
    // Let the web input shrink so Clear stays inside the field beside Cancel.
    minWidth: 0,
    fontSize: 16,
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
  },
  clear: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cross: { fontSize: 24 },
  cancel: {
    paddingHorizontal: 14,
    minHeight: 48,
    justifyContent: 'center',
    maxWidth: '40%',
  },
  action: { fontSize: 16, fontWeight: '600' },
  row: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    minHeight: 52,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  retry: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    marginBottom: 8,
  },
  copy: { flex: 1 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth },
  title: { fontSize: 17 },
  detail: { marginTop: 3, fontSize: 14 },
  mark: { fontSize: 20, fontWeight: '600', marginStart: 12 },
  empty: { padding: 32, textAlign: 'center', fontSize: 16 },
  disabled: { opacity: 0.5 },
});
