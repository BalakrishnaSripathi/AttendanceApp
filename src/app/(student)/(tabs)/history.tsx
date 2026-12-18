import { router } from 'expo-router';

import { getDailyHistory, getDailySummary } from '@/features/attendance/api';
import { HistoryScreen } from '@/features/attendance/screens/HistoryScreen';

export default function Route() {
  return (
    <HistoryScreen
      onBack={() => router.navigate('/(student)/(tabs)/home' as never)}
      load={async (from, to) => {
        const [summary, records] = await Promise.all([getDailySummary(from, to), getDailyHistory(from, to)]);
        return { summary, records };
      }}
    />
  );
}
