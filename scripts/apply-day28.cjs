// Day 28: adds the ChronoAI icon, splash screen, notification icon and the
// time-picker contrast fix to YOUR app.json, keeping everything else
// (including the EAS project link that the first build added).
// Run once from the app folder:  node scripts/apply-day28.cjs
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'app.json');
const config = JSON.parse(fs.readFileSync(file, 'utf8'));
const expo = config.expo;

expo.icon = './assets/icon.png';
expo.android = expo.android || {};
expo.android.adaptiveIcon = {
  foregroundImage: './assets/adaptive-icon.png',
  backgroundImage: './assets/adaptive-background.png',
  backgroundColor: '#635BFF',
};

const nameOf = (p) => (Array.isArray(p) ? p[0] : p);
// Remove duplicate plugin entries (keep the one with settings).
const seen = new Map();
for (const p of expo.plugins || []) {
  const name = nameOf(p);
  if (!seen.has(name) || Array.isArray(p)) seen.set(name, p);
}
const plugins = [...seen.values()];
const set = (name, options) => {
  const i = plugins.findIndex((p) => nameOf(p) === name);
  if (i >= 0) plugins[i] = [name, options];
  else plugins.push([name, options]);
};
const get = (name) => {
  const p = plugins.find((x) => nameOf(x) === name);
  return Array.isArray(p) ? p[1] : {};
};

set('expo-notifications', { ...get('expo-notifications'), icon: './assets/notification-icon.png', color: '#635BFF' });

const picker = get('@react-native-community/datetimepicker');
picker.android = picker.android || {};
picker.android.timePicker = {
  ...(picker.android.timePicker || {}),
  // Light mode shows white digits on the header; dark mode shows dark digits, so use a light lavender there.
  headerBackground: { light: '#635BFF', dark: '#C9C4FF' },
};
set('@react-native-community/datetimepicker', picker);

set('expo-splash-screen', {
  image: './assets/splash-icon.png',
  imageWidth: 140,
  backgroundColor: '#F8F9FC',
  dark: { image: './assets/splash-icon.png', backgroundColor: '#0D111C' },
});

expo.plugins = plugins;
fs.writeFileSync(file, JSON.stringify(config, null, 2) + '\n');
console.log('✓ app.json updated: icon, adaptive icon, splash screen, notification icon, time-picker contrast.');
console.log(`  EAS project link kept: ${expo.extra?.eas?.projectId ? 'yes' : 'none found (EAS will ask to link on the next build)'}`);
console.log(`  Plugins: ${plugins.map(nameOf).join(', ')}`);
