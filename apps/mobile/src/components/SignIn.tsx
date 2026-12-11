import { useState } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { sendCode, verifyCode } from '../lib/auth';
import { colors, space } from '../lib/theme';
import { Button, ErrorText, Input, Muted } from './ui';

export function SignIn() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, padding: space.xl, justifyContent: 'center' }}>
      <View style={{ gap: space.md }}>
        <Text style={{ fontSize: 28, fontWeight: '700', color: colors.accent }}>Woodworks</Text>
        <Muted>Your projects, todo list and shopping list in the shop.</Muted>
        {step === 'email' ? (
          <>
            <Input
              value={email}
              onChangeText={setEmail}
              placeholder="Email"
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
            />
            <Button
              title="Email me a code"
              disabled={busy || !email.includes('@')}
              onPress={() => run(async () => (await sendCode(email.trim()), setStep('code')))}
            />
          </>
        ) : (
          <>
            <Muted>Enter the code we sent to {email}.</Muted>
            <Input value={code} onChangeText={setCode} placeholder="123456" keyboardType="number-pad" autoComplete="one-time-code" />
            <Button title="Sign in" disabled={busy || code.length < 6} onPress={() => run(() => verifyCode(email.trim(), code.trim()))} />
            <Button title="Use another email" variant="outline" onPress={() => setStep('email')} />
          </>
        )}
        <ErrorText error={error} />
      </View>
    </SafeAreaView>
  );
}
