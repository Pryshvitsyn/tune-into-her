import { Pressable, type StyleProp, type ViewStyle } from 'react-native';

import { useInterface } from '../i18n/useInterface';
import { useApp } from '../context/AppContext';
import { useRef } from 'react';

import { BrandMark } from './BrandMark';

export function BrandHomeButton({ color, size = 36, style }: { color: string; size?: number; style?: StyleProp<ViewStyle> }) {
  const { preferences, updatePreferences } = useApp();
  const pending = useRef(false);
  const next = preferences.theme === 'dark' ? 'light' : 'dark';
  const copy = useInterface();
  return <Pressable pointerEvents="box-only" testID="brand-theme" accessibilityRole="button" accessibilityLabel={`${copy.appearance}: ${copy[next]}`}
    onPress={async () => {
      if (pending.current) return;
      pending.current = true;
      try { await updatePreferences({ theme: next }); } finally { pending.current = false; }
    }}
    style={[{ width: 44, height: 44, justifyContent: 'center', alignItems: 'center' }, style]}>
    <BrandMark color={color} size={size} />
  </Pressable>;
}
