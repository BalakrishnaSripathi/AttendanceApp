import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  getTimingSettings,
  saveTimingSettings,
  validateTiming,
  type TimingSettings,
  type UserType,
} from '@/features/attendanceTiming/api';
import { RequirePermission } from '@/shared/auth/AuthGate';
import { AppButton } from '@/shared/components/AppButton';
import { AppInput } from '@/shared/components/AppInput';
import { AsyncState } from '@/shared/components/AsyncState';
import { GradientHeader } from '@/shared/components/GradientHeader';
import { useAsync } from '@/shared/hooks/useAsync';
import { useGoBack } from '@/shared/navigation/useGoBack';
import { cardShadow, colors } from '@/shared/theme';
import { prettyTime } from '@/shared/utils/dates';

export default function Route() {
  return (
    <RequirePermission permission="manageStaff">
      <AttendanceSettingsScreen />
    </RequirePermission>
  );
}

/** Admin → separate In / Out Time, late grace and switches for students and staff. */
function AttendanceSettingsScreen() {
  const goBack = useGoBack();
  const insets = useSafeAreaInsets();
  const state = useAsync(getTimingSettings);
  const byType = (type: UserType) => state.data?.find((row) => row.userType === type);

  return (
    <View className="flex-1 bg-canvas">
      <GradientHeader title="Attendance Settings" subtitle="In Time, Out Time and late grace" onBack={goBack} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingBottom: 32 + insets.bottom, gap: 16 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <AsyncState loading={state.loading && !state.data} error={state.error} onRetry={state.reload}>
            {byType('STUDENT') ? <SettingsCard title="Student Attendance Settings" settings={byType('STUDENT')!} /> : null}
            {byType('STAFF') ? <SettingsCard title="Staff Attendance Settings" settings={byType('STAFF')!} /> : null}
          </AsyncState>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function SettingsCard({ title, settings }: { title: string; settings: TimingSettings }) {
  const [saved, setSaved] = useState(settings);
  const [inTime, setInTime] = useState(settings.expectedInTime);
  const [outTime, setOutTime] = useState(settings.expectedOutTime);
  const [grace, setGrace] = useState(String(settings.graceMinutes));
  const [lateOn, setLateOn] = useState(settings.lateCalculationEnabled);
  const [restrictOn, setRestrictOn] = useState(settings.timingRestrictionsEnabled);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);

  // Any edit clears the previous result message.
  const edited =
    <T,>(set: (next: T) => void) =>
    (next: T) => {
      set(next);
      setMessage(null);
    };

  const save = async () => {
    const problem = validateTiming({ expectedInTime: inTime, expectedOutTime: outTime, grace });
    if (problem) {
      setMessage({ text: problem, ok: false });
      return;
    }
    setBusy(true);
    try {
      const next = await saveTimingSettings(settings.userType, {
        expectedInTime: inTime.trim(),
        expectedOutTime: outTime.trim(),
        graceMinutes: Number(grace),
        lateCalculationEnabled: lateOn,
        timingRestrictionsEnabled: restrictOn,
      });
      setSaved(next);
      setMessage({ text: 'Saved', ok: true });
    } catch (failure) {
      setMessage({ text: failure instanceof Error ? failure.message : 'Unable to save settings', ok: false });
    } finally {
      setBusy(false);
    }
  };

  return (
    <View className="rounded-2xl bg-white p-4" style={cardShadow}>
      <Text className="text-base font-bold text-ink">{title}</Text>
      <Text className="mb-3 mt-0.5 text-[11px] text-muted">
        Current: In {prettyTime(saved.expectedInTime)} · Out {prettyTime(saved.expectedOutTime)} · Grace{' '}
        {saved.graceMinutes} min · Late calculation {saved.lateCalculationEnabled ? 'on' : 'off'}
      </Text>

      <View className="flex-row" style={{ gap: 12 }}>
        <View className="flex-1">
          <AppInput label="Expected In Time" value={inTime} onChangeText={edited(setInTime)} placeholder="09:00" maxLength={5} />
        </View>
        <View className="flex-1">
          <AppInput label="Expected Out Time" value={outTime} onChangeText={edited(setOutTime)} placeholder="16:00" maxLength={5} />
        </View>
      </View>
      <AppInput
        label="Late grace period (minutes)"
        value={grace}
        onChangeText={edited(setGrace)}
        keyboardType="number-pad"
        maxLength={3}
      />
      <Text className="-mt-2 mb-3 text-[11px] text-muted">Use 24-hour time, e.g. 16:00 for 04:00 PM.</Text>

      <SwitchRow label="Enable late calculation" value={lateOn} onChange={edited(setLateOn)} />
      <SwitchRow label="Enable attendance timing restrictions" value={restrictOn} onChange={edited(setRestrictOn)} />

      {message ? (
        <Text className="mt-2 text-xs font-semibold" style={{ color: message.ok ? colors.success : colors.error }}>
          {message.text}
        </Text>
      ) : null}
      <View className="mt-3">
        <AppButton label={busy ? 'Saving…' : 'Save'} onPress={save} disabled={busy} />
      </View>
    </View>
  );
}

function SwitchRow({ label, value, onChange }: { label: string; value: boolean; onChange: (next: boolean) => void }) {
  return (
    <View className="flex-row items-center justify-between py-1.5">
      <Text className="mr-3 flex-1 text-sm text-ink">{label}</Text>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: colors.primary }} />
    </View>
  );
}
