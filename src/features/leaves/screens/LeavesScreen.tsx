import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getHolidays, type Holiday } from '@/features/holidays/mockHolidays';
import { applyLeave, cancelLeave, getMyLeaves } from '@/features/leaves/api';
import { LeaveCalendar } from '@/features/leaves/components/LeaveCalendar';
import { LeaveStatusBadge, leaveStatusMeta } from '@/features/leaves/components/LeaveStatusBadge';
import { selfConfig, type SelfKind } from '@/features/self/selfKind';
import { AppButton } from '@/shared/components/AppButton';
import { AsyncState } from '@/shared/components/AsyncState';
import { DateField } from '@/shared/components/DateField';
import { GradientHeader } from '@/shared/components/GradientHeader';
import { Icon } from '@/shared/components/Icon';
import { useAsync } from '@/shared/hooks/useAsync';
import { cardShadow, colors } from '@/shared/theme';
import type { LeaveType, LeaveView } from '@/shared/types';
import { daysBetween, numericDate, todayIso } from '@/shared/utils/dates';

const leaveTypes: { key: LeaveType; label: string }[] = [
  { key: 'SICK', label: 'Sick' },
  { key: 'PERSONAL', label: 'Personal' },
  { key: 'EMERGENCY', label: 'Emergency' },
  { key: 'OTHER', label: 'Other' },
];

