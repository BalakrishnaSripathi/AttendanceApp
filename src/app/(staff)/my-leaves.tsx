import { LeavesScreen } from '@/features/leaves/screens/LeavesScreen';
import { RequirePermission } from '@/shared/auth/AuthGate';

export default function Route() {
  return (
    <RequirePermission permission="selfAttendance">
      <LeavesScreen kind="staff" />
    </RequirePermission>
  );
}
