import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';

import { Screen } from '@/shared/components/Screen';
import { AppButton } from '@/shared/components/AppButton';
import { AppInput } from '@/shared/components/AppInput';
import { useAuth } from '@/shared/auth/AuthProvider';

type Role = 'STUDENT' | 'STAFF';

export default function LoginScreen() {
  const { signIn } = useAuth();
  const [role, setRole] = useState<Role>('STUDENT');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError(null);
    if (!username.trim() || !password) {
      setError('Enter your username and password.');
      return;
    }
    setBusy(true);
    try {
      const result = await signIn(role, username, password);
      router.push(
        `/(auth)/otp?role=${role}&identifier=${encodeURIComponent(result.identifier)}&message=${encodeURIComponent(result.message)}` as never,
      );
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Login failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <View className="mt-10 items-center">
        <View className="h-20 w-20 overflow-hidden rounded-3xl bg-white shadow-sm">
          <Image
            source={require('@/assets/images/mcp-logo.jpeg')}
            className="h-full w-full"
            resizeMode="cover"
          />
        </View>
        <Text className="mt-4 text-2xl font-bold text-slate-900">MCP Attendance</Text>
        <Text className="mt-1 text-center text-sm text-slate-500">
          Face-verified attendance for students and staff
        </Text>
      </View>

      <View className="mt-8 flex-row rounded-2xl bg-slate-100 p-1">
        {(['STUDENT', 'STAFF'] as Role[]).map((option) => {
          const active = role === option;
          return (
            <Pressable
              key={option}
              onPress={() => setRole(option)}
              className={`flex-1 items-center rounded-xl py-2.5 ${active ? 'bg-white shadow-sm' : ''}`}>
              <Text
                className={`text-xs font-semibold ${active ? 'text-brand' : 'text-slate-500'}`}>
                {option === 'STUDENT' ? 'Student' : 'Staff'}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View className="mt-6">
        <AppInput
          label={role === 'STUDENT' ? 'Email, mobile or login ID' : 'Email or mobile'}
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          placeholder="you@example.com"
        />
        <AppInput
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholder="Your password"
        />
        {error ? (
          <View className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2">
            <Text className="text-xs text-rose-700">{error}</Text>
          </View>
        ) : null}
        <AppButton label="Continue" onPress={submit} loading={busy} />
        <Text className="mt-3 text-center text-[11px] leading-5 text-slate-400">
          A one-time code will be sent to your registered email or mobile number.
        </Text>
      </View>
    </Screen>
  );
}
