import { CheckInScreen } from '@/features/attendance/screens/CheckInScreen';
import { RequirePermission } from '@/shared/auth/AuthGate';

export default function Route() {
  return (
    <RequirePermission permission="selfAttendance">
      <CheckInScreen kind="staff" />
    </RequirePermission>
  );
}
