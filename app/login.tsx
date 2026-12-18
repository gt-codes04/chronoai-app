import { Redirect, useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import type { TextInput } from 'react-native';
import { TextField } from '../src/components/forms/TextField';
import { Button } from '../src/components/ui/Button';
import { AuthScreen, FormMessage, SwitchLine } from '../src/features/auth/AuthScreen';
import { useAuth } from '../src/store/AuthProvider';
import { hasOnboarded } from '../src/store/onboarding';
import { useTheme } from '../src/theme/ThemeProvider';
import { radius } from '../src/theme/tokens';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginScreen() {
  const router = useRouter();
  const { session, signIn, configured } = useAuth();
  const { shadows } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const passwordRef = useRef<TextInput>(null);
  // First launch: show the welcome slides before the login form.
  const [onboarded, setOnboarded] = useState<boolean | null>(null);
  useEffect(() => {
    hasOnboarded().then(setOnboarded);
  }, []);

  if (session) return <Redirect href="/" />;
  if (onboarded === false) return <Redirect href="/welcome" />;
  if (onboarded === null) return null;

  const emailError = tried && !EMAIL.test(email.trim()) ? 'Enter a valid email address' : null;
  const passwordError = tried && !password ? 'Enter your password' : null;

  const submit = async () => {
    setTried(true);
    setError(null);
    if (!EMAIL.test(email.trim()) || !password) return;
    setBusy(true);
    const result = await signIn(email, password);
    setBusy(false);
    if (result.error) setError(result.error);
    // On success the auth state changes and this screen redirects to Home.
  };

  return (
    <AuthScreen
      showLogo
      title="Welcome back"
      subtitle="Log in to see today's schedule and pick up where you left off."
      footer={<SwitchLine text="New to ChronoAI?" action="Create an account" onPress={() => router.push('/register')} />}
    >
      {!configured ? (
        <FormMessage tone="error" text="The app isn't connected to Supabase yet. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_KEY to the app's .env file, then restart Expo." />
      ) : null}
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={emailError}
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
        error={passwordError}
        placeholder="Your password"
        autoCapitalize="none"
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      {error ? <FormMessage tone="error" text={error} /> : null}
      <Button label="Log in" onPress={submit} loading={busy} disabled={!configured} fullWidth style={[{ minHeight: 56, borderRadius: radius.md + 2 }, shadows.glow]} />
    </AuthScreen>
  );
}
