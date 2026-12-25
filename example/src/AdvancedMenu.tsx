import { useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import {
  getMenuCapabilities,
  MenuView,
  type MenuItem,
} from 'react-native-menus';

const capabilities = getMenuCapabilities();

const filters: readonly MenuItem[] = [
  {
    identifier: 'pinned',
    role: 'checkbox',
    title: 'Pinned',
    subtitle: 'Keep at the top',
    iosSymbol: 'pin.fill',
    androidIcon: 'android:btn_star_big_on',
    iconSize: 20,
    color: '#A04408',
    tintColor: '#D56B13',
  },
  {
    identifier: 'unread',
    role: 'checkbox',
    title: 'Unread',
    iosSymbol: 'envelope.badge.fill',
    androidIcon: 'android:ic_dialog_email',
    iconSize: 20,
    color: '#2456BE',
    tintColor: '#2456BE',
  },
  {
    identifier: 'labels',
    title: 'Labels',
    iosSymbol: 'tag',
    androidIcon: 'android:ic_menu_agenda',
    iconSize: 20,
    children: [
      {
        identifier: 'work',
        title: 'Work',
        iosSymbol: 'briefcase',
        androidIcon: 'android:ic_menu_manage',
        iconSize: 20,
        color: '#087864',
        tintColor: '#087864',
      },
      {
        identifier: 'personal',
        title: 'Personal',
        iosSymbol: 'person',
        androidIcon: 'android:ic_menu_myplaces',
        iconSize: 20,
        color: '#7645B5',
        tintColor: '#7645B5',
      },
      {
        identifier: 'shared',
        title: 'Shared',
        disabled: true,
        iosSymbol: 'person.2',
      },
      {
        identifier: 'priority',
        title: 'Priority',
        accessibilityHint: 'Select one or both priority filters',
        displayInline: true,
        separatorBefore: true,
        children: [
          {
            identifier: 'urgent',
            title: 'Urgent',
            iosSymbol: 'flag.fill',
            tintColor: '#C23231',
          },
          { identifier: 'low', title: 'Low', iosSymbol: 'flag' },
        ],
      },
    ],
  },
  {
    identifier: 'sort',
    title: 'Sort',
    iosSymbol: 'arrow.up.arrow.down',
    children: [
      { identifier: 'date', title: 'Date', role: 'radio' },
      { identifier: 'name', title: 'Name', role: 'radio' },
    ],
  },
  {
    identifier: 'done',
    title: 'Done',
    role: 'action',
    separatorBefore: true,
    keepOpenOnSelect: false,
  },
];

const partialFilters = filters.map((item) =>
  item.identifier === 'unread' ? { ...item, state: 'mixed' as const } : item
);

const alignments = ['start', 'center', 'end'] as const;

export default function AdvancedMenu() {
  const [partial, setPartial] = useState(true);
  const [selected, setSelected] = useState(['pinned']);
  const [sort, setSort] = useState('date');
  const [alignment, setAlignment] =
    useState<(typeof alignments)[number]>('end');
  const [tooltip, setTooltip] = useState(true);
  const [visible, setVisible] = useState(false);
  return (
    <View style={styles.card}>
      <Text style={styles.heading} accessibilityRole="header">
        Inbox filters
      </Text>
      <Text style={styles.description}>
        {capabilities.supportsKeepOpenOnSelect
          ? 'Choose filters and a sort order, then tap Done.'
          : 'Reopen to choose another filter.'}
      </Text>
      <Text style={styles.caption}>Menu alignment</Text>
      <View style={styles.controls}>
        {alignments.map((value) => (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityState={{ selected: alignment === value }}
            style={[styles.option, alignment === value && styles.active]}
            onPress={() => setAlignment(value)}
          >
            <Text
              style={[styles.optionText, alignment === value && styles.chosen]}
            >
              {value}
            </Text>
          </Pressable>
        ))}
      </View>
      {Platform.OS === 'android' && (
        <View style={styles.row}>
          <Text style={styles.description}>Anchored tooltip</Text>
          <Switch
            accessibilityLabel="Anchored tooltip"
            value={tooltip}
            onValueChange={setTooltip}
          />
        </View>
      )}
      <MenuView
        accessibilityLabel={`Filter messages, ${selected.length} selected, sorted by ${sort}`}
        menuAlignment={alignment}
        menuOffsetY={4}
        androidMenuWidth={tooltip ? 310 : undefined}
        androidMenuMaxHeight={460}
        androidMenuCornerRadius={16}
        androidMenuElevation={10}
        iosElementSize="large"
        androidDisplayMode={tooltip ? 'tooltip' : 'dialog'}
        menuItems={partial ? partialFilters : filters}
        selectedIdentifiers={[...selected, sort]}
        keepOpenOnSelect
        hapticFeedback="selection"
        hapticOnOpen
        onMenuOpen={() => setVisible(true)}
        onMenuClose={() => setVisible(false)}
        onMenuSelect={({ nativeEvent: { identifier } }) => {
          if (identifier === 'done') return;
          if (identifier === 'date' || identifier === 'name') {
            setSort(identifier);
            return;
          }
          if (identifier === 'unread') setPartial(false);
          setSelected((ids) =>
            ids.includes(identifier)
              ? ids.filter((id) => id !== identifier)
              : [...ids, identifier]
          );
        }}
      >
        <View style={styles.trigger}>
          <Text style={styles.triggerText}>Filter messages</Text>
          <Text style={styles.count}>{selected.length} selected</Text>
        </View>
      </MenuView>
      <Text testID="filter-status" style={styles.status}>
        {visible ? 'Open' : 'Closed'} ·{' '}
        {selected
          .map((id) => id.charAt(0).toUpperCase() + id.slice(1))
          .join(', ') || 'No filters'}{' '}
        · Sort by {sort}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#304FCC', borderRadius: 24, padding: 20, gap: 10 },
  heading: {
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.6,
    color: 'white',
  },
  description: { fontSize: 15, color: '#E1E9FF' },
  caption: { fontSize: 14, fontWeight: '600', color: 'white', marginTop: 10 },
  controls: {
    flexDirection: 'row',
    backgroundColor: '#203DAF',
    borderRadius: 14,
    padding: 4,
    marginBottom: 4,
  },
  option: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
  },
  active: { backgroundColor: '#E0E7FF' },
  optionText: {
    textTransform: 'capitalize',
    color: 'white',
    fontWeight: '600',
    fontSize: 15,
  },
  chosen: { color: '#203DAF' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    marginBottom: 4,
  },
  trigger: {
    backgroundColor: 'white',
    padding: 14,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
  },
  triggerText: { color: '#142351', fontWeight: '700', fontSize: 16 },
  count: {
    backgroundColor: '#D4F6ED',
    color: '#10594D',
    fontWeight: '600',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    fontSize: 13,
  },
  status: { color: '#E1E9FF', marginTop: 3 },
});
