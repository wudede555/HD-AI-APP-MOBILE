
export enum DialysisMode {
  HD = 'HD',
  HDF = 'HDF',
  HF = 'HF',
  HFD = 'HFD',
  HD_HP = 'HD+HP'
}

export enum ShiftType {
  MORNING = 'Morning',
  AFTERNOON = 'Afternoon',
  NIGHT = 'Night'
}

export interface Vitals {
  sbp: number;
  dbp: number;
  hr: number;
  timestamp: string;
}

export interface Prescription {
  dryWeight: number;         // 干体重
  preDialysisWeight: number; // 透前体重
  weightGain: number;        // 体重增长 (透前 - 干体重)
  weightGainPercent: number; // 增长百分比
  ultrafiltrationCurrent: number;
  ultrafiltrationTarget: number;
  anticoagulantName: string;
  anticoagulantDose: string;
  durationMinutes: number; // Planned duration in minutes
  elapsedMinutes: number;  // Elapsed time in minutes
}

export interface Medication {
  id: string;
  name: string;
  dose: string;
  frequency: string;
  status: 'Active' | 'Stopped';
  startDate: string;
}

export interface Order {
  id: string;
  type: 'LongTerm' | 'Temporary'; // 长期 | 临时
  content: string;
  status: 'Active' | 'Stopped' | 'Completed';
  timestamp: string;
  doctor: string;
  // New detailed fields
  name?: string;       // 医嘱名称
  frequency?: string;  // 频次
  startTime?: string;  // 开始时间
  stopTime?: string;   // 停用时间
  dept?: string;       // 开嘱科室
  execDept?: string;   // 执行科室
  timing?: string;     // 使用时机
  note?: string;       // 备注
}

export interface LabIndicator {
  id: string;
  name: string;
  value: number;
  unit: string;
  range: string;
  flag: 'high' | 'low' | 'normal';
  history: { date: string; value: number }[];
}

export interface LabReport {
  id: string;
  title: string;
  date: string;
  dept: string;
  doctor: string;
  status: 'Final' | 'Pending'; // 已审核 | 待审核
}

export interface ProcessRecord {
  time: string;
  content: string;
  doctor: string;
  nurse: string;
}

export interface TreatmentHistory {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  mode: DialysisMode;
  doctor: string;
  preWeight: number;
  postWeight: number;
  weightLoss: number;
  preBP: string;
  preHR: number;
  postBP: string;
  postHR: number;
  summary: string;
  vitals: Vitals[];
  processRecords: ProcessRecord[];
}

export interface Patient {
  id: string;
  bedNo: string;
  name: string;
  gender: 'Male' | 'Female';
  age: number;
  patientType: 'Inpatient' | 'Outpatient'; // 住院 | 门诊
  insuranceType: string; // New: 医保类型
  phone: string;
  familyContact: string;
  familyPhone: string;
  avatarUrl: string;
  mode: DialysisMode;
  shift: ShiftType;
  isSignedIn: boolean;
  ward: string; // e.g., 'A Area', 'B Area'
  diagnosis: string;
  allergies: string;
  latestVitals: Vitals;
  vitalsHistory: Vitals[];
  prescription: Prescription;
  medications: Medication[];
  orders: Order[];
  labIndicators: LabIndicator[];
  labReports: LabReport[];
  historyRecords: TreatmentHistory[];
}

export interface FilterState {
  tab: 'today' | 'schedule' | 'all' | 'mine';
  viewMode: 'detail' | 'overview';
  ward: string;
  shift: string;
  patientType: string;
  insuranceType: string; // New
  scheduleStatus: string; // New: '' | 'today'
  status: string;
}
