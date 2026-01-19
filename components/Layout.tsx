
import React, { useState, useEffect } from 'react';
import { UserRole } from '../types';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  userRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  onLogout: () => void;
  currentUser: any;
}

const Layout: React.FC<LayoutProps> = ({ children, activeTab, setActiveTab, userRole, onRoleChange, onLogout, currentUser }) => {
  const [showToast, setShowToast] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const menuItems = [
    { id: 'dashboard', label: 'ภาพรวม', icon: '📊' },
    { id: 'activities', label: 'กิจกรรม', icon: '📅' },
    { id: 'volunteers', label: 'รายชื่อ อสม.', icon: '👥' },
    { id: 'reports', label: 'สรุปผล/ประเมิน', icon: '📝' },
  ];

  const isAdmin = userRole === UserRole.ADMIN;

  const handleRoleToggle = (newRole: UserRole) => {
    if (newRole === userRole) return;
    onRoleChange(newRole);
    setToastMsg(`เปลี่ยนสิทธิ์เป็น: ${newRole === UserRole.ADMIN ? 'ผู้ดูแลระบบ' : 'เจ้าหน้าที่'}`);
    setShowToast(true);
  };

  useEffect(() => {
    if (showToast) {
      const timer = setTimeout(() => setShowToast(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [showToast]);

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-slate-50 relative">
      {/* Toast Notification */}
      {showToast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[200] bg-slate-800 text-white px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3 animate-in slide-in-from-top duration-300">
          <span className="text-xl">🛡️</span>
          <span className="font-bold text-sm">{toastMsg}</span>
        </div>
      )}

      {/* Sidebar for Desktop */}
      <aside className="hidden md:flex flex-col w-64 bg-white border-r border-slate-200 sticky top-0 h-screen">
        <div className="p-6 border-b border-slate-100">
          <h1 className="text-xl font-bold text-blue-700 flex items-center gap-2">
            <span className="text-2xl">🏥</span> อสม. สมาร์ทแทร็ก
          </h1>
        </div>
        <nav className="flex-1 p-4 space-y-2">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all active:scale-95 ${
                activeTab === item.id
                  ? 'bg-blue-600 text-white font-bold shadow-md shadow-blue-200'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <span className="text-xl">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>
        
        <div className="p-4 border-t border-slate-100 space-y-4 bg-slate-50/50">
          {/* User Display */}
          <div className="px-1 mb-2">
            <div className="flex items-center gap-3 mb-4">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold shadow-sm transition-colors ${isAdmin ? 'bg-blue-600' : 'bg-emerald-600'}`}>
                {currentUser?.name?.substring(0, 1) || 'U'}
              </div>
              <div className="overflow-hidden">
                <p className="text-sm font-bold text-slate-800 truncate">{currentUser?.name || 'ผู้ใช้งาน'}</p>
                <p className="text-[10px] text-slate-500 truncate">{isAdmin ? 'ผู้ดูแลระบบ' : 'เจ้าหน้าที่ อสม.'}</p>
              </div>
            </div>
            
            <button 
              onClick={onLogout}
              className="w-full flex items-center justify-center gap-2 py-2 text-xs font-bold text-rose-500 bg-rose-50 rounded-lg hover:bg-rose-100 transition-colors"
            >
              <span>🚪</span> ออกจากระบบ
            </button>
          </div>

          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
            <p className="text-[10px] uppercase font-bold text-slate-400 mb-3 tracking-wider">ระดับสิทธิ์การเข้าถึง</p>
            <div className="grid grid-cols-1 gap-2">
              <button 
                onClick={() => handleRoleToggle(UserRole.ADMIN)}
                className={`flex items-center gap-2 text-xs px-3 py-2.5 rounded-xl text-left transition-all border ${
                  isAdmin 
                  ? 'bg-blue-600 text-white font-bold border-blue-600 shadow-sm' 
                  : 'text-slate-500 border-slate-100 hover:border-blue-200 hover:bg-blue-50/30'
                }`}
              >
                <span className={isAdmin ? 'opacity-100' : 'opacity-40'}>🛡️</span>
                <span>Admin (ผู้ดูแล)</span>
              </button>
              <button 
                onClick={() => handleRoleToggle(UserRole.USER)}
                className={`flex items-center gap-2 text-xs px-3 py-2.5 rounded-xl text-left transition-all border ${
                  !isAdmin 
                  ? 'bg-blue-600 text-white font-bold border-blue-600 shadow-sm' 
                  : 'text-slate-500 border-slate-100 hover:border-blue-200 hover:bg-blue-50/30'
                }`}
              >
                <span className={!isAdmin ? 'opacity-100' : 'opacity-40'}>👤</span>
                <span>Staff (เจ้าหน้าที่)</span>
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Top Nav */}
      <div className="md:hidden bg-white border-b p-4 flex justify-between items-center sticky top-0 z-50">
        <h1 className="text-lg font-bold text-blue-700 flex items-center gap-2">
          <span>🏥</span> อสม. สมาร์ท
        </h1>
        <div className="flex items-center gap-3">
          <button 
            onClick={onLogout}
            className="text-xs font-bold text-rose-500 p-2 bg-rose-50 rounded-lg"
          >
            🚪
          </button>
          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-sm transition-colors ${isAdmin ? 'bg-blue-600' : 'bg-emerald-600'}`}>
            {currentUser?.name?.substring(0, 1) || 'U'}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto">
        <div className="max-w-6xl mx-auto">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-md border-t border-slate-200 flex justify-around p-2 z-50 shadow-[0_-2px_15px_rgba(0,0,0,0.08)]">
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-all active:scale-90 ${
              activeTab === item.id ? 'text-blue-700 bg-blue-50/50' : 'text-slate-400'
            }`}
          >
            <span className="text-xl">{item.icon}</span>
            <span className="text-[10px] font-bold">{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
};

export default Layout;
