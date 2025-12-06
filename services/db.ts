import { createClient } from '@supabase/supabase-js';
import { Employee, AttendanceRecord, AttendanceStatus, DailyStat } from '../types';
import { SUPABASE_URL, SUPABASE_ANON_KEY, isSupabaseConfigured } from '../config';

// Khởi tạo Supabase Client
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Helper để map dữ liệu từ DB (snake_case) sang App (camelCase)
const mapEmployee = (row: any): Employee => ({
  id: row.id,
  name: row.name,
  position: row.position,
  isActive: row.is_active,
  createdAt: row.created_at,
});

const mapAttendance = (row: any): AttendanceRecord => ({
  id: row.id,
  date: row.date,
  employeeId: row.employee_id,
  status: row.status as AttendanceStatus,
  notes: row.notes,
});

// --- Employee Operations ---

export const getEmployees = async (): Promise<Employee[]> => {
  if (!isSupabaseConfigured()) return []; // Tránh lỗi khi chưa dán key

  const { data, error } = await supabase
    .from('employees')
    .select('*')
    .order('name');
  
  if (error) {
    console.error('Error fetching employees:', error);
    return [];
  }
  return data.map(mapEmployee);
};

export const saveEmployee = async (employee:  Omit<Employee, 'id' | 'createdAt'> & { id?: string }): Promise<Employee> => {
  if (!isSupabaseConfigured()) throw new Error("Chưa cấu hình Supabase Key");

  // Chuẩn bị dữ liệu để lưu vào DB (snake_case)
  const dbPayload = {
    name: employee.name,
    position: employee.position,
    is_active: employee.isActive,
    // department removed
  };

  let result;
  
  if (employee.id) {
    // Update
    const { data, error } = await supabase
      .from('employees')
      .update(dbPayload)
      .eq('id', employee.id)
      .select()
      .single();
      
    if (error) throw error;
    result = data;
  } else {
    // Create
    const { data, error } = await supabase
      .from('employees')
      .insert(dbPayload)
      .select()
      .single();
      
    if (error) throw error;
    result = data;
  }

  return mapEmployee(result);
};

export const deleteEmployee = async (id: string): Promise<void> => {
  if (!isSupabaseConfigured()) return;

  const { error } = await supabase
    .from('employees')
    .delete()
    .eq('id', id);

  if (error) {
    console.error("Error deleting employee:", error);
    alert("Không thể xóa nhân viên này. Có thể do họ đã có dữ liệu chấm công. Hãy thử tắt trạng thái 'Hoạt động' thay vì xóa.");
  }
};

// --- Attendance Operations ---

export const getAttendanceByDate = async (date: string): Promise<AttendanceRecord[]> => {
  if (!isSupabaseConfigured()) return [];

  const { data, error } = await supabase
    .from('attendance_logs')
    .select('*')
    .eq('date', date);

  if (error) {
    console.error("Error fetching attendance:", error);
    return [];
  }
  return data.map(mapAttendance);
};

export const getAllAttendance = async (): Promise<AttendanceRecord[]> => {
  // Hàm này chủ yếu dùng cho report, fetch all có thể nặng nếu dữ liệu lớn
  // Trong thực tế nên filter theo tháng
  if (!isSupabaseConfigured()) return [];

  const { data, error } = await supabase
    .from('attendance_logs')
    .select('*');

  if (error) {
    console.error("Error fetching all attendance:", error);
    return [];
  }
  return data.map(mapAttendance);
};

export const upsertAttendance = async (record: Omit<AttendanceRecord, 'id'>): Promise<AttendanceRecord> => {
  if (!isSupabaseConfigured()) throw new Error("Chưa cấu hình Supabase");

  // Supabase upsert requires specifying the Conflict Target (date, employee_id)
  const { data, error } = await supabase
    .from('attendance_logs')
    .upsert({
      date: record.date,
      employee_id: record.employeeId,
      status: record.status,
      notes: record.notes
    }, { onConflict: 'date, employee_id' })
    .select()
    .single();

  if (error) throw error;
  return mapAttendance(data);
};

export const bulkMarkAttendance = async (date: string, employeeIds: string[], status: AttendanceStatus): Promise<void> => {
  if (!isSupabaseConfigured()) return;

  const payload = employeeIds.map(empId => ({
    date: date,
    employee_id: empId,
    status: status
  }));

  const { error } = await supabase
    .from('attendance_logs')
    .upsert(payload, { onConflict: 'date, employee_id' });

  if (error) throw error;
};

// --- Reporting Operations ---

export const getMonthlyStats = async (year: number, month: number): Promise<DailyStat[]> => {
  // Tính toán khoảng ngày đầu tháng và cuối tháng
  const startDate = new Date(year, month, 1);
  const endDate = new Date(year, month + 1, 0);
  
  const startStr = startDate.toISOString().split('T')[0];
  const endStr = endDate.toISOString().split('T')[0];

  if (!isSupabaseConfigured()) return [];

  const { data, error } = await supabase
    .from('attendance_logs')
    .select('*')
    .gte('date', startStr)
    .lte('date', endStr);

  if (error) {
    console.error("Error fetching monthly stats:", error);
    return [];
  }

  const logs = data.map(mapAttendance);

  // Group by date (Client-side aggregation for simplicity)
  const statsMap = new Map<string, DailyStat>();

  logs.forEach(log => {
    if (!statsMap.has(log.date)) {
      statsMap.set(log.date, { date: log.date, present: 0, absent: 0, late: 0, excused: 0 });
    }
    const stat = statsMap.get(log.date)!;
    if (log.status === AttendanceStatus.PRESENT) stat.present++;
    else if (log.status === AttendanceStatus.ABSENT) stat.absent++;
    else if (log.status === AttendanceStatus.LATE) stat.late++;
    else if (log.status === AttendanceStatus.EXCUSED) stat.excused++;
  });

  return Array.from(statsMap.values()).sort((a, b) => a.date.localeCompare(b.date));
};

// --- Initial Data Seeder ---
// Với Supabase, chúng ta không tự động seed data ở client mỗi lần load nữa.
// Bạn nên dùng SQL Editor trong Supabase Dashboard để insert dữ liệu mẫu nếu cần.
export const seedInitialData = async () => {
  // No-op for Supabase version
  console.log("Supabase mode active. Please manage data via Supabase Dashboard.");
};
