
import React, { useState } from 'react';

interface LoginProps {
  onLogin: (phone: string) => boolean;
  onRegister: (data: { name: string; village: string; phone: string }) => boolean;
}

const Login: React.FC<LoginProps> = ({ onLogin, onRegister }) => {
  const [isRegistering, setIsRegistering] = useState(false);
  const [phone, setPhone] = useState('');
  const [regData, setRegData] = useState({ name: '', village: '', phone: '' });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLoginSubmit = (e?: React.FormEvent, directPhone?: string) => {
    if (e) e.preventDefault();
    setError('');
    
    const phoneToUse = directPhone || phone;
    
    if (phoneToUse.length < 9) {
      setError('กรุณากรอกหมายเลขโทรศัพท์ให้ถูกต้อง');
      return;
    }

    setIsLoading(true);
    setTimeout(() => {
      const success = onLogin(phoneToUse);
      if (!success) {
        setError('ไม่พบหมายเลขโทรศัพท์นี้ในระบบ กรุณาลงทะเบียนใหม่');
        setIsLoading(false);
      }
    }, 800);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!regData.name || !regData.village || regData.phone.length < 9) {
      setError('กรุณากรอกข้อมูลให้ครบถ้วนและถูกต้อง');
      return;
    }

    setIsLoading(true);
    setTimeout(() => {
      const success = onRegister(regData);
      if (!success) {
        setError('หมายเลขโทรศัพท์นี้มีการลงทะเบียนไว้แล้ว');
        setIsLoading(false);
      }
    }, 800);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-blue-600 rounded-3xl shadow-xl shadow-blue-200 mb-6 animate-bounce duration-[3000ms]">
            <span className="text-4xl text-white">🏥</span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight mb-2">อสม. สมาร์ทแทร็ก</h1>
          <p className="text-slate-500 font-medium">ระบบบริหารจัดการกิจกรรมและอาสาสมัคร</p>
        </div>

        <div className="bg-white rounded-[2rem] p-8 shadow-2xl shadow-slate-200 border border-slate-100">
          <h2 className="text-xl font-bold text-slate-800 mb-6">
            {isRegistering ? 'ลงทะเบียน อสม. ใหม่ 📝' : 'ลงชื่อเข้าใช้งาน 🔐'}
          </h2>
          
          {isRegistering ? (
            /* Registration Form */
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1 ml-1">ชื่อ-นามสกุล</label>
                <input 
                  type="text" 
                  placeholder="ระบุชื่อและนามสกุล"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-400 transition-all"
                  value={regData.name}
                  onChange={(e) => setRegData({...regData, name: e.target.value})}
                  disabled={isLoading}
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1 ml-1">หมู่บ้าน / สังกัด</label>
                <input 
                  type="text" 
                  placeholder="เช่น หมู่ 1 บ้านนาดี"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-400 transition-all"
                  value={regData.village}
                  onChange={(e) => setRegData({...regData, village: e.target.value})}
                  disabled={isLoading}
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1 ml-1">หมายเลขโทรศัพท์</label>
                <input 
                  type="tel" 
                  placeholder="เช่น 0812345678"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-400 transition-all"
                  value={regData.phone}
                  onChange={(e) => setRegData({...regData, phone: e.target.value.replace(/\D/g, '')})}
                  disabled={isLoading}
                />
              </div>
              {error && <p className="text-xs font-bold text-rose-500 ml-1">❌ {error}</p>}
              <button 
                type="submit"
                disabled={isLoading}
                className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 rounded-2xl font-bold text-white shadow-lg shadow-emerald-100 transition-all active:scale-95 flex items-center justify-center gap-2"
              >
                {isLoading ? 'กำลังบันทึกข้อมูล...' : 'ลงทะเบียนและเข้าใช้งาน'}
              </button>
              <button 
                type="button"
                onClick={() => { setIsRegistering(false); setError(''); }}
                className="w-full py-2 text-sm font-bold text-slate-500 hover:text-blue-600 transition-colors"
              >
                มีบัญชีอยู่แล้ว? เข้าสู่ระบบ
              </button>
            </form>
          ) : (
            /* Login Form */
            <div className="space-y-6">
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">หมายเลขโทรศัพท์</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">📞</span>
                    <input 
                      type="tel" 
                      placeholder="กรอกเบอร์โทรศัพท์"
                      className={`w-full pl-12 pr-4 py-4 bg-slate-50 border rounded-2xl outline-none transition-all focus:ring-4 focus:ring-blue-100 ${
                        error ? 'border-rose-300 bg-rose-50' : 'border-slate-100 focus:border-blue-400'
                      }`}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                      disabled={isLoading}
                    />
                  </div>
                  {error && <p className="mt-2 text-xs font-bold text-rose-500 ml-1">❌ {error}</p>}
                </div>

                <button 
                  type="submit"
                  disabled={isLoading}
                  className={`w-full py-4 rounded-2xl font-bold text-white shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2 ${
                    isLoading ? 'bg-slate-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 shadow-blue-200'
                  }`}
                >
                  {isLoading ? 'กำลังตรวจสอบ...' : 'เข้าสู่ระบบ'}
                </button>
              </form>

              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <div className="flex-1 h-px bg-slate-100"></div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">ทางเลือกอื่น</span>
                  <div className="flex-1 h-px bg-slate-100"></div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button 
                    type="button"
                    onClick={() => handleLoginSubmit(undefined, '0800000000')}
                    disabled={isLoading}
                    className="flex flex-col items-center gap-1 p-3 bg-indigo-50 border border-indigo-100 text-indigo-700 rounded-2xl font-bold hover:bg-indigo-100 transition-all active:scale-95 disabled:opacity-50"
                  >
                    <span className="text-xl">🛡️</span>
                    <span className="text-xs">แอดมิน</span>
                  </button>
                  <button 
                    type="button"
                    onClick={() => handleLoginSubmit(undefined, '0812345678')}
                    disabled={isLoading}
                    className="flex flex-col items-center gap-1 p-3 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-2xl font-bold hover:bg-emerald-100 transition-all active:scale-95 disabled:opacity-50"
                  >
                    <span className="text-xl">👤</span>
                    <span className="text-xs">เจ้าหน้าที่</span>
                  </button>
                </div>

                <button 
                  type="button"
                  onClick={() => { setIsRegistering(true); setError(''); }}
                  className="w-full py-4 bg-white border-2 border-slate-100 text-slate-600 rounded-2xl font-bold hover:bg-slate-50 transition-all flex items-center justify-center gap-2"
                >
                  <span>🆕</span> ลงทะเบียน อสม. ใหม่
                </button>
              </div>
            </div>
          )}

          <div className="mt-8 pt-6 border-t border-slate-50 text-center">
            <p className="text-[10px] text-slate-400 uppercase font-bold tracking-widest mb-3">ระบบทดสอบ (Demo Mode)</p>
            <div className="text-xs text-slate-500 space-y-1">
              <p>สามารถใช้ปุ่ม <span className="text-indigo-600 font-bold">Admin</span> หรือ <span className="text-emerald-600 font-bold">Staff</span> ด้านบน</p>
              <p>เพื่อเข้าชมฟีเจอร์ต่างๆ ได้ทันที</p>
            </div>
          </div>
        </div>

        <p className="text-center mt-8 text-slate-400 text-xs font-medium">
          &copy; 2024 VHV SmartTrack Platform. All rights reserved.
        </p>
      </div>
    </div>
  );
};

export default Login;
