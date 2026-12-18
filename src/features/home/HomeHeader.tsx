import React from 'react';
import { View } from 'react-native';
import { AppText } from '../../components/ui/AppText';
import { Avatar } from '../../components/ui/Avatar';
import { IconButton } from '../../components/ui/IconButton';
import { PressableScale } from '../../components/ui/PressableScale';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing } from '../../theme/tokens';
import { formatLongDate, greetingFor } from '../../utils/date';

interface HomeHeaderProps {
  name: string;
  now: Date;
  onProfile: () => void;
}

export function HomeHeader({ name, now, onProfile }: HomeHeaderProps) {
  const { scheme, toggleScheme } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
      <View style={{ flex: 1 }}>
        <AppText variant="label" color="textSecondary">
          {formatLongDate(now)}
        </AppText>
        <AppText variant="display" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
          {greetingFor(now)}, {name}
        </AppText>
      </View>
      {/* Quick theme switch for the design review; it moves to Profile later. */}
      <IconButton
        icon={scheme === 'dark' ? 'sunny-outline' : 'moon-outline'}
        accessibilityLabel={scheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        onPress={toggleScheme}
      />
      <PressableScale onPress={onProfile} accessibilityRole="button" accessibilityLabel="Open profile">
        <Avatar name={name} size={44} />
      </PressableScale>
    </View>
  );
}
