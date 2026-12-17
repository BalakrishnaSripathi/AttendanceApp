import { useState } from 'react';
import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';

import { decideLeave, getStaffLeaves } from '@/features/staff/api';
import { AppButton } from '@/shared/components/AppButton';
import { AsyncState } from '@/shared/components/AsyncState';
import { Badge } from '@/shared/components/Badge';
import { Card } from '@/shared/components/Card';
import { GradientHeader } from '@/shared/components/GradientHeader';
import { useAsync } from '@/shared/hooks/useAsync';
import { prettyDate } from '@/shared/utils/dates';
import type { LeaveView } from '@/shared/types';

export default function StaffLeaves() {
  const state = useAsync<LeaveView[]>(() => getStaffLeaves());
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const decide = async (id: number, decision: 'approve' | 'reject') => {
    setBusyId(id);
    setError(null);
    try {
      await decideLeave(id, decision);
      state.reload();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Unable to update leave');
    } finally {
      setBusyId(null);
    }
  };

  const leaves = state.data ?? [];
  const pending = leaves.filter((leave) => leave.status === 'PENDING').length;

  return (
    <View className="flex-1 bg-canvas">
      <GradientHeader title="Leave Approvals" subtitle={`${pending} request(s) awaiting review`} onBack={() => router.navigate('/(staff)/(tabs)/home' as never)} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
      {error ? (
        <View className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2">
          <Text className="text-xs text-rose-700">{error}</Text>
        </View>
      ) : null}

      <View className="mt-5">
        <AsyncState
          loading={state.loading}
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
