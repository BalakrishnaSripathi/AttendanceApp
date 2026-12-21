import { useLocalSearchParams } from 'expo-router';

import { HistoryScreen } from '@/features/attendance/screens/HistoryScreen';
import { getStudentAttendanceHistory } from '@/features/staff/api';
import { useGoBack } from '@/shared/navigation/useGoBack';

/** One student's attendance history, opened from the Student Attendance list. */
export default function StudentHistoryRoute() {
  const goBack = useGoBack();
  const { studentId = '', name } = useLocalSearchParams<{ studentId?: string; name?: string }>();
  return (
    <HistoryScreen
      title={name || studentId}
      subtitle={`Student attendance · ${studentId}`}
      onBack={goBack}
      load={(from, to) => getStudentAttendanceHistory(studentId, from, to)}
    />
  );
}
