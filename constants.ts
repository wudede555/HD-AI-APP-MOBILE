
import { DialysisMode, Patient, ShiftType, LabIndicator, LabReport, TreatmentHistory } from "./types";

// Helper to generate vital history with more amplitude
const generateVitals = () => {
  const baseSBP = 110 + Math.floor(Math.random() * 40); // Base 110-150
  const baseDBP = 60 + Math.floor(Math.random() * 25);  // Base 60-85
  const baseHR = 65 + Math.floor(Math.random() * 30);   // Base 65-95

  const points = [];
  const times = ['08:00', '09:00', '10:00', '11:00', '12:00'];
  
  // Create a previous point to calculate realistic fluctuations
  let prevSBP = baseSBP;
  let prevDBP = baseDBP;
  let prevHR = baseHR;

  for (let i = 0; i < times.length; i++) {
    // Introduce larger variation logic
    // SBP: -15 to +15 fluctuation
    const diffSBP = Math.floor(Math.random() * 31) - 15; 
    // DBP: -8 to +8 fluctuation
    const diffDBP = Math.floor(Math.random() * 17) - 8;
    // HR: -10 to +10 fluctuation
    const diffHR = Math.floor(Math.random() * 21) - 10;

    let sbp = prevSBP + diffSBP;
    let dbp = prevDBP + diffDBP;
    let hr = prevHR + diffHR;

    // Boundary checks
    if (sbp < 90) sbp = 90; if (sbp > 180) sbp = 180;
    if (dbp < 50) dbp = 50; if (dbp > 110) dbp = 110;
    if (hr < 50) hr = 50;   if (hr > 120) hr = 120;

    points.push({
      sbp,
      dbp,
      hr,
      timestamp: times[i]
    });

    prevSBP = sbp;
    prevDBP = dbp;
    prevHR = hr;
  }
  return points;
};

const generateLabHistory = (baseValue: number, variance: number, count: number = 5) => {
  const history = [];
  const dates = ['10-20', '11-03', '11-17', '12-01', '12-15']; // Last 5 checks
  for (let i = 0; i < count; i++) {
    const val = baseValue + (Math.random() * variance * 2 - variance);
    history.push({
      date: dates[i],
      value: parseFloat(val.toFixed(2))
    });
  }
  return history;
};

const generateLabIndicators = (): LabIndicator[] => {
  const indicators = [
    { name: '丙氨酸氨基转移酶', base: 25, variance: 10, unit: 'U/L', range: '9--50' },
    { name: '天门冬氨酸氨基转移酶', base: 22, variance: 8, unit: 'U/L', range: '15--40' },
    { name: '尿酸', base: 360, variance: 50, unit: 'μmol/L', range: '155--357' },
    { name: '超敏C反应蛋白', base: 4, variance: 3, unit: 'mg/L', range: '0--10' },
    { name: '血红蛋白', base: 110, variance: 15, unit: 'g/L', range: '115--150' },
    { name: '铁蛋白', base: 100, variance: 40, unit: 'ng/mL', range: '12--135' },
    { name: '血磷', base: 1.8, variance: 0.6, unit: 'mmol/L', range: '0.8--1.62' },
    { name: '血钙', base: 2.3, variance: 0.3, unit: 'mmol/L', range: '2.0--2.75' },
    { name: 'PTH', base: 200, variance: 100, unit: 'pg/mL', range: '14--78' },
    { name: '血氯', base: 102, variance: 5, unit: 'mmol/L', range: '99--110' },
    { name: '血钾', base: 4.5, variance: 0.8, unit: 'mmol/L', range: '3.5--5.5' },
  ];

  return indicators.map((ind, idx) => {
    const history = generateLabHistory(ind.base, ind.variance);
    const currentValue = history[history.length - 1].value;
    
    // Determine flag based on simple range parsing or manual logic
    let flag: 'high' | 'low' | 'normal' = 'normal';
    const [minStr, maxStr] = ind.range.split('--');
    const min = parseFloat(minStr);
    const max = parseFloat(maxStr);

    if (currentValue < min) flag = 'low';
    if (currentValue > max) flag = 'high';

    return {
      id: `lab-${idx}`,
      name: ind.name,
      value: currentValue,
      unit: ind.unit,
      range: ind.range,
      flag,
      history
    };
  });
};

const generateLabReports = (): LabReport[] => {
    const reports = [
        { title: '血常规', dept: '检验科', date: '2023-12-15 09:30', status: 'Final', doctor: '张检验' },
        { title: '肾功能+电解质', dept: '生化室', date: '2023-12-15 10:15', status: 'Final', doctor: '李生化' },
        { title: '凝血四项', dept: '检验科', date: '2023-12-01 08:45', status: 'Final', doctor: '王凝血' },
        { title: '传染病八项', dept: '免疫室', date: '2023-11-01 11:20', status: 'Final', doctor: '赵免疫' },
    ] as const;
    
    // Randomly return some reports
    return reports.filter(() => Math.random() > 0.3).map((r, i) => ({
        id: `rep-${i}`,
        ...r,
        status: Math.random() > 0.8 ? 'Pending' : 'Final'
    } as LabReport));
};

