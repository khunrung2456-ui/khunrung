
export enum ActivityType {
  MEETING = 'การประชุมประจำเดือน',
  HOME_VISIT = 'การเยี่ยมบ้าน',
  CAMPAIGN = 'กิจกรรมรณรงค์',
  SURVEY = 'การสำรวจข้อมูล',
  OTHER = 'อื่นๆ'
}

export enum ParticipationStatus {
  ATTENDED = 'เข้าร่วม',
  LATE = 'มาสาย',
  ABSENT = 'ไม่เข้าร่วม',
  EXCUSED = 'ลา'
}

export enum UserRole {
  ADMIN = 'Administrator',
  USER = 'Staff User'
}

export interface Activity {
  id: string;
  title: string;
  date: string;
  type: ActivityType;
  description: string;
  location?: string;
}

export interface Volunteer {
  id: string;
  name: string;
  village: string;
  phone: string;
  joinedDate: string;
  status: 'Active' | 'Inactive';
}

export interface ParticipationRecord {
  id: string;
  volunteerId: string;
  activityId: string;
  status: ParticipationStatus;
  timestamp: string;
  coordinates?: { lat: number; lng: number };
  note?: string;
}

export interface VolunteerSummary {
  volunteer: Volunteer;
  totalActivities: number;
  attendedCount: number;
  attendanceRate: number;
  participationHistory: ParticipationRecord[];
  aiAnalysis?: string;
}
