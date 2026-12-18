import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform } from 'react-native';

/** True where the phone's own clock-dial time picker is available (Android). */
export const hasClockPicker = Platform.OS === 'android';

/**
 * Opens Android's clock-dial time picker (the same one Google Calendar uses).
 * Calls `onPick` with `day` set to the chosen hour and minute; does nothing on Cancel.
 */
export function openClockPicker(day: Date, value: Date, onPick: (time: Date) => void) {
  DateTimePickerAndroid.open({
    value,
    mode: 'time',
    display: 'clock',
    is24Hour: false,
    onChange: (event, picked) => {
      if (event.type !== 'set' || !picked) return;
      const d = new Date(day);
      d.setHours(picked.getHours(), picked.getMinutes(), 0, 0);
      onPick(d);
    },
  });
}
