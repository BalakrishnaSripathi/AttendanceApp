import { Text, View } from 'react-native';

import { colors } from '@/shared/theme';
import type { LeaveView } from '@/shared/types';

type LeaveStatus = LeaveView['status'];

export const leaveStatusMeta: Record<LeaveStatus, { label: string; color: string; description: string }> = {
  APPROVED: { label: 'Approved', color: colors.success, description: 'Your leave has been approved.' },
  PENDING: { label: 'Awaiting approval', color: colors.warning, description: 'Waiting for staff review.' },
  REJECTED: { label: 'Rejected', color: colors.error, description: 'Your leave request was rejected.' },
  CANCELLED: { label: 'Cancelled', color: colors.textMuted, description: 'You cancelled this request.' },
};

export function LeaveStatusBadge({ status }: { status: LeaveStatus }) {
  const meta = leaveStatusMeta[status] ?? leaveStatusMeta.PENDING;
  return (
    <View className="self-start rounded-full px-2.5 py-1" style={{ backgroundColor: `${meta.color}1F` }}>
      <Text className="text-[10px] font-bold uppercase tracking-wide" style={{ color: meta.color }}>
        {meta.label}
      </Text>
    </View>
  );
}
