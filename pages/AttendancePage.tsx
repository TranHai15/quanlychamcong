import React, { useEffect, useState, useMemo } from 'react';
import { format, addDays, subDays, isSameDay, isAfter, startOfToday } from 'date-fns';
import { ChevronLeft, ChevronRight, CheckCircle2, XCircle, Clock, AlertCircle, Calendar as CalendarIcon, CheckSquare, Lock } from 'lucide-react';
import { Employee, AttendanceRecord, AttendanceStatus } from '../types';
import * as db from '../services/db';

const AttendancePage: React.FC = () => {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const dateStr = useMemo(() => format(selectedDate, 'yyyy-MM-dd'), [selectedDate]);
  const today = startOfToday();
  
  // Logic kiểm tra quyền chỉnh sửa
  const isFuture = isAfter(selectedDate, today);
  const isToday = isSameDay(selectedDate, today);
  const isPast = !isFuture && !isToday;
  
  // Chỉ cho phép sửa nếu là ngày hôm nay. 
  // Quá khứ: Read-only. Tương lai: Block.
  const canEdit = isToday;

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [empData, attData] = await Promise.all([
        db.getEmployees(),
        db.getAttendanceByDate(dateStr)
      ]);
      setEmployees(empData.filter(e => e.isActive)); // Only show active employees
      setAttendance(attData);
    } catch (error) {
      console.error("Failed to load data", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateStr]);

  const handleStatusChange = async (employeeId: string, status: AttendanceStatus) => {
    if (!canEdit) return;

    // Optimistic update
    setAttendance(prev => {
      const existing = prev.find(a => a.employeeId === employeeId);
      if (existing) {
        return prev.map(a => a.employeeId === employeeId ? { ...a, status } : a);
      }
      return [...prev, { id: 'temp', date: dateStr, employeeId, status }];
    });

    try {
      await db.upsertAttendance({
        date: dateStr,
        employeeId,
        status,
        notes: ''
      });
    } catch (e) {
      console.error("Failed to update status", e);
    }
  };

  const handleBulkMark = async (status: AttendanceStatus) => {
    if (!canEdit) return;
    setIsSaving(true);
    const ids = employees.map(e => e.id);
    try {
      await db.bulkMarkAttendance(dateStr, ids, status);
      await loadData();
    } catch (e) {
      console.error("Bulk update failed", e);
    } finally {
      setIsSaving(false);
    }
  };

  const getStatusColor = (status?: AttendanceStatus) => {
    switch (status) {
      case AttendanceStatus.PRESENT: return 'bg-green-100 text-green-700 border-green-200';
      case AttendanceStatus.ABSENT: return 'bg-red-100 text-red-700 border-red-200';
      case AttendanceStatus.LATE: return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      case AttendanceStatus.EXCUSED: return 'bg-blue-100 text-blue-700 border-blue-200';
      default: return 'bg-gray-50 text-gray-400 border-gray-200';
    }
  };

  const StatusButton = ({ status, currentStatus, onClick, icon: Icon, label }: any) => {
    const isSelected = currentStatus === status;
    // Nếu không được sửa, và nút này KHÔNG phải là trạng thái đang chọn -> ẩn đi hoặc mờ đi
    if (!canEdit) {
        if (isSelected) {
             return (
                <div className={`flex items-center justify-center gap-1 px-3 py-2 rounded-md border text-sm font-medium ${getStatusColor(status)}`}>
                    <Icon className="w-4 h-4" />
                    <span>{label}</span>
                </div>
             )
        }
        return null; // Ẩn các nút không được chọn ở chế độ xem
    }

    return (
      <button
        onClick={onClick}
        disabled={!canEdit}
        className={`flex items-center justify-center gap-1 px-3 py-2 rounded-md border transition-all text-sm font-medium ${
          isSelected 
            ? getStatusColor(status) + ' ring-1 ring-offset-1 ring-offset-white ring-gray-300 shadow-sm' 
            : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
        }`}
      >
        <Icon className="w-4 h-4" />
        <span className="hidden sm:inline">{label}</span>
      </button>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header & Date Navigation */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-xl shadow-sm border border-gray-200">
        <div>
          <h2 className="text-xl font-bold text-gray-800">Chấm công ngày</h2>
          <p className="text-sm text-gray-500">Quản lý trạng thái cho ngày {format(selectedDate, 'dd/MM/yyyy')}</p>
        </div>
        
        <div className="flex items-center bg-gray-100 rounded-lg p-1 self-start md:self-auto">
          <button 
            onClick={() => setSelectedDate(d => subDays(d, 1))}
            className="p-2 hover:bg-white hover:shadow-sm rounded-md transition-all text-gray-600"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          
          <div className="px-4 py-2 min-w-[140px] text-center font-medium text-gray-700 flex items-center justify-center gap-2">
            <CalendarIcon className="w-4 h-4 text-gray-500" />
            {isSameDay(selectedDate, new Date()) ? 'Hôm nay' : format(selectedDate, 'dd/MM/yyyy')}
          </div>
          
          <button 
            onClick={() => setSelectedDate(d => addDays(d, 1))}
            className="p-2 hover:bg-white hover:shadow-sm rounded-md transition-all text-gray-600"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Logic Feedback Message */}
      {!canEdit && (
          <div className={`p-3 rounded-lg flex items-center gap-2 text-sm font-medium ${isFuture ? 'bg-orange-50 text-orange-700' : 'bg-gray-100 text-gray-600'}`}>
              <Lock className="w-4 h-4" />
              {isFuture 
                ? "Không thể chấm công cho ngày tương lai." 
                : "Đã qua thời gian chấm công. Dữ liệu này chỉ để xem."}
          </div>
      )}

      {/* Bulk Actions */}
      {canEdit && (
        <div className="flex flex-wrap gap-2 items-center">
            <span className="text-sm font-medium text-gray-500 mr-2">Thao tác nhanh:</span>
            <button 
            disabled={isSaving}
            onClick={() => handleBulkMark(AttendanceStatus.PRESENT)}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 hover:text-green-700 hover:border-green-200 transition-colors"
            >
            <CheckSquare className="w-4 h-4" />
            Tất cả có mặt
            </button>
        </div>
      )}

      {/* Employees Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-gray-500">Đang tải dữ liệu...</div>
        ) : employees.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            Không tìm thấy nhân viên nào đang hoạt động. Hãy vào tab Nhân viên để thêm mới.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4 font-semibold text-gray-600 text-sm">Nhân viên</th>
                  {/* Department Column Removed */}
                  <th className="px-6 py-4 font-semibold text-gray-600 text-sm">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {employees.map(emp => {
                  const record = attendance.find(a => a.employeeId === emp.id);
                  const currentStatus = record?.status;

                  return (
                    <tr key={emp.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-900">{emp.name}</div>
                        <div className="text-xs text-gray-500">{emp.position}</div>
                      </td>
                      {/* Department Cell Removed */}
                      <td className="px-6 py-4">
                        <div className="flex gap-2">
                            {/* If read-only and no status, show "Chưa chấm" */}
                            {!canEdit && !currentStatus ? (
                                <span className="text-gray-400 text-sm italic">Chưa chấm công</span>
                            ) : (
                                <>
                                <StatusButton 
                                    status={AttendanceStatus.PRESENT} 
                                    currentStatus={currentStatus} 
                                    onClick={() => handleStatusChange(emp.id, AttendanceStatus.PRESENT)}
                                    icon={CheckCircle2}
                                    label="Có mặt"
                                />
                                <StatusButton 
                                    status={AttendanceStatus.LATE} 
                                    currentStatus={currentStatus} 
                                    onClick={() => handleStatusChange(emp.id, AttendanceStatus.LATE)}
                                    icon={Clock}
                                    label="Đi muộn"
                                />
                                <StatusButton 
                                    status={AttendanceStatus.ABSENT} 
                                    currentStatus={currentStatus} 
                                    onClick={() => handleStatusChange(emp.id, AttendanceStatus.ABSENT)}
                                    icon={XCircle}
                                    label="Vắng"
                                />
                                <StatusButton 
                                    status={AttendanceStatus.EXCUSED} 
                                    currentStatus={currentStatus} 
                                    onClick={() => handleStatusChange(emp.id, AttendanceStatus.EXCUSED)}
                                    icon={AlertCircle}
                                    label="Có phép"
                                />
                                </>
                            )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AttendancePage;