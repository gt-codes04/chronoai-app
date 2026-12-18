import { Ionicons } from '@expo/vector-icons';
import { Redirect, useRouter } from 'expo-router';
import React, { useMemo, useRef, useState } from 'react';
import { Pressable, View, type TextInput } from 'react-native';
import { TextField } from '../src/components/forms/TextField';
import { AppText } from '../src/components/ui/AppText';
import { Button } from '../src/components/ui/Button';
import { AuthScreen, FormMessage, SwitchLine } from '../src/features/auth/AuthScreen';
import { useAuth } from '../src/store/AuthProvider';
import { useTheme } from '../src/theme/ThemeProvider';
import { fonts, radius } from '../src/theme/tokens';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** 0–4: length 8+, length 12+, mixed case, has a number or symbol. */
function passwordScore(pw: string): number {
  if (!pw) return 0;
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) s++;
  return pw.length < 8 ? Math.min(s, 1) : s;
}
const STRENGTH = ['Too short', 'Weak', 'Okay', 'Strong', 'Very strong'];

function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export default function RegisterScreen() {
  const router = useRouter();
  const { session, signUp, configured } = useAuth();
  const { colors, shadows } = useTheme();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmSent, setConfirmSent] = useState(false);
  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const timezone = useMemo(deviceTimeZone, []);

  if (session) return <Redirect href="/" />;

  const score = passwordScore(password);
  const errors = {
    name: tried && !name.trim() ? 'Enter your name' : null,
    email: tried && !EMAIL.test(email.trim()) ? 'Enter a valid email address' : null,
    password: tried && password.length < 8 ? 'Use at least 8 characters' : null,
    agreed: tried && !agreed ? 'Please agree to continue' : null,
  };

  const submit = async () => {
    setTried(true);
    setError(null);
    if (!name.trim() || !EMAIL.test(email.trim()) || password.length < 8 || !agreed) return;
    setBusy(true);
    const result = await signUp(name, email, password, timezone);
    setBusy(false);
    if (result.error) setError(result.error);
    else if (result.needsConfirmation) setConfirmSent(true);
  };

  const meterColor = score >= 3 ? colors.success : score === 2 ? colors.warning : colors.danger;

  return (
    <AuthScreen
      blob="left"
      title="Create your account"
      subtitle="It takes a minute. Your calendar stays private to you."
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/login'))}
      footer={
        <>
          <Button label="Create account" onPress={submit} loading={busy} disabled={!configured || confirmSent} fullWidth style={[{ minHeight: 56, borderRadius: radius.md + 2 }, shadows.glow]} />
          <SwitchLine text="Already have an account?" action="Log in" onPress={() => router.replace('/login')} />
        </>
      }
    >
      <TextField
        label="Full name"
        value={name}
        onChangeText={setName}
        error={errors.name}
        placeholder="Your name"
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        returnKeyType="next"
        onSubmitEditing={() => emailRef.current?.focus()}
      />
      <TextField
        ref={emailRef}
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={errors.email}
        placeholder="you@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <TextField
        ref={passwordRef}
        label="Password"
        password
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        placeholder="At least 8 characters"
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="done"
      >
        {password ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 }} accessible accessibilityLabel={`Password strength: ${STRENGTH[score]}`}>
            {[1, 2, 3, 4].map((i) => (
              <View key={i} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: i <= score ? meterColor : colors.border }} />
            ))}
            <AppText variant="caption" style={{ fontFamily: fonts.bold, color: meterColor, marginLeft: 4 }}>
              {STRENGTH[score]}
            </AppText>
          </View>
        ) : null}
      </TextField>

      <View style={{ gap: 6 }}>
        <AppText variant="label" style={{ fontFamily: fonts.semibold, fontSize: 13 }}>
          Time zone
        </AppText>
        <View style={{ minHeight: 50, borderWidth: 1, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.surface, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Ionicons name="globe-outline" size={18} color={colors.textSecondary} />
          <AppText style={{ flex: 1, fontFamily: fonts.medium, fontSize: 15 }}>{timezone.replace(/_/g, ' ')}</AppText>
          <AppText variant="caption" color="textSecondary">
            detected
          </AppText>
        </View>
      </View>

      <Pressable
        onPress={() => setAgreed((a) => !a)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: agreed }}
        style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: 2 }}
      >
        <View
          style={{
            width: 22,
            height: 22,
            borderRadius: 7,
            backgroundColor: agreed ? colors.primary : colors.surface,
            borderWidth: agreed ? 0 : 1.5,
            borderColor: errors.agreed ? colors.danger : colors.border,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {agreed ? <Ionicons name="checkmark" size={15} color="#FFFFFF" /> : null}
        </View>
        <AppText color="textSecondary" style={{ flex: 1, fontSize: 13, lineHeight: 19 }}>
          I agree to the Terms of Service and Privacy Policy.
        </AppText>
      </Pressable>
      {errors.agreed ? (
        <AppText variant="caption" color="danger">
          {errors.agreed}
        </AppText>
      ) : null}

      {error ? <FormMessage tone="error" text={error} /> : null}
      {confirmSent ? <FormMessage tone="info" text={`We sent a confirmation link to ${email.trim()}. Open it, then come back and log in.`} /> : null}
    </AuthScreen>
  );
}
