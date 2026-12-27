import { Image } from 'react-native';
import type { MenuItem } from './menuItems';

export function MenuIcon({ item }: { item: MenuItem }) {
  const size = Math.min(48, Math.max(12, item.iconSize || 22));
  const borderRadius = item.iconShape === 'circle' ? size / 2 : 0;
  return (
    <Image
      source={item.icon}
      accessible={false}
      aria-hidden
      resizeMode="cover"
      style={{
        width: size,
        height: size,
        borderRadius,
      }}
    />
  );
}
