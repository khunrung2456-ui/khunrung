
import { Activity, ActivityType, Volunteer, ParticipationStatus } from './types';

export const MOCK_VOLUNTEERS: Volunteer[] = [
  { id: 'v1', name: 'สมชาย รักสุขภาพ', village: 'หมู่ 1 บ้านนาดี', phone: '081-234-5678', joinedDate: '2022-01-15', status: 'Active' },
  { id: 'v2', name: 'สมศรี มีความสุข', village: 'หมู่ 1 บ้านนาดี', phone: '082-345-6789', joinedDate: '2022-03-10', status: 'Active' },
  { id: 'v3', name: 'มานะ ขยันหมั่นเพียร', village: 'หมู่ 2 ทุ่งกว้าง', phone: '083-456-7890', joinedDate: '2021-11-20', status: 'Active' },
  { id: 'v4', name: 'ป้าแจ่ม ใสจริง', village: 'หมู่ 2 ทุ่งกว้าง', phone: '084-567-8901', joinedDate: '2023-05-01', status: 'Active' },
  { id: 'v5', name: 'ลุงบุญ มีโชค', village: 'หมู่ 3 เขาน้อย', phone: '085-678-9012', joinedDate: '2022-08-12', status: 'Inactive' },
];

export const MOCK_ACTIVITIES: Activity[] = [
  { id: 'a1', title: 'ประชุม อสม. ประจำเดือน กุมภาพันธ์', date: '2024-02-01', type: ActivityType.MEETING, description: 'ประชุมวางแผนงานสาธารณสุขประจำเดือน' },
  { id: 'a2', title: 'รณรงค์ทำลายแหล่งเพาะพันธุ์ยุงลาย', date: '2024-02-08', type: ActivityType.CAMPAIGN, description: 'ลงพื้นที่กำจัดลูกน้ำยุงลายในหมู่บ้าน' },
  { id: 'a3', title: 'เยี่ยมบ้านผู้สูงอายุติดเตียง', date: '2024-02-15', type: ActivityType.HOME_VISIT, description: 'ตรวจสุขภาพและให้กำลังใจผู้สูงอายุ' },
];

export const APP_THEME = {
  primary: 'blue-600',
  secondary: 'emerald-600',
  accent: 'amber-500',
  bg: 'slate-50'
};
