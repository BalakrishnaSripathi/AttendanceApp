import { request } from '@/shared/services/api';
import type { LeaveType, LeaveView } from '@/shared/types';

export type ApplyLeaveInput = {
  fromDate: string;
  toDate: string;
  leaveType: LeaveType;
  reason: string;
};

export async function getMyLeaves(): Promise<LeaveView[]> {
  return request<LeaveView[]>('/api/face-attendance/student/leaves');
}

export async function applyLeave(input: ApplyLeaveInput): Promise<LeaveView> {
  return request<LeaveView>('/api/face-attendance/student/leaves', {
    body: input,
  });
}

export async function cancelLeave(id: number): Promise<{ message: string }> {
  return request<{ message: string }>(`/api/face-attendance/student/leaves/${id}`, {
    method: 'DELETE',
  });
}
