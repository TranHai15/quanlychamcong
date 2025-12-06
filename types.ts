export enum AttendanceStatus {
  PRESENT = 'PRESENT',
  ABSENT = 'ABSENT',
  LATE = 'LATE',
  EXCUSED = 'EXCUSED'
}

export interface Employee {
  id: string;
  name: string;
  position: string;
  // department removed
  isActive: boolean;
  createdAt: string;
}

export interface AttendanceRecord {
  id: string;
  date: string; // YYYY-MM-DD
  employeeId: string;
  status: AttendanceStatus;
  notes?: string;
}

export type ViewState = 'attendance' | 'employees' | 'reports';

export interface DailyStat {
  date: string;
  present: number;
  absent: number;
  late: number;
  excused: number;
}