export function LeavesScreen({ kind }: { kind: SelfKind }) {
  const state = useAsync<{ leaves: LeaveView[]; holidays: Holiday[] }>(async () => {
    const [leaves, holidays] = await Promise.all([getMyLeaves(kind), getHolidays()]);
    return { leaves, holidays };
  });
  const [selected, setSelected] = useState<string>(todayIso());
  const [formOpen, setFormOpen] = useState(false);
  const [actionId, setActionId] = useState<number | null>(null);
  const [listError, setListError] = useState<string | null>(null);

  const leaves = state.data?.leaves ?? [];
  const holidays = state.data?.holidays ?? [];

  const markers = useMemo(() => {
    const map: Record<string, string> = {};
    for (const holiday of state.data?.holidays ?? []) map[holiday.date] = colors.holiday;
    for (const leave of state.data?.leaves ?? []) {
      if (leave.status === 'CANCELLED') continue;
      for (const day of daysBetween(leave.fromDate, leave.toDate)) {
        map[day] = leaveStatusMeta[leave.status].color;
      }
    }
    return map;
  }, [state.data]);

  const selectedHoliday = holidays.find((holiday) => holiday.date === selected);
  const selectedLeave = leaves.find(
    (leave) => leave.status !== 'CANCELLED' && leave.fromDate <= selected && selected <= leave.toDate,
  );

  const cancel = async (id: number) => {
    setActionId(id);
    setListError(null);
    try {
      await cancelLeave(id, kind);
      state.reload();
    } catch (failure) {
      setListError(failure instanceof Error ? failure.message : 'Unable to cancel leave');
    } finally {
      setActionId(null);
    }
  };

  return (
    <View className="flex-1 bg-canvas">
      <GradientHeader title="Leaves" onBack={() => router.navigate(selfConfig[kind].routes.home as never)} />

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
        <View className="rounded-3xl bg-white p-4" style={cardShadow}>
          <LeaveCalendar markers={markers} selected={selected} onSelect={setSelected} />
          {selectedHoliday || selectedLeave ? (
            <View className="mt-3 rounded-xl bg-canvas px-3 py-2">
              <Text className="text-xs text-ink">
                {numericDate(selected)} ·{' '}
                {selectedHoliday
                  ? `Holiday: ${selectedHoliday.name}`
                  : `${selectedLeave!.leaveType} leave – ${leaveStatusMeta[selectedLeave!.status].label}`}
              </Text>
            </View>
          ) : null}
        </View>

        <Pressable
          onPress={() => setFormOpen(true)}
          style={({ pressed }) => [cardShadow, { opacity: pressed ? 0.85 : 1 }]}
          className="mt-4 flex-row items-center justify-center rounded-2xl bg-brand py-4">
          <Icon name="add" size={20} color={colors.white} />
          <Text className="ml-2 text-sm font-bold text-white">Apply Leave</Text>
        </Pressable>

        <Text className="mb-3 mt-6 text-base font-bold text-ink">Applied Leaves</Text>
        {listError ? <Text className="mb-2 text-xs text-danger">{listError}</Text> : null}
        <AsyncState
          loading={state.loading}
          error={state.error}
          onRetry={state.reload}
          empty={leaves.length === 0}
          emptyIcon="leaves"
          emptyLabel="You have not applied for leave yet.">
          <View className="gap-3">
            {leaves.map((leave) => (
              <View key={leave.id} className="rounded-2xl bg-white p-4" style={cardShadow}>
                <View className="flex-row items-start justify-between">
                  <View className="flex-1 pr-3">
                    <Text className="text-sm font-bold text-ink">
                      {numericDate(leave.fromDate)} – {numericDate(leave.toDate)}
                    </Text>
                    <Text className="mt-0.5 text-xs capitalize text-muted">
                      {leave.leaveType.toLowerCase()} leave
                    </Text>
                  </View>
                  <LeaveStatusBadge status={leave.status} />
                </View>
                <Text className="mt-2 text-xs leading-5 text-ink">{leave.reason}</Text>
                <Text className="mt-2 text-[11px] text-muted">
                  {leave.remarks ? `Remarks: ${leave.remarks}` : leaveStatusMeta[leave.status].description}
                </Text>
                {leave.status === 'PENDING' ? (
                  <View className="mt-3">
                    <AppButton
                      label="Cancel request"
                      variant="outline"
                      size="sm"
                      fullWidth={false}
                      loading={actionId === leave.id}
                      onPress={() => void cancel(leave.id)}
                    />
                  </View>
                ) : null}
              </View>
            ))}
          </View>
        </AsyncState>
      </ScrollView>

      <ApplyLeaveSheet
        kind={kind}
        visible={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmitted={() => {
          setFormOpen(false);
          state.reload();
        }}
      />
    </View>
  );
}

function ApplyLeaveSheet({
  kind,
  visible,
  onClose,
  onSubmitted,
}: {
  kind: SelfKind;
  visible: boolean;
  onClose: () => void;
  onSubmitted: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [leaveType, setLeaveType] = useState<LeaveType>('SICK');
  const [fromDate, setFromDate] = useState(todayIso());
  const [toDate, setToDate] = useState(todayIso());
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    if (toDate < fromDate) {
      setError('To date cannot be before From date.');
      return;
    }
    if (!reason.trim()) {
      setError('Please add a short reason for the leave.');
      return;
    }
    setBusy(true);
    try {
      await applyLeave({ fromDate, toDate, leaveType, reason: reason.trim() }, kind);
      setReason('');
      onSubmitted();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Unable to apply for leave');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 justify-end bg-black/40">
        <Pressable className="flex-1" onPress={onClose} />
        <View className="rounded-t-3xl bg-white px-5 pt-5" style={{ paddingBottom: insets.bottom + 20 }}>
          <View className="flex-row items-center justify-between">
            <Text className="text-lg font-bold text-ink">Apply Leave</Text>
            <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close">
              <Icon name="close" size={22} color={colors.textMuted} />
            </Pressable>
          </View>

          <Text className="mb-1.5 mt-4 text-[11px] font-semibold uppercase tracking-wide text-muted">Leave Type</Text>
          <View className="flex-row flex-wrap gap-2">
            {leaveTypes.map((option) => {
              const active = leaveType === option.key;
              return (
                <Pressable
                  key={option.key}
                  onPress={() => setLeaveType(option.key)}
                  className={`rounded-full px-4 py-2 ${active ? 'bg-brand' : 'border border-line bg-white'}`}>
                  <Text className={`text-xs font-semibold ${active ? 'text-white' : 'text-ink'}`}>{option.label}</Text>
                </Pressable>
              );
            })}
          </View>

          <View className="mt-4 flex-row gap-3">
            <DateField label="From Date" value={fromDate} minDate={todayIso()} onChange={setFromDate} />
            <DateField label="To Date" value={toDate} minDate={fromDate} onChange={setToDate} />
          </View>

          <Text className="mb-1.5 mt-4 text-[11px] font-semibold uppercase tracking-wide text-muted">Reason</Text>
          <TextInput
            value={reason}
            onChangeText={setReason}
            multiline
            numberOfLines={3}
            placeholder="Why do you need leave?"
            placeholderTextColor={colors.textMuted}
            className="rounded-xl border border-line bg-white px-4 py-3 text-sm text-ink"
            style={{ minHeight: 88, textAlignVertical: 'top' }}
          />

          {error ? <Text className="mt-2 text-xs text-danger">{error}</Text> : null}

          <View className="mt-5">
            <AppButton label="Submit" onPress={() => void submit()} loading={busy} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
