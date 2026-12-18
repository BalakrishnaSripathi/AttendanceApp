import { selfConfig, type SelfKind } from '@/features/self/selfKind';
import { request } from '@/shared/services/api';
import type { LeaveType, LeaveView } from '@/shared/types';

export type ApplyLeaveInput = {
  fromDate: string;
  toDate: string;
  leaveType: LeaveType;
  reason: string;
};

export async function getMyLeaves(kind: SelfKind = 'student'): Promise<LeaveView[]> {
  return request<LeaveView[]>(`${selfConfig[kind].api}/leaves`);
}

export async function applyLeave(input: ApplyLeaveInput, kind: SelfKind = 'student'): Promise<LeaveView> {
  return request<LeaveView>(`${selfConfig[kind].api}/leaves`, {
    body: input,
  });
}

export async function cancelLeave(id: number, kind: SelfKind = 'student'): Promise<{ message: string }> {
  return request<{ message: string }>(`${selfConfig[kind].api}/leaves/${id}`, {
    method: 'DELETE',
  });
}
