import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { SignIn } from '../components/SignIn';
import { AuthProvider, useAuth } from '../lib/session';
import { colors } from '../lib/theme';
import { WorkshopProvider } from '../lib/workshop';

function Gate() {
  const auth = useAuth();
  if (auth.status === 'loading') return null;
  if (auth.status === 'signed_out') return <SignIn />;
  return (
    <WorkshopProvider>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />
    </WorkshopProvider>
  );
}

export default function RootLayout() {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000 } } }));
  return (
    <QueryClientProvider client={client}>
      <AuthProvider>
        <Gate />
        <StatusBar style="dark" />
      </AuthProvider>
    </QueryClientProvider>
  );
}
