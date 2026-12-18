import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { useEvents } from '../../store/EventsProvider';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, spacing } from '../../theme/tokens';
import { AppText } from './AppText';

/** Red "can't reach the server" strip with tap-to-retry. Renders nothing when all is well. */
export function SyncBanner() {
  const { colors } = useTheme();
  const { status, syncError, refresh } = useEvents();
  const [retrying, setRetrying] = useState(false);
  if (status !== 'offline' || !syncError) return null;

  const retry = async () => {
    setRetrying(true);
    try {
      await refresh();
    } finally {
      setRetrying(false);
    }
  };

  return (
    <Pressable
      onPress={retry}
      disabled={retrying}
      accessibilityRole="button"
      accessibilityHint="Tries to reach the server again"
      style={{ flexDirection: 'row', gap: spacing.xs, alignItems: 'flex-start', padding: spacing.sm, borderRadius: radius.md, backgroundColor: colors.dangerSoft }}
    >
      <View style={{ marginTop: 1 }}>
        {retrying ? <ActivityIndicator size="small" color={colors.danger} /> : <Ionicons name="cloud-offline-outline" size={18} color={colors.danger} />}
      </View>
      <AppText style={{ flex: 1, fontSize: 14, lineHeight: 20, color: colors.danger }}>
        {retrying ? 'Trying again…' : `${syncError} Showing your saved events. Tap to retry.`}
      </AppText>
    </Pressable>
  );
}
