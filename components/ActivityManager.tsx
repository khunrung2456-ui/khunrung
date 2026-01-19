
import React, { useState } from 'react';
import { Activity, Volunteer, ParticipationRecord, ParticipationStatus, ActivityType } from '../types';

interface ActivityManagerProps {
  activities: Activity[];
  volunteers: Volunteer[];
  records: ParticipationRecord[];
  isAdmin: boolean;
  onAddRecord: (record: ParticipationRecord) => void;
  onAddActivity: (activity: Activity) => void;
  onEditActivity: (activity: Activity) => void;
  onDeleteActivity: (id: string) => void;
}

const ActivityManager: React.FC<ActivityManagerProps> = ({ 
  activities, volunteers, records, isAdmin, onAddRecord, onAddActivity, onEditActivity, onDeleteActivity
}) => {
  const [selectedActivity, setSelectedActivity] = useState<Activity | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [activityToDelete, setActivityToDelete] = useState<Activity | null>(null);
  
  const [formData, setFormData] = useState({
    title: '',
    type: ActivityType.MEETING,
    description: '',
    date: new Date().toISOString().split('T')[0]
  });

  const getAttendanceCount = (activityId: string) => {
    return records.filter(r => r.activityId === activityId && (r.status === ParticipationStatus.ATTENDED || r.status === ParticipationStatus.LATE)).length;
  };

  const handleCheckIn = (volunteerId: string, status: ParticipationStatus) => {
    if (!selectedActivity) return;
    
    const existing = records.find(r => r.activityId === selectedActivity.id && r.volunteerId === volunteerId);
    if (existing) {
        alert("อาสาสมัครคนนี้มีการบันทึกสถานะไปแล้ว");
        return;
    }

    const newRecord: ParticipationRecord = {
      id: Math.random().toString(36).substr(2, 9),
      volunteerId,
      activityId: selectedActivity.id,
      status,
      timestamp: new Date().toLocaleString('th-TH'),
      note: ''
    };
    onAddRecord(newRecord);
  };

  const openAddForm = () => {
    if (!isAdmin) return;
    setEditingActivity(null);
    setFormData({
      title: '',
      type: ActivityType.MEETING,
      description: '',
      date: new Date().toISOString().split('T')[0]
    });
    setShowForm(true);
  };

  const openEditForm = (e: React.MouseEvent, activity: Activity) => {
    e.stopPropagation();
    if (!isAdmin) return;
    setEditingActivity(activity);
    setFormData({
      title: activity.title,
      type: activity.type,
      description: activity.description,
      date: activity.date
    });
    setShowForm(true);
  };

  const triggerDelete = (e: React.MouseEvent, activity: Activity) => {
    e.stopPropagation();
    if (!isAdmin) return;
    setActivityToDelete(activity);
  };

  const confirmDeleteActivity = () => {
    if (!isAdmin) return;
    if (activityToDelete) {
      onDeleteActivity(activityToDelete.id);
      if (selectedActivity?.id === activityToDelete.id) setSelectedActivity(null);
      setActivityToDelete(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    if (editingActivity) {
      onEditActivity({
        ...editingActivity,
        ...formData
      });
      if (selectedActivity?.id === editingActivity.id) {
        setSelectedActivity({...editingActivity, ...formData});
      }
    } else {
      const activity: Activity = {
          id: Math.random().toString(36).substr(2, 9),
          ...formData
      };
      onAddActivity(activity);
    }
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-800">การจัดการกิจกรรม</h2>
        {isAdmin && (
          <button 
            onClick={openAddForm}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2"
          >
            <span>➕</span> สร้างกิจกรรมใหม่
          </button>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-[100]">
            <div className="bg-white p-6 rounded-2xl w-full max-w-md shadow-2xl animate-in fade-in zoom-in duration-200">
                <h3 className="text-xl font-bold mb-4">{editingActivity ? 'แก้ไขข้อมูลกิจกรรม' : 'กิจกรรมใหม่'}</h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">หัวข้อกิจกรรม</label>
                        <input 
                            type="text" required
                            className="w-full border p-2.5 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                            value={formData.title}
                            onChange={e => setFormData({...formData, title: e.target.value})}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">ประเภท</label>
                        <select 
                            className="w-full border p-2.5 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                            value={formData.type}
                            onChange={e => setFormData({...formData, type: e.target.value as ActivityType})}
                        >
                            {Object.values(ActivityType).map(t => <option key={t} value={t}>{t}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">วันที่</label>
                        <input 
                            type="date" required
                            className="w-full border p-2.5 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                            value={formData.date}
                            onChange={e => setFormData({...formData, date: e.target.value})}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">รายละเอียด</label>
                        <textarea 
                            className="w-full border p-2.5 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 h-24"
                            value={formData.description}
                            onChange={e => setFormData({...formData, description: e.target.value})}
                        />
                    </div>
                    <div className="flex gap-3 pt-2">
                        <button type="button" onClick={() => setShowForm(false)} className="flex-1 py-3 text-slate-600 font-bold">ยกเลิก</button>
                        <button type="submit" className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-bold shadow-md hover:bg-blue-700 transition-colors">บันทึก</button>
                    </div>
                </form>
            </div>
        </div>
      )}

      {selectedActivity ? (
        <div className="space-y-4">
          <button 
            onClick={() => setSelectedActivity(null)}
            className="text-blue-600 font-medium flex items-center gap-1 hover:underline"
          >
            ← กลับไปที่รายการกิจกรรม
          </button>
          
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-blue-100 flex justify-between items-start">
            <div>
              <h3 className="text-xl font-bold text-blue-800">{selectedActivity.title}</h3>
              <p className="text-slate-500 mt-1">{selectedActivity.date} | {selectedActivity.type}</p>
              <p className="text-slate-600 mt-2">{selectedActivity.description}</p>
            </div>
            {isAdmin && (
              <div className="flex gap-2">
                  <button 
                    onClick={(e) => openEditForm(e, selectedActivity)}
                    className="text-slate-400 hover:text-blue-600 p-2 text-xl transition-colors"
                    title="แก้ไขกิจกรรมนี้"
                  >
                    ✏️
                  </button>
                  <button 
                    onClick={(e) => triggerDelete(e, selectedActivity)}
                    className="text-slate-400 hover:text-rose-600 p-2 text-xl transition-colors"
                    title="ลบกิจกรรมนี้"
                  >
                    🗑️
                  </button>
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="p-4 border-b bg-slate-50 flex justify-between items-center">
              <h4 className="font-bold text-slate-800">รายชื่อเช็คอิน อสม.</h4>
              <span className="text-sm bg-blue-100 text-blue-700 px-3 py-1 rounded-full font-bold">
                มาแล้ว: {getAttendanceCount(selectedActivity.id)} / {volunteers.length}
              </span>
            </div>
            <div className="divide-y divide-slate-100 max-h-[500px] overflow-y-auto">
              {volunteers.map(volunteer => {
                const record = records.find(r => r.activityId === selectedActivity.id && r.volunteerId === volunteer.id);
                return (
                  <div key={volunteer.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50 transition-colors">
                    <div>
                      <p className="font-semibold text-slate-800">{volunteer.name}</p>
                      <p className="text-xs text-slate-500">{volunteer.village}</p>
                    </div>
                    <div className="flex gap-2">
                      {record ? (
                        <span className={`px-4 py-1 rounded-full text-xs font-bold ${
                          record.status === ParticipationStatus.ATTENDED ? 'bg-emerald-100 text-emerald-700' :
                          record.status === ParticipationStatus.LATE ? 'bg-amber-100 text-amber-700' :
                          record.status === ParticipationStatus.ABSENT ? 'bg-rose-100 text-rose-700' :
                          'bg-indigo-100 text-indigo-700'
                        }`}>
                          {record.status} ({record.timestamp})
                        </span>
                      ) : (
                        <>
                          <button 
                            onClick={() => handleCheckIn(volunteer.id, ParticipationStatus.ATTENDED)}
                            className="bg-emerald-500 hover:bg-emerald-600 text-white text-xs px-3 py-1.5 rounded-lg transition-colors"
                          >
                            มา
                          </button>
                          <button 
                            onClick={() => handleCheckIn(volunteer.id, ParticipationStatus.LATE)}
                            className="bg-amber-500 hover:bg-amber-600 text-white text-xs px-3 py-1.5 rounded-lg transition-colors"
                          >
                            สาย
                          </button>
                          <button 
                            onClick={() => handleCheckIn(volunteer.id, ParticipationStatus.ABSENT)}
                            className="bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs px-3 py-1.5 rounded-lg transition-colors"
                          >
                            ไม่มา
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {activities.map(activity => (
            <div 
              key={activity.id} 
              className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md hover:border-blue-200 transition-all cursor-pointer flex flex-col justify-between group relative"
              onClick={() => setSelectedActivity(activity)}
            >
              {isAdmin && (
                <div className="absolute top-4 right-4 flex gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={(e) => openEditForm(e, activity)}
                      className="text-slate-400 hover:text-blue-600 p-1 bg-slate-50 rounded-full md:bg-transparent transition-colors"
                      title="แก้ไขกิจกรรม"
                    >
                      ✏️
                    </button>
                    <button 
                      onClick={(e) => triggerDelete(e, activity)}
                      className="text-slate-400 hover:text-rose-600 p-1 bg-slate-50 rounded-full md:bg-transparent transition-colors"
                      title="ลบกิจกรรม"
                    >
                      🗑️
                    </button>
                </div>
              )}
              <div>
                <div className="flex justify-between items-start mb-2">
                  <span className="text-[10px] uppercase font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded">
                    {activity.type}
                  </span>
                  <span className="text-xs text-slate-400 pr-12">{activity.date}</span>
                </div>
                <h3 className="text-lg font-bold text-slate-800 line-clamp-1 pr-12">{activity.title}</h3>
                <p className="text-sm text-slate-500 mt-1 line-clamp-2">{activity.description}</p>
              </div>
              <div className="mt-4 pt-4 border-t border-slate-50 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex -space-x-2">
                    {[1, 2, 3].map(i => (
                      <div key={i} className="w-6 h-6 rounded-full border-2 border-white bg-slate-200 text-[8px] flex items-center justify-center font-bold text-slate-600">
                        {i}
                      </div>
                    ))}
                  </div>
                  <span className="text-xs text-slate-500">
                    {getAttendanceCount(activity.id)} คนเข้าร่วม
                  </span>
                </div>
                <span className="text-blue-600 text-xs font-bold">เช็คอิน →</span>
              </div>
            </div>
          ))}
          {activities.length === 0 && (
            <div className="col-span-full py-20 text-center bg-white rounded-2xl border-2 border-dashed border-slate-200">
                <p className="text-slate-400">ยังไม่มีกิจกรรม กรุณาสร้างกิจกรรมใหม่</p>
            </div>
          )}
        </div>
      )}

      {/* Delete Activity Custom Modal */}
      {activityToDelete && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[110]">
          <div className="bg-white p-8 rounded-3xl w-full max-w-sm shadow-2xl animate-in fade-in zoom-in duration-200 text-center">
            <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center text-3xl mx-auto mb-4">🗑️</div>
            <h3 className="text-xl font-bold mb-2">ยืนยันการลบกิจกรรม</h3>
            <p className="text-slate-500 text-sm mb-6">
              คุณต้องการลบกิจกรรม <br/><span className="font-bold text-slate-800">"{activityToDelete.title}"</span> <br/>ใช่หรือไม่? ข้อมูลการเช็คอินในกิจกรรมนี้จะถูกลบไปด้วย
            </p>
            <div className="flex gap-3">
              <button 
                onClick={() => setActivityToDelete(null)}
                className="flex-1 py-3 text-slate-600 font-bold hover:bg-slate-50 rounded-xl transition-colors"
              >
                ยกเลิก
              </button>
              <button 
                onClick={confirmDeleteActivity}
                className="flex-1 py-3 bg-rose-600 text-white rounded-xl font-bold shadow-lg hover:bg-rose-700 transition-colors"
              >
                ยืนยันการลบ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ActivityManager;
