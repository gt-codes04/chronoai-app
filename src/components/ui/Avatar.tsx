import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { fonts } from '../../theme/tokens';
import { AppText } from './AppText';

interface AvatarProps {
  name: string;
  size?: number;
  tone?: 'primary' | 'soft';
}

export function Avatar({ name, size = 40, tone = 'primary' }: AvatarProps) {
  const { colors } = useTheme();
  const initials = name
    .split(/\s+/)
    .map((p) => p.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return (
    <View
      accessible
      accessibilityLabel={name}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: tone === 'primary' ? colors.primary : colors.primarySoft,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <AppText
        style={{
          fontFamily: fonts.semibold,
          fontSize: size * 0.38,
          lineHeight: size * 0.5,
          color: tone === 'primary' ? colors.textOnPrimary : colors.primary,
        }}
      >
        {initials}
      </AppText>
    </View>
  );
}

/** Overlapping avatars, e.g. event attendees: "R P +2". */
export function AvatarGroup({ names, max = 3, size = 24 }: { names: string[]; max?: number; size?: number }) {
  const { colors } = useTheme();
  const shown = names.slice(0, max);
  const extra = names.length - shown.length;
  return (
    <View style={{ flexDirection: 'row' }} accessible accessibilityLabel={`With ${names.join(', ')}`}>
      {shown.map((n, i) => (
        <View key={n} style={{ marginLeft: i === 0 ? 0 : -8, borderWidth: 2, borderColor: colors.surface, borderRadius: size }}>
          <Avatar name={n} size={size} tone="soft" />
        </View>
      ))}
      {extra > 0 ? (
        <View
          style={{
            marginLeft: -8,
            width: size + 4,
            height: size + 4,
            borderRadius: size,
            backgroundColor: colors.surfaceMuted,
            borderWidth: 2,
            borderColor: colors.surface,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <AppText variant="caption" color="textSecondary" style={{ fontFamily: fonts.semibold, fontSize: 10 }}>
            +{extra}
          </AppText>
        </View>
      ) : null}
    </View>
  );
}
