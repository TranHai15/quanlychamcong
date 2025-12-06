import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { DailyStat } from '../types';
import * as db from '../services/db';

const ReportsPage: React.FC = () => {
  const [data, setData] = useState<DailyStat[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date());

  useEffect(() => {
    const fetchData = async () => {
      const stats = await db.getMonthlyStats(currentDate.getFullYear(), currentDate.getMonth());
      setData(stats);
    };
    fetchData();
  }, [currentDate]);

  const monthNames = ["Tháng 1", "Tháng 2", "Tháng 3", "Tháng 4", "Tháng 5", "Tháng 6", "Tháng 7", "Tháng 8", "Tháng 9", "Tháng 10", "Tháng 11", "Tháng 12"];

  const StatCard = ({ title, value, color }: { title: string, value: number, color: string }) => (
    <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
      <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider">{title}</h3>
      <p className={`text-3xl font-bold mt-2 ${color}`}>{value}</p>
    </div>
  );

  const totalPresent = data.reduce((acc, curr) => acc + curr.present, 0);
  const totalLate = data.reduce((acc, curr) => acc + curr.late, 0);
  const totalAbsent = data.reduce((acc, curr) => acc + curr.absent, 0);
  const totalExcused = data.reduce((acc, curr) => acc + curr.excused, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-800">Báo cáo tháng</h2>
          <p className="text-sm text-gray-500">Tổng hợp chấm công {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}</p>
        </div>
        <div className="flex bg-white rounded-lg border border-gray-200 shadow-sm">
          <button 
             onClick={() => setCurrentDate(new Date(currentDate.setMonth(currentDate.getMonth() - 1)))}
             className="px-4 py-2 hover:bg-gray-50 text-gray-600 border-r border-gray-200"
          >
            Trước
          </button>
          <button 
             onClick={() => setCurrentDate(new Date(currentDate.setMonth(currentDate.getMonth() + 1)))}
             className="px-4 py-2 hover:bg-gray-50 text-gray-600"
          >
            Sau
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard title="Tổng đi làm" value={totalPresent} color="text-green-600" />
        <StatCard title="Tổng đi muộn" value={totalLate} color="text-yellow-600" />
        <StatCard title="Tổng vắng" value={totalAbsent} color="text-red-600" />
        <StatCard title="Tổng có phép" value={totalExcused} color="text-blue-600" />
      </div>

      {/* Chart */}
      <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm h-96">
        <h3 className="text-lg font-semibold text-gray-800 mb-6">Xu hướng theo ngày</h3>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
            <XAxis 
              dataKey="date" 
              tickFormatter={(val) => val.split('-')[2]} 
              stroke="#9CA3AF"
              tickLine={false}
              axisLine={false}
              dy={10}
            />
            <YAxis 
              stroke="#9CA3AF"
              tickLine={false}
              axisLine={false}
            />
            <Tooltip 
              cursor={{fill: '#F3F4F6'}}
              contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
            />
            <Legend wrapperStyle={{paddingTop: '20px'}} />
            <Bar dataKey="present" stackId="a" fill="#22c55e" name="Có mặt" radius={[0, 0, 4, 4]} />
            <Bar dataKey="late" stackId="a" fill="#eab308" name="Đi muộn" />
            <Bar dataKey="excused" stackId="a" fill="#3b82f6" name="Có phép" />
            <Bar dataKey="absent" stackId="a" fill="#ef4444" name="Vắng" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default ReportsPage;