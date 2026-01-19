
import React, { useState, useEffect, useMemo } from 'react';
import { Volunteer, Activity, ParticipationRecord, VolunteerSummary, ParticipationStatus } from '../types';
import { analyzeVolunteerPerformance } from '../services/geminiService';
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

interface EvaluationReportProps {
  volunteers: Volunteer[];
  activities: Activity[];
  records: ParticipationRecord[];
}

const EvaluationReport: React.FC<EvaluationReportProps> = ({ volunteers, activities, records }) => {
  const [summaries, setSummaries] = useState<VolunteerSummary[]>([]);
  const [selectedVoter, setSelectedVoter] = useState<VolunteerSummary | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  // Filtering States
  const [searchTerm, setSearchTerm] = useState('');
  const [rateFilter, setRateFilter] = useState<'All' | 'High' | 'Medium' | 'Low'>('All');

  // Monthly Report States
  const [showMonthlyModal, setShowMonthlyModal] = useState(false);
  const [selectedYearMonth, setSelectedYearMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  const [isGeneratingMonthlyAI, setIsGeneratingMonthlyAI] = useState(false);
  const [monthlyAISummary, setMonthlyAISummary] = useState('');

  useEffect(() => {
    const data = volunteers.map(v => {
      const vRecords = records.filter(r => r.volunteerId === v.id);
      const attended = vRecords.filter(r => r.status === ParticipationStatus.ATTENDED || r.status === ParticipationStatus.LATE).length;
      return {
        volunteer: v,
        totalActivities: activities.length,
        attendedCount: attended,
        attendanceRate: activities.length > 0 ? Math.round((attended / activities.length) * 100) : 0,
        participationHistory: vRecords
      };
    });
    setSummaries(data);
  }, [volunteers, activities, records]);

  // Derived filtered summaries
  const filteredSummaries = useMemo(() => {
    return summaries.filter(s => {
      const matchesName = s.volunteer.name.toLowerCase().includes(searchTerm.toLowerCase());
      let matchesRate = true;
      if (rateFilter === 'High') matchesRate = s.attendanceRate >= 80;
      else if (rateFilter === 'Medium') matchesRate = s.attendanceRate >= 50 && s.attendanceRate < 80;
      else if (rateFilter === 'Low') matchesRate = s.attendanceRate < 50;
      
      return matchesName && matchesRate;
    });
  }, [summaries, searchTerm, rateFilter]);

  const handleAIAnalysis = async (summary: VolunteerSummary) => {
    setIsAnalyzing(true);
    const analysis = await analyzeVolunteerPerformance(summary);
    setSelectedVoter({ ...summary, aiAnalysis: analysis });
    setIsAnalyzing(false);
  };

  const getGrade = (rate: number) => {
    if (rate >= 80) return 'ดีเยี่ยม (A)';
    if (rate >= 70) return 'ดี (B)';
    if (rate >= 50) return 'ผ่าน (C)';
    return 'ควรปรับปรุง (D)';
  };

  const exportToCSV = () => {
    if (filteredSummaries.length === 0) return;
    const headers = ['ชื่อ-นามสกุล', 'หมู่บ้าน', 'จำนวนกิจกรรมที่เข้าร่วม', 'กิจกรรมทั้งหมด', 'ร้อยละการเข้าร่วม', 'เกรดประเมิน'];
    const rows = filteredSummaries.map(s => [
      s.volunteer.name,
      s.volunteer.village,
      s.attendedCount,
      s.totalActivities,
      `${s.attendanceRate}%`,
      getGrade(s.attendanceRate)
    ]);
    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const BOM = '\uFEFF';
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `รายงานสรุปผล_อสม_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Monthly Report Calculations
  const monthlyData = useMemo(() => {
    const parts = selectedYearMonth.split('-');
    const year = parseInt(parts[0]);
    const month = parseInt(parts[1]);
    
    const filteredActivities = activities.filter(a => {
      const d = new Date(a.date);
      return d.getFullYear() === year && (d.getMonth() + 1) === month;
    });

    const activityIds = filteredActivities.map(a => a.id);
    const monthlySummaries = volunteers.map(v => {
      const vRecords = records.filter(r => r.volunteerId === v.id && activityIds.includes(r.activityId));
      const attended = vRecords.filter(r => r.status === ParticipationStatus.ATTENDED || r.status === ParticipationStatus.LATE).length;
      return {
        volunteer: v,
        total: filteredActivities.length,
        attended: attended,
        rate: filteredActivities.length > 0 ? Math.round((attended / filteredActivities.length) * 100) : 0
      };
    });

    const avgRate = monthlySummaries.length > 0 
      ? Math.round(monthlySummaries.reduce((acc, curr) => acc + curr.rate, 0) / monthlySummaries.length) 
      : 0;

    return {
      activities: filteredActivities,
      summaries: monthlySummaries,
      avgRate: avgRate,
      monthName: new Date(year, month - 1).toLocaleDateString('th-TH', { month: 'long', year: 'numeric' })
    };
  }, [selectedYearMonth, activities, records, volunteers]);

  const handleGenerateMonthlyAI = async () => {
    setIsGeneratingMonthlyAI(true);
    const prompt = `
      กรุณาสรุปภาพรวมผลการดำเนินงานของกลุ่ม อสม. สำหรับเดือน ${monthlyData.monthName}
      ข้อมูลประกอบ:
      - จำนวนกิจกรรมทั้งหมดในเดือนนี้: ${monthlyData.activities.length} กิจกรรม
      - หัวข้อกิจกรรม: ${monthlyData.activities.map(a => a.title).join(', ')}
      - จำนวน อสม. ทั้งหมด: ${volunteers.length} คน
      - อัตราการเข้าถึงเฉลี่ย: ${monthlyData.avgRate}%
      
      กรุณาสรุปสั้นๆ ในรูปแบบทางการ:
      1. ภาพรวมความร่วมมือของ อสม.
      2. ความสำเร็จหรือจุดที่น่าสนใจในเดือนนี้
      3. ข้อเสนอแนะสำหรับการจัดกิจกรรมในเดือนถัดไป
    `;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt
      });
      setMonthlyAISummary(response.text || "ไม่พบข้อมูลสรุป");
    } catch (e) {
      setMonthlyAISummary("เกิดข้อผิดพลาดในการสรุปข้อมูล");
    }
    setIsGeneratingMonthlyAI(false);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 no-print">
        <h2 className="text-2xl font-bold text-slate-800">รายงานประเมินผล</h2>
        <div className="flex flex-wrap gap-2">
          <button 
            onClick={() => setShowMonthlyModal(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl font-bold shadow-sm transition-all flex items-center gap-2 text-sm"
          >
            <span>📅</span> สรุปรายเดือน (PDF)
          </button>
          <button 
            onClick={exportToCSV}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl font-bold shadow-sm transition-all flex items-center gap-2 text-sm"
          >
            <span>📥</span> ส่งออกเป็น CSV
          </button>
        </div>
      </div>

      {/* Filters Section */}
      <div className="flex flex-col md:flex-row gap-4 no-print">
        <div className="relative flex-1">
          <input 
            type="text" 
            placeholder="ค้นหาชื่อ อสม. ..."
            className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl shadow-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <span className="absolute left-3 top-3.5 text-slate-400 text-xl">🔍</span>
        </div>
        <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-4 py-2 shadow-sm min-w-[240px]">
          <span className="text-slate-400 text-sm font-medium whitespace-nowrap">ร้อยละการเข้ากิจกรรม:</span>
          <select 
            className="flex-1 bg-transparent border-none outline-none text-slate-700 font-semibold cursor-pointer text-sm"
            value={rateFilter}
            onChange={(e) => setRateFilter(e.target.value as any)}
          >
            <option value="All">ทั้งหมด</option>
            <option value="High">{"ดีเยี่ยม (>= 80%)"}</option>
            <option value="Medium">{"ผ่านเกณฑ์ (50-79%)"}</option>
            <option value="Low">{"ควรปรับปรุง (< 50%)"}</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden overflow-x-auto no-print">
        <table className="w-full text-left min-w-[800px]">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr>
              <th className="p-4 text-sm font-bold text-slate-700">ชื่อ-นามสกุล</th>
              <th className="p-4 text-sm font-bold text-slate-700">หมู่บ้าน</th>
              <th className="p-4 text-sm font-bold text-slate-700">กิจกรรมที่เข้าร่วม</th>
              <th className="p-4 text-sm font-bold text-slate-700">คิดเป็นร้อยละ</th>
              <th className="p-4 text-sm font-bold text-slate-700">เกรดประเมิน</th>
              <th className="p-4 text-sm font-bold text-slate-700"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredSummaries.map((s, idx) => (
              <tr key={idx} className="hover:bg-slate-50 transition-colors">
                <td className="p-4">
                  <p className="font-semibold text-slate-800">{s.volunteer.name}</p>
                </td>
                <td className="p-4 text-sm text-slate-500">{s.volunteer.village}</td>
                <td className="p-4 text-sm text-slate-800">{s.attendedCount} / {s.totalActivities} ครั้ง</td>
                <td className="p-4">
                  <div className="flex items-center gap-2">
                    <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full ${s.attendanceRate >= 80 ? 'bg-emerald-500' : s.attendanceRate >= 50 ? 'bg-amber-500' : 'bg-rose-500'}`}
                        style={{ width: `${s.attendanceRate}%` }}
                      ></div>
                    </div>
                    <span className="text-xs font-bold text-slate-700">{s.attendanceRate}%</span>
                  </div>
                </td>
                <td className="p-4">
                  <span className={`px-2 py-1 rounded text-xs font-bold ${
                    s.attendanceRate >= 80 ? 'bg-emerald-100 text-emerald-700' : 
                    s.attendanceRate >= 50 ? 'bg-amber-100 text-amber-700' : 'bg-rose-100 text-rose-700'
                  }`}>
                    {getGrade(s.attendanceRate)}
                  </span>
                </td>
                <td className="p-4 text-right">
                  <button 
                    onClick={() => {
                        setSelectedVoter(s);
                        if (!s.aiAnalysis) handleAIAnalysis(s);
                    }}
                    className="text-blue-600 hover:text-blue-800 font-bold text-sm"
                  >
                    รายละเอียด / AI สรุปผล
                  </button>
                </td>
              </tr>
            ))}
            {filteredSummaries.length === 0 && (
              <tr>
                <td colSpan={6} className="p-10 text-center text-slate-400">
                  {summaries.length === 0 ? 'ไม่มีข้อมูลสำหรับออกรายงาน' : 'ไม่พบข้อมูลที่ตรงกับเงื่อนไขการค้นหา'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Individual Analysis Modal */}
      {selectedVoter && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[100] no-print">
          <div className="bg-white p-8 rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl relative">
            <button 
              onClick={() => setSelectedVoter(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 text-2xl"
            >
              ✕
            </button>
            <div className="flex items-center gap-4 mb-6">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center text-3xl">🧑‍⚕️</div>
                <div>
                    <h3 className="text-2xl font-bold text-slate-800">{selectedVoter.volunteer.name}</h3>
                    <p className="text-slate-500">สังกัด: {selectedVoter.volunteer.village}</p>
                </div>
            </div>
            <div className="grid grid-cols-3 gap-4 mb-8">
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-center">
                    <p className="text-xs text-slate-500 mb-1">กิจกรรมทั้งหมด</p>
                    <p className="text-xl font-bold">{selectedVoter.totalActivities}</p>
                </div>
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-center">
                    <p className="text-xs text-slate-500 mb-1">เข้าร่วมจริง</p>
                    <p className="text-xl font-bold text-blue-600">{selectedVoter.attendedCount}</p>
                </div>
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-center">
                    <p className="text-xs text-slate-500 mb-1">ความสม่ำเสมอ</p>
                    <p className="text-xl font-bold text-emerald-600">{selectedVoter.attendanceRate}%</p>
                </div>
            </div>
            <div className="space-y-6">
                <div>
                    <h4 className="font-bold text-slate-800 mb-2 flex items-center gap-2">
                        <span className="text-blue-500">✨</span> บทวิเคราะห์โดย AI (Gemini)
                    </h4>
                    <div className="bg-blue-50/50 p-6 rounded-2xl border border-blue-100 italic text-slate-700 leading-relaxed min-h-[100px]">
                        {isAnalyzing ? (
                            <div className="flex flex-col items-center justify-center py-4">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-2"></div>
                                <p className="text-sm text-blue-600 not-italic">กำลังประมวลผลการปฏิบัติงาน...</p>
                            </div>
                        ) : (
                            <div className="whitespace-pre-wrap not-italic text-sm leading-6">
                                {selectedVoter.aiAnalysis}
                            </div>
                        )}
                    </div>
                </div>
            </div>
            <button onClick={() => setSelectedVoter(null)} className="w-full mt-8 bg-slate-800 hover:bg-slate-900 text-white py-3 rounded-xl font-bold shadow-lg transition-all">ตกลง</button>
          </div>
        </div>
      )}

      {/* Monthly Report Modal / PDF Preview */}
      {showMonthlyModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[150] no-print">
          <div className="bg-white p-8 rounded-[2.5rem] w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl relative flex flex-col">
            <button 
              onClick={() => setShowMonthlyModal(false)}
              className="absolute top-6 right-6 text-slate-400 hover:text-slate-600 text-2xl"
            >✕</button>
            
            <div className="flex justify-between items-center mb-8 pr-12">
              <div>
                <h3 className="text-2xl font-black text-slate-900">สรุปรายงานประจำเดือน 📅</h3>
                <p className="text-slate-500">โปรดเลือกเดือนและปีที่ต้องการสรุปผล</p>
              </div>
              <input 
                type="month" 
                value={selectedYearMonth}
                onChange={(e) => { setSelectedYearMonth(e.target.value); setMonthlyAISummary(''); }}
                className="border-2 border-slate-100 p-2 rounded-xl font-bold text-blue-600 outline-none focus:border-blue-500"
              />
            </div>

            {/* Print Preview Container */}
            <div className="flex-1 bg-slate-50 p-6 md:p-10 rounded-3xl border border-slate-200 overflow-y-auto" id="printable-report">
              <div className="bg-white p-10 shadow-sm border border-slate-200 min-h-[842px] mx-auto max-w-[800px] print-container">
                <div className="text-center mb-10 border-b-4 border-blue-600 pb-6">
                  <h1 className="text-3xl font-black text-blue-800 mb-2">รายงานสรุปผลการปฏิบัติงาน อสม.</h1>
                  <p className="text-lg font-bold text-slate-600">ประจำเดือน {monthlyData.monthName}</p>
                </div>

                <div className="grid grid-cols-3 gap-6 mb-10">
                  <div className="text-center border p-4 rounded-2xl">
                    <p className="text-xs uppercase font-bold text-slate-400 mb-1">กิจกรรมจัดขึ้น</p>
                    <p className="text-3xl font-black text-slate-800">{monthlyData.activities.length}</p>
                  </div>
                  <div className="text-center border p-4 rounded-2xl bg-blue-50 border-blue-100">
                    <p className="text-xs uppercase font-bold text-blue-400 mb-1">อสม. ปฏิบัติงาน</p>
                    <p className="text-3xl font-black text-blue-800">{volunteers.length}</p>
                  </div>
                  <div className="text-center border p-4 rounded-2xl bg-emerald-50 border-emerald-100">
                    <p className="text-xs uppercase font-bold text-emerald-400 mb-1">อัตราเช็คอินเฉลี่ย</p>
                    <p className="text-3xl font-black text-emerald-800">{monthlyData.avgRate}%</p>
                  </div>
                </div>

                <div className="mb-10">
                  <h4 className="font-black text-slate-800 mb-4 text-lg border-l-4 border-blue-600 pl-3">สรุปผลเชิงวิเคราะห์ (Executive Summary)</h4>
                  <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 min-h-[100px]">
                    {isGeneratingMonthlyAI ? (
                      <div className="flex items-center gap-3 justify-center py-4">
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                        <p className="text-sm text-blue-600 font-bold">กำลังใช้ AI สรุปข้อมูล...</p>
                      </div>
                    ) : monthlyAISummary ? (
                      <p className="text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">{monthlyAISummary}</p>
                    ) : (
                      <div className="text-center no-print">
                        <button 
                          onClick={handleGenerateMonthlyAI}
                          className="text-sm font-bold text-blue-600 hover:underline"
                        >คลิกเพื่อสร้างบทสรุปภาพรวมด้วย AI ✨</button>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <h4 className="font-black text-slate-800 mb-4 text-lg border-l-4 border-blue-600 pl-3">ตารางคะแนนความร่วมมือ อสม.</h4>
                  <table className="w-full border-collapse text-sm">
                    <thead>
                      <tr className="bg-slate-100">
                        <th className="border p-2 text-left">ชื่อ-นามสกุล</th>
                        <th className="border p-2 text-center">เข้า/รวม</th>
                        <th className="border p-2 text-center">ร้อยละ</th>
                        <th className="border p-2 text-center">ระดับผลงาน</th>
                      </tr>
                    </thead>
                    <tbody>
                      {monthlyData.summaries.map((s, idx) => (
                        <tr key={idx}>
                          <td className="border p-2">{s.volunteer.name}</td>
                          <td className="border p-2 text-center">{s.attended}/{s.total}</td>
                          <td className="border p-2 text-center">{s.rate}%</td>
                          <td className="border p-2 text-center font-bold">
                            {s.rate >= 80 ? 'ดีเยี่ยม' : s.rate >= 50 ? 'ปกติ' : 'ต้องพัฒนา'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-20 text-right pr-10">
                  <div className="inline-block border-t border-slate-300 pt-2 px-10">
                    <p className="text-sm text-slate-500">ลงชื่อ ผู้รับผิดชอบงาน อสม.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex gap-4 mt-8">
              <button 
                onClick={() => setShowMonthlyModal(false)}
                className="flex-1 py-4 text-slate-600 font-bold hover:bg-slate-50 rounded-2xl"
              >ปิดหน้าต่าง</button>
              <button 
                onClick={handlePrint}
                className="flex-[2] bg-blue-600 hover:bg-blue-700 text-white py-4 rounded-2xl font-bold shadow-xl flex items-center justify-center gap-2"
              >
                <span>🖨️</span> พิมพ์รายงาน / บันทึกเป็น PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Monthly Report Print View (Hidden in Screen) */}
      <div className="print-only">
        <div className="bg-white p-10 min-h-screen">
          <div className="text-center mb-10 border-b-4 border-blue-600 pb-6">
            <h1 className="text-3xl font-black text-blue-800 mb-2">รายงานสรุปผลการปฏิบัติงาน อสม.</h1>
            <p className="text-lg font-bold text-slate-600">ประจำเดือน {monthlyData.monthName}</p>
          </div>
          <div className="grid grid-cols-3 gap-6 mb-10">
            <div className="text-center border p-4 rounded-2xl">
              <p className="text-xs font-bold text-slate-400 mb-1">กิจกรรมจัดขึ้น</p>
              <p className="text-3xl font-black text-slate-800">{monthlyData.activities.length}</p>
            </div>
            <div className="text-center border p-4 rounded-2xl">
              <p className="text-xs font-bold text-slate-400 mb-1">อสม. ปฏิบัติงาน</p>
              <p className="text-3xl font-black text-slate-800">{volunteers.length}</p>
            </div>
            <div className="text-center border p-4 rounded-2xl">
              <p className="text-xs font-bold text-slate-400 mb-1">อัตราเช็คอินเฉลี่ย</p>
              <p className="text-3xl font-black text-slate-800">{monthlyData.avgRate}%</p>
            </div>
          </div>
          <div className="mb-10">
            <h4 className="font-black text-slate-800 mb-4 text-lg border-l-4 border-blue-600 pl-3">สรุปผลเชิงวิเคราะห์ (Executive Summary)</h4>
            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
              <p className="text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">{monthlyAISummary || "ไม่มีบทสรุปวิเคราะห์"}</p>
            </div>
          </div>
          <div>
            <h4 className="font-black text-slate-800 mb-4 text-lg border-l-4 border-blue-600 pl-3">ตารางคะแนนความร่วมมือ อสม.</h4>
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border p-2 text-left">ชื่อ-นามสกุล</th>
                  <th className="border p-2 text-center">เข้า/รวม</th>
                  <th className="border p-2 text-center">ร้อยละ</th>
                  <th className="border p-2 text-center">ระดับผลงาน</th>
                </tr>
              </thead>
              <tbody>
                {monthlyData.summaries.map((s, idx) => (
                  <tr key={idx}>
                    <td className="border p-2">{s.volunteer.name}</td>
                    <td className="border p-2 text-center">{s.attended}/{s.total}</td>
                    <td className="border p-2 text-center">{s.rate}%</td>
                    <td className="border p-2 text-center">{s.rate >= 80 ? 'ดีเยี่ยม' : s.rate >= 50 ? 'ปกติ' : 'ต้องพัฒนา'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-20 text-right pr-10">
            <div className="inline-block border-t border-slate-400 pt-2 px-10">
              <p className="text-sm text-slate-600">ลงชื่อ ผู้รับผิดชอบงาน อสม.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EvaluationReport;
