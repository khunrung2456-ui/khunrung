
import React, { useState, useEffect } from 'react';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import ActivityManager from './components/ActivityManager';
import VolunteerManager from './components/VolunteerManager';
import EvaluationReport from './components/EvaluationReport';
import Login from './components/Login';
import { MOCK_VOLUNTEERS, MOCK_ACTIVITIES } from './constants';
import { Activity, Volunteer, ParticipationRecord, UserRole } from './types';

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [userRole, setUserRole] = useState<UserRole>(UserRole.USER);
  const [currentUser, setCurrentUser] = useState<any>(null);
  
  const [volunteers, setVolunteers] = useState<Volunteer[]>(MOCK_VOLUNTEERS);
  const [activities, setActivities] = useState<Activity[]>(MOCK_ACTIVITIES);
  const [records, setRecords] = useState<ParticipationRecord[]>([]);

  // Local storage persistence
  useEffect(() => {
    const savedActivities = localStorage.getItem('vhv_activities');
    const savedRecords = localStorage.getItem('vhv_records');
    const savedVolunteers = localStorage.getItem('vhv_volunteers');
    const authData = localStorage.getItem('vhv_auth');
    
    if (savedActivities) setActivities(JSON.parse(savedActivities));
    if (savedRecords) setRecords(JSON.parse(savedRecords));
    if (savedVolunteers) setVolunteers(JSON.parse(savedVolunteers));
    
    if (authData) {
      const parsed = JSON.parse(authData);
      setIsAuthenticated(true);
      setUserRole(parsed.role);
      setCurrentUser(parsed.user);
    }
  }, []);

  const handleLogin = (phone: string) => {
    // Admin Master Phone: 0800000000
    if (phone === '0800000000') {
      const auth = { role: UserRole.ADMIN, user: { name: 'ผู้ดูแลระบบกลาง', phone } };
      setUserRole(UserRole.ADMIN);
      setCurrentUser(auth.user);
      setIsAuthenticated(true);
      localStorage.setItem('vhv_auth', JSON.stringify(auth));
      return true;
    }

    const volunteer = volunteers.find(v => v.phone.replace(/\D/g, '') === phone.replace(/\D/g, ''));
    if (volunteer) {
      const auth = { role: UserRole.USER, user: volunteer };
      setUserRole(UserRole.USER);
      setCurrentUser(volunteer);
      setIsAuthenticated(true);
      localStorage.setItem('vhv_auth', JSON.stringify(auth));
      return true;
    }

    return false;
  };

  const handleRegister = (data: { name: string; village: string; phone: string }) => {
    // Check if phone already exists
    const exists = volunteers.find(v => v.phone.replace(/\D/g, '') === data.phone.replace(/\D/g, ''));
    if (exists) return false;

    const newVolunteer: Volunteer = {
      id: `v-reg-${Date.now()}`,
      name: data.name,
      village: data.village,
      phone: data.phone,
      joinedDate: new Date().toISOString().split('T')[0],
      status: 'Active'
    };

    const updatedVolunteers = [...volunteers, newVolunteer];
    setVolunteers(updatedVolunteers);
    localStorage.setItem('vhv_volunteers', JSON.stringify(updatedVolunteers));

    // Auto login after register
    const auth = { role: UserRole.USER, user: newVolunteer };
    setUserRole(UserRole.USER);
    setCurrentUser(newVolunteer);
    setIsAuthenticated(true);
    localStorage.setItem('vhv_auth', JSON.stringify(auth));
    
    return true;
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setCurrentUser(null);
    localStorage.removeItem('vhv_auth');
  };

  const handleRoleChange = (role: UserRole) => {
    setUserRole(role);
    const authData = localStorage.getItem('vhv_auth');
    if (authData) {
      const parsed = JSON.parse(authData);
      parsed.role = role;
      localStorage.setItem('vhv_auth', JSON.stringify(parsed));
    }
  };

  const handleAddActivity = (activity: Activity) => {
    const updated = [activity, ...activities];
    setActivities(updated);
    localStorage.setItem('vhv_activities', JSON.stringify(updated));
  };

  const handleEditActivity = (updatedActivity: Activity) => {
    const updated = activities.map(a => a.id === updatedActivity.id ? updatedActivity : a);
    setActivities(updated);
    localStorage.setItem('vhv_activities', JSON.stringify(updated));
  };

  const handleDeleteActivity = (id: string) => {
    const updated = activities.filter(a => a.id !== id);
    setActivities(updated);
    localStorage.setItem('vhv_activities', JSON.stringify(updated));
    const updatedRecords = records.filter(r => r.activityId !== id);
    setRecords(updatedRecords);
    localStorage.setItem('vhv_records', JSON.stringify(updatedRecords));
  };

  const handleAddRecord = (record: ParticipationRecord) => {
    const updated = [record, ...records];
    setRecords(updated);
    localStorage.setItem('vhv_records', JSON.stringify(updated));
  };

  const handleUpdateVolunteers = (newVolunteers: Volunteer[]) => {
    setVolunteers(newVolunteers);
    localStorage.setItem('vhv_volunteers', JSON.stringify(newVolunteers));
  };

  const handleEditVolunteer = (updatedVolunteer: Volunteer) => {
    const updated = volunteers.map(v => v.id === updatedVolunteer.id ? updatedVolunteer : v);
    setVolunteers(updated);
    localStorage.setItem('vhv_volunteers', JSON.stringify(updated));
  };

  const handleDeleteVolunteer = (id: string) => {
    const updated = volunteers.filter(v => v.id !== id);
    setVolunteers(updated);
    localStorage.setItem('vhv_volunteers', JSON.stringify(updated));
    const updatedRecords = records.filter(r => r.volunteerId !== id);
    setRecords(updatedRecords);
    localStorage.setItem('vhv_records', JSON.stringify(updatedRecords));
  };

  const isAdmin = userRole === UserRole.ADMIN;

  if (!isAuthenticated) {
    return <Login onLogin={handleLogin} onRegister={handleRegister} />;
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard volunteers={volunteers} activities={activities} records={records} />;
      case 'activities':
        return (
          <ActivityManager 
            activities={activities} 
            volunteers={volunteers} 
            records={records} 
            isAdmin={isAdmin}
            onAddRecord={handleAddRecord}
            onAddActivity={handleAddActivity}
            onEditActivity={handleEditActivity}
            onDeleteActivity={handleDeleteActivity}
          />
        );
      case 'volunteers':
        return (
          <VolunteerManager 
            volunteers={volunteers} 
            activities={activities}
            records={records}
            isAdmin={isAdmin}
            onUpdateVolunteers={handleUpdateVolunteers} 
            onEditVolunteer={handleEditVolunteer}
            onDeleteVolunteer={handleDeleteVolunteer}
          />
        );
      case 'reports':
        return <EvaluationReport volunteers={volunteers} activities={activities} records={records} />;
      default:
        return <Dashboard volunteers={volunteers} activities={activities} records={records} />;
    }
  };

  return (
    <Layout 
      activeTab={activeTab} 
      setActiveTab={setActiveTab} 
      userRole={userRole} 
      onRoleChange={handleRoleChange}
      onLogout={handleLogout}
      currentUser={currentUser}
    >
      <div className="pb-20 md:pb-0">
        {renderContent()}
      </div>
    </Layout>
  );
};

export default App;