const generateHistoryRecords = (dryWeight: number): TreatmentHistory[] => {
  const dates = ['2023-12-06', '2023-12-04', '2023-12-02', '2023-11-30'];
  return dates.map((date, idx) => {
      const preWeight = dryWeight + 2 + Math.random() * 2;
      const weightLoss = preWeight - dryWeight - Math.random() * 0.5;
      const postWeight = preWeight - weightLoss;
      
      return {
          id: `hist-${idx}`,
          date,
          startTime: '08:00',
          endTime: '12:00',
          mode: Math.random() > 0.5 ? DialysisMode.HD : DialysisMode.HDF,
          doctor: '张盼',
          preWeight: parseFloat(preWeight.toFixed(1)),
          postWeight: parseFloat(postWeight.toFixed(1)),
          weightLoss: parseFloat(weightLoss.toFixed(1)),
          preBP: `${120 + Math.floor(Math.random()*20)}/${70 + Math.floor(Math.random()*15)}`,
          preHR: 70 + Math.floor(Math.random()*20),
          postBP: `${115 + Math.floor(Math.random()*20)}/${65 + Math.floor(Math.random()*15)}`,
          postHR: 72 + Math.floor(Math.random()*20),
          summary: idx === 0 ? '' : '透析过程顺利，无不良反应。',
          vitals: generateVitals(), // Reusing vital generator
          processRecords: [
              { time: '08:00', content: '上机，建立体外循环', doctor: '张盼', nurse: '郑九五' },
              { time: '10:00', content: '监测生命体征平稳', doctor: '张盼', nurse: '郑九五' },
              { time: '12:00', content: '回血下机，压迫止血', doctor: '张盼', nurse: '郑九五' }
          ]
      };
  });
};

const NAMES = [
  "张伟", "王芳", "李娜", "刘强", "陈杰", "杨洋", "赵静", "黄勇", "周涛", "吴刚", 
  "郑强", "孙丽", "马超", "朱琳", "胡伟", "林峰", "郭静", "何勇", "高洁", "罗敏",
  "徐磊", "韩梅", "宋军", "唐艳", "许平", "邓超", "彭丽", "曾华", "萧峰", "田野",
  "崔敏", "沈阳", "傅红", "贾亮", "叶婷", "阎强", "余兰", "卢伟", "袁媛", "丁波"
];

const DIAGNOSES = ["慢性肾脏病5期", "糖尿病肾病", "高血压肾病", "多囊肾", "IgA肾病", "痛风性肾病", "系统性红斑狼疮"];
const ALLERGIES = ["无", "无", "无", "无", "无", "青霉素", "磺胺", "胶布"];
const MODES = [DialysisMode.HD, DialysisMode.HDF, DialysisMode.HF, DialysisMode.HFD, DialysisMode.HD_HP];
const INSURANCE_TYPES = ['职工医保', '居民医保', '公费医疗', '自费'];

const commonMeds = [
  { id: 'm1', name: '碳酸司维拉姆片', dose: '0.8g', frequency: 'tid', status: 'Active', startDate: '2023-01-01' },
  { id: 'm2', name: '罗沙司他胶囊', dose: '100mg', frequency: 'tiw', status: 'Active', startDate: '2023-02-15' },
  { id: 'm3', name: '骨化三醇胶囊', dose: '0.25μg', frequency: 'qn', status: 'Stopped', startDate: '2022-12-01' },
  { id: 'm4', name: '琥珀酸亚铁片', dose: '0.1g', frequency: 'tid', status: 'Active', startDate: '2023-05-10' },
] as const;

const commonOrders = [
  { id: 'o1', type: 'Temporary', content: '查血常规、肾功电解质', status: 'Completed', timestamp: '08:15', doctor: '王医生' },
  { id: 'o2', type: 'LongTerm', content: '低磷低钾饮食', status: 'Active', timestamp: '2023-05-01', doctor: '张主任' },
] as const;

