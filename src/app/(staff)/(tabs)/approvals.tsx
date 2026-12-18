import { useState } from 'react';
import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { decideLeave, getStaffLeaves } from '@/features/staff/api';
import { decideStaffMemberLeave, getStaffMemberLeaves } from '@/features/staffAdmin/api';
import { homeRouteFor } from '@/shared/auth/AuthGate';
import { useAuth } from '@/shared/auth/AuthProvider';
import { can } from '@/shared/auth/roles';
import { AppButton } from '@/shared/components/AppButton';
import { AsyncState } from '@/shared/components/AsyncState';
import { Badge } from '@/shared/components/Badge';
import { Card } from '@/shared/components/Card';
import { GradientHeader } from '@/shared/components/GradientHeader';
import { useAsync } from '@/shared/hooks/useAsync';
import { prettyDate } from '@/shared/utils/dates';
import type { LeaveView } from '@/shared/types';

type Scope = 'student' | 'staff';
type StatusView = 'ALL' | 'PENDING' | 'COMPLETED';

export default function StaffLeaves() {
  const { session } = useAuth();
  // Administrators also review staff leave; everyone else sees student leave exactly as before.
  const isAdmin = can(session, 'manageStaff');
  const [chosenScope, setScope] = useState<Scope>('student');
  const [view, setView] = useState<StatusView>('ALL');
  const scope: Scope = isAdmin ? chosenScope : 'student';
  const state = useAsync<{ scope: Scope; items: LeaveView[] }>(async () => ({
    scope,
    items: await (scope === 'staff' ? getStaffMemberLeaves() : getStaffLeaves()),
  }));
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const decide = async (id: number, decision: 'approve' | 'reject') => {
    setBusyId(id);
    setError(null);
    try {
      await (scope === 'staff' ? decideStaffMemberLeave(id, decision) : decideLeave(id, decision));
      state.reload();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Unable to update leave');
    } finally {
      setBusyId(null);
    }
  };

  // While switching scope the previous list is still in state; never show (or act on) it under the other tab.
  const all = state.data?.scope === scope ? state.data.items : [];
  const pending = all.filter((leave) => leave.status === 'PENDING').length;
  const leaves = !isAdmin || view === 'ALL' ? all : all.filter((leave) => (leave.status === 'PENDING') === (view === 'PENDING'));

  const changeScope = (next: Scope) => {
    if (next === scope) return;
    setScope(next);
    setError(null);
    state.reload();
  };

  return (
    <View className="flex-1 bg-canvas">
      <GradientHeader title="Leave Approvals" subtitle={`${pending} request(s) awaiting review`} onBack={() => router.navigate((session ? homeRouteFor(session) : '/') as never)} />
      {isAdmin ? (
        <View className="gap-2 px-4 pt-4">
          <Chips
            options={[
              ['student', 'Students'],
              ['staff', 'Staff'],
            ]}
            value={scope}
            onChange={changeScope}
          />
          <Chips
            options={[
              ['ALL', 'All'],
              ['PENDING', 'Pending'],
              ['COMPLETED', 'Completed'],
            ]}
            value={view}
            onChange={setView}
          />
        </View>
      ) : null}
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
      {error ? (
        <View className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2">
          <Text className="text-xs text-rose-700">{error}</Text>
        </View>
      ) : null}

      <View className="mt-5">
        <AsyncState
          loading={state.loading || (!state.error && state.data?.scope !== scope)}
          error={state.error}
          onRetry={state.reload}
          empty={leaves.length === 0}
          emptyLabel="No leave requests yet.">
          <View className="gap-3">
            {leaves.map((leave) => (
              <Card key={leave.id}>
                <View className="flex-row items-start justify-between">
                  <View className="flex-1 pr-3">
                    <Text className="text-sm font-semibold text-slate-900">
                      {leave.studentName}
                    </Text>
                    <Text className="text-[11px] text-slate-400">{leave.studentId}</Text>
                  </View>
                  <Badge label={leave.status} tone={leave.status.toLowerCase()} />
                </View>
                <Text className="mt-2 text-xs text-slate-500">
                  {leave.leaveType} · {prettyDate(leave.fromDate)} → {prettyDate(leave.toDate)}
                </Text>
                <Text className="mt-2 text-xs leading-5 text-slate-600">{leave.reason}</Text>
                {leave.status === 'PENDING' ? (
                  <View className="mt-3 flex-row gap-2">
                    <AppButton
                      label="Approve"
                      size="sm"
                      fullWidth={false}
                      loading={busyId === leave.id}
                      onPress={() => void decide(leave.id, 'approve')}
                    />
                    <AppButton
                      label="Reject"
                      size="sm"
                      fullWidth={false}
                      variant="danger"
                      loading={busyId === leave.id}
                      onPress={() => void decide(leave.id, 'reject')}
                    />
                  </View>
                ) : leave.remarks ? (
                  <Text className="mt-2 text-[11px] text-slate-400">
                    Remarks: {leave.remarks}
                  </Text>
                ) : null}
              </Card>
            ))}
          </View>
        </AsyncState>
      </View>
      </ScrollView>
    </View>
  );
}

function Chips<T extends string>({
  options,
  value,
  onChange,
}: {
  options: [T, string][];
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <View className="flex-row gap-2">
      {options.map(([key, label]) => (
        <Pressable
          key={key}
          onPress={() => onChange(key)}
          accessibilityRole="button"
          accessibilityState={{ selected: key === value }}
          className={`rounded-full px-4 py-2 ${key === value ? 'bg-brand' : 'border border-line bg-white'}`}>
          <Text className={`text-xs font-semibold ${key === value ? 'text-white' : 'text-ink'}`}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}
