
import React, { useState, useMemo } from 'react';
import { Volunteer, Activity, ParticipationRecord, ParticipationStatus, VolunteerSummary } from '../types';
import { analyzeVolunteerPerformance } from '../services/geminiService';

interface VolunteerManagerProps {
  volunteers: Volunteer[];
  activities: Activity[];
  records: ParticipationRecord[];
  isAdmin: boolean;
  onUpdateVolunteers: (volunteers: Volunteer[]) => void;
  onEditVolunteer: (volunteer: Volunteer) => void;
  onDeleteVolunteer: (id: string) => void;
}

const VolunteerManager: React.FC<VolunteerManagerProps> = ({ 
  volunteers, 
  activities, 
  records, 
  isAdmin, 
  onUpdateVolunteers, 
  onEditVolunteer, 
  onDeleteVolunteer 
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Inactive'>('All');
  const [showImportModal, setShowImportModal] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [volunteerToDelete, setVolunteerToDelete] = useState<Volunteer | null>(null);
  const [importText, setImportText] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  
  // States for detailed view
  const [selectedVolunteerDetail, setSelectedVolunteerDetail] = useState<VolunteerSummary | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // States for editing
  const [editingVolunteer, setEditingVolunteer] = useState<Volunteer | null>(null);

  const filtered = volunteers.filter(v => {
    const matchesSearch = v.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         v.village.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'All' || v.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const parsedData = useMemo(() => {
    if (!importText.trim()) return [];
    
    const lines = importText.split(/\r?\n/).filter(line => line.trim() !== '');
    return lines.map((line, index) => {
      let parts: string[] = [];
      if (line.includes('\t')) {
        parts = line.split('\t');
      } else if (line.includes(',')) {
        parts = line.split(',');
      } else if (line.includes(';')) {
        parts = line.split(';');
      } else {
        parts = line.split(/\s{2,}/);
        if (parts.length === 1) parts = [line];
      }

      const cleanParts = parts.map(p => p.trim());
      const timestamp = Date.now();
      return {
        id: `v-${timestamp}-${index}`,
        name: cleanParts[0] || '',
        village: cleanParts[1] || 'ไม่ระบุหมู่บ้าน',
        phone: cleanParts[2] || '-',
        joinedDate: cleanParts[3] || new Date().toISOString().split('T')[0],
        status: 'Active' as const
      };
    }).filter(v => v.name.length > 0);
  }, [importText]);

  const handleImport = () => {
    if (parsedData.length === 0) return;
    setIsImporting(true);
    setTimeout(() => {
      onUpdateVolunteers([...volunteers, ...parsedData]);
      setIsImporting(false);
      setShowImportModal(false);
      setImportText('');
    }, 500);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingVolunteer) {
      onEditVolunteer(editingVolunteer);
      setEditingVolunteer(null);
    }
  };

  const handleClearAll = () => {
    if (!isAdmin) return;
    onUpdateVolunteers([]);
    setShowClearConfirm(false);
  };

  const confirmDeleteIndividual = () => {
    if (!isAdmin) return;
    if (volunteerToDelete) {
      onDeleteVolunteer(volunteerToDelete.id);
      setVolunteerToDelete(null);
    }
  };

  const handleViewDetail = (volunteer: Volunteer) => {
    const vRecords = records.filter(r => r.volunteerId === volunteer.id);
    const attended = vRecords.filter(r => r.status === ParticipationStatus.ATTENDED || r.status === ParticipationStatus.LATE).length;
    const summary: VolunteerSummary = {
      volunteer,
      totalActivities: activities.length,
      attendedCount: attended,
      attendanceRate: activities.length > 0 ? Math.round((attended / activities.length) * 100) : 0,
      participationHistory: vRecords
    };
    setSelectedVolunteerDetail(summary);
  };

  const handleAIAnalysis = async (summary: VolunteerSummary) => {
    if (summary.aiAnalysis) return;
    setIsAnalyzing(true);
    const analysis = await analyzeVolunteerPerformance(summary);
    setSelectedVolunteerDetail({ ...summary, aiAnalysis: analysis });
    setIsAnalyzing(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
            <h2 className="text-2xl font-bold text-slate-800">ฐานข้อมูล อสม. ในพื้นที่</h2>
            <p className="text-slate-500 text-sm">แสดง {filtered.length} จากทั้งหมด {volunteers.length} รายชื่อ</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          {isAdmin && (
            <>
              <button 
                onClick={() => setShowImportModal(true)}
                className="flex-1 sm:flex-none bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg font-medium shadow-sm transition-all flex items-center justify-center gap-2"
              >
                <span>📥</span> นำเข้าข้อมูล
              </button>
              <button 
                onClick={() => setShowClearConfirm(true)}
                className="bg-white text-rose-600 border border-rose-200 px-4 py-2 rounded-lg font-medium hover:bg-rose-50 transition-colors"
              >
                ล้างข้อมูล
              </button>
            </>
          )}
          {!isAdmin && (
            <div className="bg-slate-100 text-slate-500 px-4 py-2 rounded-lg text-sm border border-slate-200">
              โหมดอ่านข้อมูล (จำกัดสิทธิ์แก้ไข)
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <input 
            type="text" 
            placeholder="ค้นหาชื่อหรือหมู่บ้าน..."
            className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl shadow-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
          <span className="absolute left-3 top-3.5 text-slate-400 text-xl">🔍</span>
        </div>
        <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2 shadow-sm min-w-[200px]">
          <span className="text-slate-400 text-sm font-medium">สถานะ:</span>
          <select 
            className="flex-1 bg-transparent border-none outline-none text-slate-700 font-semibold cursor-pointer"
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value as 'All' | 'Active' | 'Inactive')}
          >
            <option value="All">ทุกสถานะ (ทั้งหมด)</option>
            <option value="Active">Active (ปฏิบัติงาน)</option>
            <option value="Inactive">Inactive (พักงาน)</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(volunteer => (
          <div 
            key={volunteer.id} 
            onClick={() => handleViewDetail(volunteer)}
            className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md hover:border-blue-200 transition-all relative group cursor-pointer"
          >
            {isAdmin && (
              <div className="absolute top-4 right-4 flex gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity z-10">
                  <button 
                    onClick={(e) => { e.stopPropagation(); setEditingVolunteer(volunteer); }}
                    className="text-slate-400 hover:text-blue-600 p-2 bg-slate-50 md:bg-transparent rounded-full transition-colors"
                    title="แก้ไขข้อมูล"
                  >
                    ✏️
                  </button>
                  <button 
                    onClick={(e) => { e.stopPropagation(); setVolunteerToDelete(volunteer); }}
                    className="text-slate-400 hover:text-rose-600 p-2 bg-slate-50 md:bg-transparent rounded-full transition-colors"
                    title="ลบรายชื่อ"
                  >
                    🗑️
                  </button>
              </div>
            )}
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 bg-blue-50 rounded-full flex items-center justify-center text-xl">
                🧑‍⚕️
              </div>
              <div className="flex-1 min-w-0 pr-12">
                <h3 className="font-bold text-slate-800 truncate">{volunteer.name}</h3>
                <p className="text-xs text-slate-500">{volunteer.village}</p>
              </div>
              <div className="ml-auto">
                <span className={`px-2 py-1 rounded text-[10px] font-bold ${volunteer.status === 'Active' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                  {volunteer.status}
                </span>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4 text-xs py-3 border-y border-slate-50">
              <div>
                <p className="text-slate-400 mb-1">เบอร์โทรศัพท์</p>
                <p className="text-slate-700 font-medium">{volunteer.phone}</p>
              </div>
              <div>
                <p className="text-slate-400 mb-1">วันที่เข้าร่วม</p>
                <p className="text-slate-700 font-medium">{volunteer.joinedDate}</p>
              </div>
            </div>
            <div className="pt-3 flex justify-between items-center">
               <span className="text-[10px] text-blue-600 font-bold uppercase tracking-wider">คลิกเพื่อดูรายละเอียด</span>
               <span className="text-slate-300">→</span>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="col-span-full py-20 text-center bg-white rounded-2xl border border-dashed border-slate-200">
            <p className="text-slate-400">ไม่พบรายชื่อที่ตรงตามเงื่อนไขการค้นหา</p>
          </div>
        )}
      </div>

      {/* Volunteer Detail Modal */}
      {selectedVolunteerDetail && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[100]">
          <div className="bg-white p-6 md:p-8 rounded-[2.5rem] w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl relative animate-in fade-in zoom-in duration-300">
            <button 
              onClick={() => setSelectedVolunteerDetail(null)}
              className="absolute top-6 right-6 w-10 h-10 bg-slate-100 text-slate-500 hover:bg-slate-200 rounded-full flex items-center justify-center transition-colors text-xl"
            >
              ✕
            </button>
            
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 mb-8">
                <div className="w-24 h-24 bg-blue-100 rounded-[2rem] flex items-center justify-center text-5xl shadow-inner">
                    🧑‍⚕️
                </div>
                <div className="text-center sm:text-left">
                    <h3 className="text-3xl font-extrabold text-slate-900 mb-1">{selectedVolunteerDetail.volunteer.name}</h3>
                    <div className="flex flex-wrap justify-center sm:justify-start gap-2 mb-2">
                        <span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-xs font-bold border border-blue-100">
                          {selectedVolunteerDetail.volunteer.village}
                        </span>
                        <span className={`px-3 py-1 rounded-full text-xs font-bold border ${selectedVolunteerDetail.volunteer.status === 'Active' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-slate-50 text-slate-700 border-slate-200'}`}>
                          สถานะ: {selectedVolunteerDetail.volunteer.status}
                        </span>
                    </div>
                    <p className="text-slate-500 text-sm font-medium">📞 {selectedVolunteerDetail.volunteer.phone} | 📅 เข้าร่วมเมื่อ {selectedVolunteerDetail.volunteer.joinedDate}</p>
                </div>
            </div>

            <div className="grid grid-cols-3 gap-4 mb-8">
                <div className="bg-slate-50 p-5 rounded-3xl border border-slate-100 text-center">
                    <p className="text-[10px] uppercase font-bold text-slate-400 mb-1 tracking-widest">กิจกรรมรวม</p>
                    <p className="text-2xl font-black text-slate-800">{selectedVolunteerDetail.totalActivities}</p>
                </div>
                <div className="bg-blue-50 p-5 rounded-3xl border border-blue-100 text-center">
                    <p className="text-[10px] uppercase font-bold text-blue-400 mb-1 tracking-widest">เช็คอิน</p>
                    <p className="text-2xl font-black text-blue-600">{selectedVolunteerDetail.attendedCount}</p>
                </div>
                <div className="bg-emerald-50 p-5 rounded-3xl border border-emerald-100 text-center">
                    <p className="text-[10px] uppercase font-bold text-emerald-400 mb-1 tracking-widest">ร้อยละ</p>
                    <p className="text-2xl font-black text-emerald-600">{selectedVolunteerDetail.attendanceRate}%</p>
                </div>
            </div>

            <div className="space-y-8">
                <div>
                    <div className="flex justify-between items-center mb-4">
                        <h4 className="font-bold text-slate-800 flex items-center gap-2">
                            <span className="text-xl">✨</span> บทวิเคราะห์โดย AI (Gemini)
                        </h4>
                        {!selectedVolunteerDetail.aiAnalysis && !isAnalyzing && (
                            <button 
                                onClick={() => handleAIAnalysis(selectedVolunteerDetail)}
                                className="text-xs bg-blue-600 text-white px-4 py-2 rounded-full font-bold hover:bg-blue-700 transition-all shadow-md active:scale-95"
                            >
                                วิเคราะห์ข้อมูล
                            </button>
                        )}
                    </div>
                    
                    <div className={`bg-gradient-to-br from-slate-50 to-blue-50/20 p-6 rounded-[2rem] border border-blue-100/50 italic text-slate-700 leading-relaxed min-h-[120px] relative overflow-hidden`}>
                        {isAnalyzing ? (
                            <div className="flex flex-col items-center justify-center py-8">
                                <div className="animate-spin rounded-full h-10 w-10 border-[3px] border-blue-100 border-t-blue-600 mb-3"></div>
                                <p className="text-sm font-bold text-blue-600 not-italic">กำลังสังเคราะห์ข้อมูลการปฏิบัติงาน...</p>
                            </div>
                        ) : selectedVolunteerDetail.aiAnalysis ? (
                            <div className="whitespace-pre-wrap not-italic text-sm text-slate-800 leading-6">
                                {selectedVolunteerDetail.aiAnalysis}
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center py-8 text-center">
                                <p className="text-sm text-slate-400 not-italic mb-3">ยังไม่มีการวิเคราะห์สรุปผล</p>
                                <button 
                                    onClick={() => handleAIAnalysis(selectedVolunteerDetail)}
                                    className="text-sm text-blue-600 font-bold hover:underline not-italic"
                                >
                                    คลิกเพื่อเริ่มการวิเคราะห์ด้วย AI
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                <div>
                    <h4 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <span className="text-xl">📋</span> ประวัติการเข้าร่วมกิจกรรม
                    </h4>
                    <div className="space-y-3">
                        {selectedVolunteerDetail.participationHistory.map((h, i) => {
                            const activity = activities.find(a => a.id === h.activityId);
                            return (
                                <div key={i} className="flex items-center justify-between p-4 bg-white border border-slate-100 rounded-2xl hover:bg-slate-50 transition-colors shadow-sm">
                                    <div className="flex flex-col">
                                        <span className="text-xs font-bold text-slate-400 mb-0.5">{h.timestamp.split(' ')[0]}</span>
                                        <span className="font-bold text-slate-800">
                                            {activity?.title || 'กิจกรรมทั่วไป'}
                                        </span>
                                    </div>
                                    <span className={`px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                        h.status === ParticipationStatus.ATTENDED ? 'bg-emerald-100 text-emerald-700' : 
                                        h.status === ParticipationStatus.LATE ? 'bg-amber-100 text-amber-700' :
                                        'bg-slate-100 text-slate-600'
                                    }`}>
                                        {h.status}
                                    </span>
                                </div>
                            );
                        })}
                        {selectedVolunteerDetail.participationHistory.length === 0 && (
                            <div className="text-center py-10 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                                <p className="text-slate-400 text-sm italic">ยังไม่มีประวัติการเข้าร่วมกิจกรรมในฐานข้อมูล</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <button 
                onClick={() => setSelectedVolunteerDetail(null)}
                className="w-full mt-10 bg-slate-900 hover:bg-black text-white py-4 rounded-2xl font-bold shadow-xl transition-all active:scale-95"
            >
                ปิดหน้าต่าง
            </button>
          </div>
        </div>
      )}

      {/* Clear All Custom Modal */}
      {showClearConfirm && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[110]">
          <div className="bg-white p-8 rounded-3xl w-full max-w-sm shadow-2xl animate-in fade-in zoom-in duration-200 text-center">
            <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center text-3xl mx-auto mb-4">⚠️</div>
            <h3 className="text-xl font-bold mb-2">ล้างข้อมูลทั้งหมด?</h3>
            <p className="text-slate-500 text-sm mb-6">
              คุณต้องการลบรายชื่อ อสม. ทั้งหมดออกจากระบบใช่หรือไม่? ข้อมูลที่ลบแล้วไม่สามารถกู้คืนได้
            </p>
            <div className="flex gap-3">
              <button 
                onClick={() => setShowClearConfirm(false)}
                className="flex-1 py-3 text-slate-600 font-bold hover:bg-slate-50 rounded-xl transition-colors"
              >
                ยกเลิก
              </button>
              <button 
                onClick={handleClearAll}
                className="flex-1 py-3 bg-rose-600 text-white rounded-xl font-bold shadow-lg hover:bg-rose-700 transition-colors"
              >
                ยืนยันลบทั้งหมด
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Individual Custom Modal */}
      {volunteerToDelete && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[110]">
          <div className="bg-white p-8 rounded-3xl w-full max-w-sm shadow-2xl animate-in fade-in zoom-in duration-200 text-center">
            <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center text-3xl mx-auto mb-4">🗑️</div>
            <h3 className="text-xl font-bold mb-2">ยืนยันการลบรายชื่อ</h3>
            <p className="text-slate-500 text-sm mb-6">
              คุณแน่ใจหรือไม่ว่าต้องการลบรายชื่อ <br/><span className="font-bold text-slate-800">"{volunteerToDelete.name}"</span> ออกจากระบบ?
            </p>
            <div className="flex gap-3">
              <button 
                onClick={() => setVolunteerToDelete(null)}
                className="flex-1 py-3 text-slate-600 font-bold hover:bg-slate-50 rounded-xl transition-colors"
              >
                ยกเลิก
              </button>
              <button 
                onClick={confirmDeleteIndividual}
                className="flex-1 py-3 bg-rose-600 text-white rounded-xl font-bold shadow-lg hover:bg-rose-700 transition-colors"
              >
                ยืนยันการลบ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Volunteer Modal */}
      {editingVolunteer && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[100]">
          <div className="bg-white p-6 rounded-3xl w-full max-w-md shadow-2xl animate-in fade-in zoom-in duration-200">
            <h3 className="text-xl font-bold mb-4">แก้ไขข้อมูล อสม. 📝</h3>
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">ชื่อ-นามสกุล</label>
                <input 
                  type="text" required
                  className="w-full border p-2.5 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                  value={editingVolunteer.name}
                  onChange={e => setEditingVolunteer({...editingVolunteer, name: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">หมู่บ้าน/สังกัด</label>
                <input 
                  type="text" required
                  className="w-full border p-2.5 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                  value={editingVolunteer.village}
                  onChange={e => setEditingVolunteer({...editingVolunteer, village: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">เบอร์โทรศัพท์</label>
                <input 
                  type="text"
                  className="w-full border p-2.5 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                  value={editingVolunteer.phone}
                  onChange={e => setEditingVolunteer({...editingVolunteer, phone: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">สถานะ</label>
                <select 
                  className="w-full border p-2.5 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                  value={editingVolunteer.status}
                  onChange={e => setEditingVolunteer({...editingVolunteer, status: e.target.value as 'Active' | 'Inactive'})}
                >
                  <option value="Active">Active (ปฏิบัติงาน)</option>
                  <option value="Inactive">Inactive (พักงาน)</option>
                </select>
              </div>
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setEditingVolunteer(null)} className="flex-1 py-3 text-slate-600 font-bold hover:bg-slate-50 rounded-xl transition-colors">ยกเลิก</button>
                <button type="submit" className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-bold shadow-lg hover:bg-blue-700 transition-colors">บันทึก</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[100]">
          <div className="bg-white p-8 rounded-3xl w-full max-w-2xl shadow-2xl animate-in fade-in zoom-in duration-200">
            <h3 className="text-xl font-bold mb-2">นำเข้ารายชื่อ อสม. 🏥</h3>
            <p className="text-sm text-slate-500 mb-4">
              วางข้อมูลจาก Excel ลงในช่องด้านล่าง (ระบบรองรับ 175+ รายชื่อ)
            </p>
            
            <textarea 
              className="w-full h-64 border-2 border-slate-100 rounded-2xl p-4 font-sans text-sm focus:border-blue-500 focus:ring-4 focus:ring-blue-50 focus:outline-none mb-4 transition-all"
              placeholder="วางข้อมูลที่นี่..."
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              disabled={isImporting}
            ></textarea>

            <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
              <div className="text-sm font-bold text-blue-600 bg-blue-50 px-4 py-2 rounded-full">
                {isImporting ? 'กำลังบันทึกข้อมูล...' : `ตรวจพบรายชื่อ: ${parsedData.length} คน`}
              </div>
              <div className="flex gap-3 w-full sm:w-auto">
                <button 
                  onClick={() => setShowImportModal(false)}
                  disabled={isImporting}
                  className="flex-1 sm:px-6 py-3 text-slate-600 font-bold hover:bg-slate-50 rounded-xl transition-colors disabled:opacity-50"
                >
                  ยกเลิก
                </button>
                <button 
                  onClick={handleImport}
                  disabled={parsedData.length === 0 || isImporting}
                  className={`flex-[2] sm:px-10 py-3 rounded-xl font-bold shadow-lg transition-all ${
                    parsedData.length > 0 && !isImporting
                    ? 'bg-blue-600 text-white hover:bg-blue-700' 
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {isImporting ? '⏳ กำลังบันทึก...' : `บันทึก ${parsedData.length} รายชื่อ`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VolunteerManager;