const generatePatientList = (): Patient[] => {
  const patients: Patient[] = [];
  let idCounter = 1;
  let nameIndex = 0;

  const createPatient = (
    shift: ShiftType, 
    ward: string, 
    bedPrefix: string, 
    bedNum: number
  ): Patient => {
    const isMale = Math.random() > 0.5;
    const bedNo = `${bedPrefix}${bedNum.toString().padStart(2, '0')}`;
    const name = NAMES[nameIndex % NAMES.length] + (Math.floor(nameIndex / NAMES.length) > 0 ? nameIndex : '');
    nameIndex++;
    
    const mode = MODES[Math.floor(Math.random() * MODES.length)];
    const insuranceType = INSURANCE_TYPES[Math.floor(Math.random() * INSURANCE_TYPES.length)];
    
    // Weight Logic
    const dryW = 50 + Math.floor(Math.random() * 40); // 干体重
    const gain = parseFloat((Math.random() * 3 + 1).toFixed(2)); // 增长
    const preW = parseFloat((dryW + gain).toFixed(2)); // 透前体重
    const gainPercent = parseFloat(((gain / dryW) * 100).toFixed(1));

    // UF logic
    const ufTarget = parseFloat((gain * (0.9 + Math.random() * 0.1)).toFixed(2)); 
    const ufCurrent = Math.random() > 0.5 ? parseFloat((ufTarget * Math.random()).toFixed(2)) : 0;
    
    // Generate vitals history first
    const vitalsHistory = Math.random() > 0.1 ? generateVitals() : [];
    // Use the last point of history as "latest" if available, otherwise random
    const latestFromHistory = vitalsHistory.length > 0 ? vitalsHistory[vitalsHistory.length - 1] : null;
    
    const latestVitals = latestFromHistory ? {
        sbp: latestFromHistory.sbp,
        dbp: latestFromHistory.dbp,
        hr: latestFromHistory.hr,
        timestamp: 'Now'
    } : { sbp: 0, dbp: 0, hr: 0, timestamp: '-' };

    return {
      id: `p${idCounter++}`,
      bedNo,
      name,
      gender: isMale ? 'Male' : 'Female',
      age: 30 + Math.floor(Math.random() * 55),
      patientType: Math.random() > 0.3 ? 'Outpatient' : 'Inpatient',
      insuranceType, // Added
      phone: `13${Math.floor(Math.random() * 9 + 1)}${Math.floor(Math.random() * 100000000)}`,
      familyContact: isMale ? '妻子' : '丈夫',
      familyPhone: `13${Math.floor(Math.random() * 9 + 1)}${Math.floor(Math.random() * 100000000)}`,
      avatarUrl: `https://picsum.photos/100/100?random=${idCounter}`,
      mode,
      shift,
      isSignedIn: Math.random() > 0.2, // 80% signed in
      ward,
      diagnosis: DIAGNOSES[Math.floor(Math.random() * DIAGNOSES.length)],
      allergies: ALLERGIES[Math.floor(Math.random() * ALLERGIES.length)],
      latestVitals,
      vitalsHistory,
      prescription: {
        preDialysisWeight: preW,
        dryWeight: dryW,
        weightGain: gain,
        weightGainPercent: gainPercent,
        ultrafiltrationCurrent: ufCurrent,
        ultrafiltrationTarget: ufTarget,
        anticoagulantName: Math.random() > 0.5 ? '那屈肝素' : '阿加曲班',
        anticoagulantDose: Math.random() > 0.5 ? '4000 IU' : '10 mg',
        durationMinutes: 240,
        elapsedMinutes: Math.floor(Math.random() * 200)
      },
      medications: [...commonMeds] as any,
      orders: [...commonOrders] as any,
      labIndicators: generateLabIndicators(),
      labReports: generateLabReports(),
      historyRecords: generateHistoryRecords(dryW),
    };
  };

  // 1. Morning Shift (Target ~18 patients)
  for(let i=1; i<=12; i++) patients.push(createPatient(ShiftType.MORNING, 'A区', 'A', i));
  for(let i=1; i<=4; i++) patients.push(createPatient(ShiftType.MORNING, 'B区', 'B', i));
  for(let i=1; i<=2; i++) patients.push(createPatient(ShiftType.MORNING, 'C区', 'C', i));

  // 2. Afternoon Shift (Target ~19 patients)
  for(let i=1; i<=10; i++) patients.push(createPatient(ShiftType.AFTERNOON, 'A区', 'A', i));
  for(let i=1; i<=5; i++) patients.push(createPatient(ShiftType.AFTERNOON, 'B区', 'B', i));
  for(let i=1; i<=4; i++) patients.push(createPatient(ShiftType.AFTERNOON, 'C区', 'C', i));

  // 3. Night Shift (Target 7 patients)
  for(let i=1; i<=5; i++) patients.push(createPatient(ShiftType.NIGHT, 'A区', 'A', i));
  for(let i=1; i<=2; i++) patients.push(createPatient(ShiftType.NIGHT, 'B区', 'B', i));

  return patients;
};

export const MOCK_PATIENTS = generatePatientList();
