import { RegisterDeviceScreen } from '@/features/biometric/screens/RegisterDeviceScreen';
import { RequirePermission } from '@/shared/auth/AuthGate';

export default function Route() {
  return (
    <RequirePermission permission="selfAttendance">
      <RegisterDeviceScreen kind="staff" />
    </RequirePermission>
  );
}
