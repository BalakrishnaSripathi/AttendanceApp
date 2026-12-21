import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';

import { getStaffMemberDay, type StaffMemberDay, type StaffMemberRow } from '@/features/staffAdmin/api';
import { RequirePermission } from '@/shared/auth/AuthGate';
import { AsyncState } from '@/shared/components/AsyncState';
import { Avatar } from '@/shared/components/Avatar';
import { DateField } from '@/shared/components/DateField';
import { GradientHeader } from '@/shared/components/GradientHeader';
import { Icon, type IconName } from '@/shared/components/Icon';
import { useAsync } from '@/shared/hooks/useAsync';
import { useGoBack } from '@/shared/navigation/useGoBack';
import { cardShadow, colors } from '@/shared/theme';
import { attendanceStatusLine, earlyDepartureText } from '@/shared/utils/attendanceStatus';
import { prettyTime, todayIso, workingHours } from '@/shared/utils/dates';

type Filter = 'ALL' | 'PRESENT' | 'ABSENT';

export default function Route() {
  return (
    <RequirePermission permission="manageStaff">
      <StaffAttendance />
    </RequirePermission>
  );
}

/** Every staff member's In / Out Time for a day, with history and biometric registration per person. */
function StaffAttendance() {
  const goBack = useGoBack();
  const [date, setDate] = useState(todayIso());
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('ALL');
  const state = useAsync<StaffMemberDay>(() => getStaffMemberDay(date));

  const firstFocus = useRef(true);
  const { reload } = state;
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      reload();
    }, [reload]),
  );

  const changeDate = (next: string) => {
    if (next > todayIso()) return;
    setDate(next);
    reload();
  };

  const data = state.data;
  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return (data?.staff ?? []).filter((row) => {
      if (filter === 'PRESENT' && !row.inTime) return false;
      if (filter === 'ABSENT' && row.inTime) return false;
      return !needle || row.name.toLowerCase().includes(needle) || row.staffId.toLowerCase().includes(needle);
    });
  }, [data, search, filter]);

  return (
    <View className="flex-1 bg-canvas">
      <GradientHeader title="Staff Attendance" subtitle="Attendance and biometric registration" onBack={goBack} />

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={false} onRefresh={reload} tintColor={colors.primary} />}>
        <View className="rounded-2xl bg-white p-4" style={cardShadow}>
          <DateField label="Date" value={date} onChange={changeDate} />
        </View>

        {data ? (
          <View className="mt-4 flex-row gap-3">
            <Stat label="Staff" value={data.totalStaff} color={colors.primary} />
            <Stat label="Present" value={data.present} color={colors.success} />
            <Stat label="Out" value={data.checkedOut} color={colors.teal} />
            <Stat label="Absent" value={data.absent} color={colors.error} />
          </View>
        ) : null}

        <View className="mt-4 flex-row items-center rounded-xl border border-line bg-white px-3" style={cardShadow}>
          <Icon name="search" size={18} color={colors.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search name or staff ID"
            placeholderTextColor="#94a3b8"
            autoCapitalize="none"
            autoCorrect={false}
            className="ml-2 flex-1 py-3 text-sm text-ink"
          />
        </View>

        <View className="mt-3 flex-row gap-2">
          {(['ALL', 'PRESENT', 'ABSENT'] as Filter[]).map((option) => (
            <Pressable
              key={option}
              onPress={() => setFilter(option)}
              className="rounded-full px-3 py-1.5"
              style={{ backgroundColor: filter === option ? colors.primary : colors.white }}>
              <Text className="text-xs font-semibold" style={{ color: filter === option ? colors.white : colors.textMuted }}>
                {option === 'ALL' ? 'All' : option === 'PRESENT' ? 'Present' : 'Absent'}
              </Text>
            </Pressable>
          ))}
        </View>

        <View className="mt-4">
          <AsyncState
            loading={state.loading && !data}
            error={state.error}
            onRetry={reload}
            empty={!!data && rows.length === 0}
            emptyIcon="groups"
            emptyLabel={data?.totalStaff === 0 ? 'No staff members found.' : 'No staff match.'}>
            <View className="gap-3">
              {rows.map((row) => (
                <MemberCard key={row.staffId} row={row} />
              ))}
            </View>
          </AsyncState>
        </View>
      </ScrollView>
    </View>
  );
}

function MemberCard({ row }: { row: StaffMemberRow }) {
  const present = !!row.inTime;
  const statusLine = attendanceStatusLine(present, row.status, row.timing);
  const early = earlyDepartureText(row.timing);
  const query = `staffId=${encodeURIComponent(row.staffId)}&name=${encodeURIComponent(row.name)}`;
  const open = (path: string) => () => router.push(path as never);

  return (
    <View className="rounded-2xl bg-white p-3" style={cardShadow}>
      <View className="flex-row items-center">
        <Avatar uri={row.profileImage} name={row.name} size={40} />
        <View className="ml-3 flex-1">
          <Text className="text-sm font-semibold text-ink" numberOfLines={1}>
            {row.name}
          </Text>
          <Text className="text-[11px] text-muted" numberOfLines={1}>
            {row.staffId} · {row.roles.join(', ')}
          </Text>
        </View>
        <Text
          className="ml-2 max-w-[45%] text-right text-[10px] font-semibold uppercase tracking-wide"
          style={{ color: statusLine.color }}>
          {statusLine.label}
        </Text>
      </View>
      <View className="mt-3 flex-row border-t border-line pt-3">
        <TimeCell label="In Time" value={prettyTime(row.inTime)} color={colors.success} />
        <TimeCell label="Out Time" value={prettyTime(row.outTime)} color={colors.error} />
        <TimeCell label="Hours" value={workingHours(row.inTime, row.outTime)} color={colors.primary} />
      </View>
      {early ? <Text className="mt-2 text-center text-[11px] font-semibold" style={{ color: colors.warning }}>{early}</Text> : null}
      <View className="mt-3 flex-row gap-2">
        <Action icon="history" label="History" onPress={open(`/(staff)/staff-member?${query}`)} />
        <Action
          icon="face"
          label={row.faceRegistered ? 'Face ✓' : 'Face'}
          onPress={open(`/(staff)/register-face?type=staff&${query}`)}
        />
        <Action
          icon="fingerprint"
          label={row.fingerprintDevices > 0 ? 'Finger ✓' : 'Finger'}
          onPress={open(`/(staff)/register-fingerprint?type=staff&${query}`)}
        />
      </View>
    </View>
  );
}

function Action({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="min-w-0 flex-1 flex-row items-center justify-center rounded-xl bg-brand-soft"
      style={{ minHeight: 38, gap: 5 }}>
      <Icon name={icon} size={16} color={colors.primary} />
      <Text className="text-xs font-bold" style={{ color: colors.primary }} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

function TimeCell({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View className="flex-1 items-center">
      <Text className="text-[10px] uppercase tracking-wide text-muted">{label}</Text>
      <Text className="mt-0.5 text-sm font-bold" style={{ color }}>
        {value}
      </Text>
    </View>
  );
}

function Stat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View className="flex-1 items-center rounded-2xl bg-white py-3" style={cardShadow}>
      <Text className="text-lg font-bold" style={{ color }}>
        {value}
      </Text>
      <Text className="mt-0.5 text-[10px] uppercase tracking-wide text-muted">{label}</Text>
    </View>
  );
}
