import { router } from 'expo-router';
import { Alert, View } from 'react-native';

import { AttendanceSummary } from '@/features/attendance/components/AttendanceSummary';
import { AttendanceTimeCard } from '@/features/attendance/components/AttendanceTimeCard';
import { selfConfig, type SelfKind } from '@/features/self/selfKind';
import { FeatureCard } from '@/shared/components/FeatureCard';
import { colors } from '@/shared/theme';
import type { DailyToday } from '@/shared/types';

type Props = { kind: SelfKind; today: DailyToday; fingerprintRegistered: boolean };

/** Today's In / Out Time plus history and leave tiles: the student dashboard body and staff "My Attendance". */
export function SelfAttendancePanel({ kind, today, fingerprintRegistered }: Props) {
  const { routes, approver } = selfConfig[kind];
  // Either biometric is enough; face and fingerprint registrations are independent.
  const hasBiometric = today.faceRegistered || fingerprintRegistered;
  const canCheckIn = hasBiometric && !today.checkedIn;
  const canCheckOut = hasBiometric && today.checkedIn && !today.checkedOut;

  // Daily attendance: one In Time and one Out Time per day, not tied to any course or batch.
  const openFaceScan = (mode: 'in' | 'out') => {
    if (!hasBiometric) {
      Alert.alert(
        'Not registered',
        `Neither your face nor your fingerprint has been registered yet. Please meet ${approver} to complete registration, then mark attendance.`,
      );
      return;
    }
    if (mode === 'in' && today.checkedIn) {
      Alert.alert('In Time', 'Your In Time is already marked for today.');
      return;
    }
    if (mode === 'out' && !today.checkedIn) {
      Alert.alert('Out Time', 'Mark your In Time first.');
      return;
    }
    if (mode === 'out' && today.checkedOut) {
      Alert.alert('Out Time', 'Your Out Time is already marked for today.');
      return;
    }
    router.push(`${routes.checkIn}?mode=${mode}` as never);
  };

  return (
    <View>
      <AttendanceSummary inTime={today.inTime} outTime={today.outTime} />

      <View className="mt-4 gap-3">
        <View className="flex-row gap-3">
          <AttendanceTimeCard kind="in" time={today.inTime} available={canCheckIn} onPress={() => openFaceScan('in')} />
          <AttendanceTimeCard kind="out" time={today.outTime} available={canCheckOut} onPress={() => openFaceScan('out')} />
        </View>
        <View className="flex-row gap-3">
          <FeatureCard
            icon="attendance"
            label="Attendance"
            caption={`${today.presentDaysThisMonth}/${today.workingDaysThisMonth} days · ${today.attendancePercent}%`}
            onPress={() => router.push(routes.history as never)}
          />
          <FeatureCard
            icon="leaves"
            label="Leaves"
            caption={`${today.leavesPending} pending · ${today.leavesApproved} approved`}
            accent={colors.teal}
            onPress={() => router.push(routes.leaves as never)}
          />
        </View>
      </View>
    </View>
  );
}
