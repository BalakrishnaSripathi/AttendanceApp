import { useLocalSearchParams } from 'expo-router';

import { HistoryScreen } from '@/features/attendance/screens/HistoryScreen';
import { getStaffMemberHistory } from '@/features/staffAdmin/api';
import { RequirePermission } from '@/shared/auth/AuthGate';
import { useGoBack } from '@/shared/navigation/useGoBack';

/** One staff member's attendance history, for the administrator. */
export default function Route() {
  const goBack = useGoBack();
  const { staffId = '', name } = useLocalSearchParams<{ staffId?: string; name?: string }>();
  return (
    <RequirePermission permission="manageStaff">
      <HistoryScreen
        title={name || staffId}
        subtitle={`Staff attendance · ${staffId}`}
        onBack={goBack}
        load={(from, to) => getStaffMemberHistory(staffId, from, to)}
      />
    </RequirePermission>
  );
}
