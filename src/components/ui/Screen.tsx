import React from 'react';
import { ScrollView, View, type ScrollViewProps, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing } from '../../theme/tokens';
import { TAB_BAR_SPACE } from '../navigation/constants';

interface ScreenProps {
  children: React.ReactNode;
  scroll?: boolean;
  /** Extra space at the bottom so content clears the floating tab bar. */
  withTabBar?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  /** Pull-to-refresh, e.g. <RefreshControl />. */
  refreshControl?: ScrollViewProps['refreshControl'];
}

/** Standard screen wrapper: theme background, safe area, padding, scrolling. */
export function Screen({ children, scroll = true, withTabBar = true, contentStyle, refreshControl }: ScreenProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const bottom = (withTabBar ? TAB_BAR_SPACE : 0) + insets.bottom + spacing.xl;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top }}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[{ paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: bottom }, contentStyle]}
          showsVerticalScrollIndicator={false}
          refreshControl={refreshControl}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1, paddingHorizontal: spacing.lg, paddingBottom: bottom }, contentStyle]}>{children}</View>
      )}
    </View>
  );
}
