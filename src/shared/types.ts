export type LoginResponse = {
  role?: string | string[];
  studentId?: string;
  staffId?: string;
  email?: string;
  mobileNum?: string;
  token?: string;
  message?: string;
};

export type EnrollmentStatus = {
  consentGiven: boolean;
  consentVersion: string | null;
  enrolled: boolean;
  status: string;
  quality: number | null;
  algorithm: string | null;
  modelVersion: string | null;
  registeredAt: string | null;
};

export type Geofence = {
  latitude: number | null;
  longitude: number | null;
  radiusM: number | null;
  address: string | null;
  configured: boolean;
};

export type ScheduleView = {
  scheduleId: number;
  className: string;
  batchId: number | null;
  date: string;
  startTime: string;
  endTime: string;
  mode: string;
  location: string | null;
  status: string;
  checkInOpen: boolean;
  checkedIn: boolean;
  checkedOut: boolean;
  geofence: Geofence;
};

export type TodayResponse = {
  date: string;
  inTime: string | null;
  outTime: string | null;
  present: number;
  absent: number;
  totalClasses: number;
  attendancePercent: number;
  leavesPending: number;
  leavesApproved: number;
  classes: ScheduleView[];
};

export type AttendanceRecord = {
  id: number;
  scheduleId: number;
  className: string;
  attendanceDate: string;
  checkInTime: string | null;
  checkOutTime: string | null;
  status: string;
  method: string;
};

export type AttendanceAction = {
  message: string;
  record: AttendanceRecord;
};

export type PageResponse<T> = {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
};

export type Summary = {
  from: string;
  to: string;
  totalClasses: number;
  present: number;
  absent: number;
  late: number;
  percent: number;
};

export type LeaveType = 'SICK' | 'PERSONAL' | 'EMERGENCY' | 'OTHER';

export type LeaveView = {
  id: number;
  studentId: string;
  studentName: string;
  fromDate: string;
  toDate: string;
  leaveType: LeaveType;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  appliedAt: string;
  reviewedBy: string | null;
  remarks: string | null;
};

export type StudentProfile = {
  studentId: string;
  firstName: string;
  lastName: string;
  email: string;
  mobile: string;
  profileImage: string | null;
  batchName: string | null;
  gender?: string | null;
};

export type StaffProfile = {
  staffId: string;
  firstName: string;
  lastName: string;
  email: string;
  mobile: string;
  designation: string | null;
  profileImage: string | null;
  roles: string[];
  gender?: string | null;
};

export type StaffSchedule = {
  scheduleId: number;
  className: string;
  batchId: number;
  date: string;
  startTime: string;
  endTime: string;
  mode: string;
  location: string | null;
  status: string;
  totalStudents: number;
  present: number;
  geofenceConfigured: boolean;
};

export type StaffAttendanceRow = {
  studentId: string;
  name: string;
  status: string;
  checkInTime: string | null;
  checkOutTime: string | null;
  method: string | null;
};

export type StaffScheduleAttendance = {
  scheduleId: number;
  batchId: number;
  className: string;
  date: string;
  startTime: string;
  endTime: string;
  mode: string;
  totalStudents: number;
  present: number;
  absent: number;
  students: StaffAttendanceRow[];
};

export type ScanResponse = {
  result: string;
  studentId: string | null;
  name: string | null;
  score: number | null;
  message: string;
  record: AttendanceRecord | null;
};

export type FaceDetection = {
  detected: boolean;
  quality: number;
  pose: string | null;
  message: string | null;
};

export type LocationView = {
  scheduleId: number;
  latitude: number;
  longitude: number;
  radiusM: number;
  address: string | null;
  setAt: string;
};

export type StudentReportRow = {
  studentId: string;
  name: string;
  totalClasses: number;
  present: number;
  percent: number;
};

// ---- Daily face attendance (one In Time / Out Time per day, not linked to any course or batch)

export type DailyRecord = {
  id: number;
  date: string;
  inTime: string | null;
  outTime: string | null;
  status: string;
  method: string;
  /** Method used for Out Time (null on older records: same as `method`). */
  outMethod?: string | null;
  timing?: AttendanceTiming | null;
};

export type DailyToday = {
  date: string;
  faceRegistered: boolean;
  checkedIn: boolean;
  checkedOut: boolean;
  inTime: string | null;
  outTime: string | null;
  status: string;
  presentDaysThisMonth: number;
  workingDaysThisMonth: number;
  attendancePercent: number;
  leavesPending: number;
  leavesApproved: number;
};

export type DailyAction = {
  message: string;
  record: DailyRecord;
};

export type DailySummary = {
  from: string;
  to: string;
  totalDays: number;
  present: number;
  absent: number;
  late: number;
  percent: number;
};

export type StaffStudent = {
  studentId: string;
  name: string;
  email: string | null;
  mobile: string | null;
  profileImage: string | null;
  faceRegistered: boolean;
  registeredAt: string | null;
  /** REGISTERED = at least one active device key, PENDING = none, ERROR = status could not be loaded. */
  fingerprintStatus: 'REGISTERED' | 'PENDING' | 'ERROR';
  fingerprintDevices: number;
  fingerprintRegisteredAt: string | null;
};

/** Server-computed timing facts for one attendance record (durations are whole minutes). */
export type AttendanceTiming = {
  expectedInTime: string;
  expectedOutTime: string;
  late: boolean;
  lateDurationMinutes: number | null;
  earlyDeparture: boolean;
  earlyDepartureMinutes: number | null;
  totalWorkingMinutes: number | null;
};

export type StaffDailyRow = {
  studentId: string;
  name: string;
  profileImage: string | null;
  faceRegistered: boolean;
  status: string;
  inTime: string | null;
  outTime: string | null;
  timing?: AttendanceTiming | null;
};

export type StaffDailyAttendance = {
  date: string;
  totalStudents: number;
  registered: number;
  present: number;
  checkedOut: number;
  absent: number;
  students: StaffDailyRow[];
};
