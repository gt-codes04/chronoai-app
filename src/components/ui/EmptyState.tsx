import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing } from '../../theme/tokens';
import { AppText } from './AppText';
import { Button, type IconName } from './Button';
import { Card } from './Card';

interface EmptyStateProps {
  /** While true, shows a spinner and "Loading your events…" instead of the empty message. */
  loading?: boolean;
  icon?: IconName;
  title: string;
  text: string;
  actionLabel?: string;
  onAction?: () => void;
}

/** The card shown when a list has nothing in it (or is still loading). */
export function EmptyState({ loading, icon = 'calendar-clear-outline', title, text, actionLabel, onAction }: EmptyStateProps) {
  const { colors } = useTheme();
  if (loading) {
    return (
      <Card style={{ alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xl }} accessibilityLabel="Loading your events">
        <ActivityIndicator color={colors.primary} />
        <AppText variant="label" color="textSecondary">
          Loading your events…
        </AppText>
      </Card>
    );
  }
  return (
    <Card style={{ alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xl }}>
      <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={22} color={colors.primary} />
      </View>
      <AppText variant="bodyStrong">{title}</AppText>
      <AppText variant="label" color="textSecondary" style={{ textAlign: 'center', maxWidth: 280 }}>
        {text}
      </AppText>
      {actionLabel && onAction ? <Button label={actionLabel} icon="add" size="sm" onPress={onAction} /> : null}
    </Card>
  );
}
