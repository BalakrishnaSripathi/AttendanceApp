import { getDailyHistory, getDailySummary } from '@/features/attendance/api';
import { HistoryScreen } from '@/features/attendance/screens/HistoryScreen';
import { RequirePermission } from '@/shared/auth/AuthGate';
import { useGoBack } from '@/shared/navigation/useGoBack';

export default function Route() {
  const goBack = useGoBack();
  return (
    <RequirePermission permission="selfAttendance">
      <HistoryScreen
        onBack={goBack}
        load={async (from, to) => {
          const [summary, records] = await Promise.all([
            getDailySummary(from, to, 'staff'),
            getDailyHistory(from, to, 'staff'),
          ]);
          return { summary, records };
        }}
      />
    </RequirePermission>
  );
}
