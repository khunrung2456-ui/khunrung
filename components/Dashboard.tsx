
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';
import { Volunteer, Activity, ParticipationRecord, ParticipationStatus } from '../types';

interface DashboardProps {
  volunteers: Volunteer[];
  activities: Activity[];
  records: ParticipationRecord[];
}

const Dashboard: React.FC<DashboardProps> = ({ volunteers, activities, records }) => {
  const totalVolunteers = volunteers.length;
  const activeVolunteers = volunteers.filter(v => v.status === 'Active').length;
  const totalActivities = activities.length;
  
  const stats = [
    { label: 'อสม. ทั้งหมด', value: totalVolunteers, icon: '👥', color: 'bg-blue-500' },
    { label: 'สถานะปกติ', value: activeVolunteers, icon: '✅', color: 'bg-emerald-500' },
    { label: 'กิจกรรมสะสม', value: totalActivities, icon: '📅', color: 'bg-amber-500' },
    { label: 'การเช็คอินรวม', value: records.length, icon: '📍', color: 'bg-indigo-500' },
  ];

  // Data for chart: Attendance by Activity
  const chartData = activities.map(activity => {
    const attendance = records.filter(r => r.activityId === activity.id && r.status === ParticipationStatus.ATTENDED).length;
    return {
      name: activity.title.substring(0, 10) + '...',
      attendance: attendance
    };
  });

  const pieData = [
    { name: 'เข้าร่วม', value: records.filter(r => r.status === ParticipationStatus.ATTENDED).length, fill: '#10b981' },
    { name: 'สาย', value: records.filter(r => r.status === ParticipationStatus.LATE).length, fill: '#f59e0b' },
    { name: 'ไม่มา', value: records.filter(r => r.status === ParticipationStatus.ABSENT).length, fill: '#ef4444' },
    { name: 'ลา', value: records.filter(r => r.status === ParticipationStatus.EXCUSED).length, fill: '#6366f1' },
  ].filter(d => d.value > 0);

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-slate-800">แดชบอร์ดสรุปผล</h2>
      
      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, idx) => (
          <div key={idx} className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex items-center gap-4">
            <div className={`${stat.color} w-12 h-12 rounded-lg flex items-center justify-center text-white text-2xl shadow-lg`}>
              {stat.icon}
            </div>
            <div>
              <p className="text-slate-500 text-sm">{stat.label}</p>
              <p className="text-2xl font-bold text-slate-800">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Bar Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-slate-100">
          <h3 className="text-lg font-semibold mb-6 text-slate-800">สถิติการเข้าร่วมรายกิจกรรม</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip 
                  cursor={{fill: '#f8fafc'}}
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="attendance" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pie Chart */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
          <h3 className="text-lg font-semibold mb-6 text-slate-800">สัดส่วนสถานะการเช็คอิน</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-4 mt-4 justify-center">
            {pieData.map((entry, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.fill }}></div>
                <span className="text-xs text-slate-600">{entry.name} ({entry.value})</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
