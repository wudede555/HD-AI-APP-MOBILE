import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Clock, ArrowRight } from 'lucide-react';
import { DialysisMode, Patient, ShiftType } from '../types';
import PatientCard from './PatientCard';

interface ShiftSectionProps {
  shiftName: ShiftType;
  patients: Patient[];
  viewMode: 'detail' | 'overview';
  onOpenPanel: (p: Patient, tab?: string, action?: string) => void;
  onUpdatePatient: (id: string, updates: Partial<Patient>) => void;
  defaultOpen?: boolean;
  isSimple?: boolean;
  isScheduleView?: boolean; // New prop for Schedule Mode
}

// --- SCHEDULE ROW COMPONENT ---
// Moved outside to avoid re-creation on render and fix "key" prop type issue
const ScheduleRow: React.FC<{
  patient: Patient;
  onOpenPanel: (p: Patient, tab?: string, action?: string) => void;
  shiftName: ShiftType;
}> = ({ patient, onOpenPanel, shiftName }) => (
  <div 
      onClick={() => onOpenPanel(patient)}
      className="flex items-center justify-between p-3 bg-white rounded-xl border border-gray-100 mb-2 shadow-sm active:bg-gray-50 active:scale-[0.99] transition-all cursor-pointer"
  >
      <div className="flex items-center gap-3 overflow-hidden flex-1">
          {/* Bed & Status */}
          <div className="flex flex-col items-center justify-center shrink-0 w-10">
              <span className="text-lg font-bold text-gray-800 leading-none">{patient.bedNo}</span>
              <span className={`text-[10px] mt-1 px-1.5 rounded-full ${
                  patient.isSignedIn ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
              }`}>
                  {patient.isSignedIn ? '已签' : '排班'}
              </span>
          </div>
          
          {/* Avatar */}
          <img 
              src={patient.avatarUrl} 
              alt={patient.name} 
              className="w-10 h-10 rounded-full bg-gray-200 object-cover shrink-0 border-2 border-white shadow-sm" 
          />
          
          {/* Info */}
          <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                  <span className="font-bold text-gray-900 text-base truncate">{patient.name}</span>
                  <span className={`px-1.5 py-0.5 rounded text-[10px] border shrink-0 ${
                      patient.patientType === 'Inpatient' ? 'bg-blue-50 text-blue-600 border-blue-100' : 'bg-green-50 text-green-600 border-green-100'
                  }`}>
                      {patient.patientType === 'Inpatient' ? '住院' : '门诊'}
                  </span>
              </div>
              <div className="text-xs text-gray-500 mt-0.5 flex items-center gap-1.5 truncate">
                  <span>{patient.gender === 'Male' ? '男' : '女'} {patient.age}</span>
                  <span className="text-gray-300">|</span>
                  <span className={`font-medium ${patient.mode === 'HDF' ? 'text-purple-600' : 'text-blue-600'}`}>
                      {patient.mode}
                  </span>
                  <span className="text-gray-300">|</span>
                  <span className="text-gray-500">{patient.ward}</span>
              </div>
          </div>
      </div>

      {/* Right Arrow / Time hint */}
      <div className="flex items-center gap-2 pl-2 shrink-0 border-l border-gray-100 ml-2">
           {/* Use arbitrary time for demo based on shift */}
           <div className="text-xs text-right hidden sm:block">
              <div className="text-gray-400">计划时间</div>
              <div className="font-mono text-gray-600 font-bold">
                  {shiftName === ShiftType.MORNING ? '08:00' : shiftName === ShiftType.AFTERNOON ? '13:00' : '18:00'}
              </div>
           </div>
           <ArrowRight size={16} className="text-gray-300" />
      </div>
  </div>
);

const ShiftSection: React.FC<ShiftSectionProps> = ({ 
  shiftName, patients, viewMode, onOpenPanel, onUpdatePatient, 
  defaultOpen = true, isSimple = false, isScheduleView = false 
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  if (patients.length === 0) return null;

  // Ward Configuration
  const WARDS = ['A区', 'B区', 'C区'];
  const WARD_CAPACITY: Record<string, number> = {
    'A区': 16,
    'B区': 5,
    'C区': 4,
  };
  const TOTAL_CAPACITY = 25;
  const currentCount = patients.length;

  // Stats for modes
  const modeStats = patients.reduce((acc, curr) => {
    acc[curr.mode] = (acc[curr.mode] || 0) + 1;
    return acc;
  }, {} as Record<DialysisMode, number>);

  const modeString = Object.entries(modeStats)
    .map(([mode, count]) => `${mode}:${count}`)
    .join(' ');

  // Shift colors & Labels
  const headerColors = {
    [ShiftType.MORNING]: 'bg-amber-50 border-l-4 border-amber-400',
    [ShiftType.AFTERNOON]: 'bg-blue-50 border-l-4 border-blue-400',
    [ShiftType.NIGHT]: 'bg-indigo-50 border-l-4 border-indigo-400',
  };

  const shiftLabels = {
    [ShiftType.MORNING]: '上午',
    [ShiftType.AFTERNOON]: '下午',
    [ShiftType.NIGHT]: '夜班',
  };

  // Group patients by Ward
  const patientsByWard = patients.reduce((acc, patient) => {
    const ward = patient.ward || '其它';
    if (!acc[ward]) acc[ward] = [];
    acc[ward].push(patient);
    return acc;
  }, {} as Record<string, Patient[]>);

  return (
    <div className="mb-4">
        {/* Sticky Header for Shift */}
        <div 
            className={`sticky top-[108px] z-20 flex justify-between items-center px-4 py-2 mb-2 shadow-sm cursor-pointer transition-colors ${headerColors[shiftName]}`}
            onClick={() => setIsOpen(!isOpen)}
        >
            <div className="flex flex-col">
                <div className="flex items-center gap-2">
                    <span className="font-bold text-gray-800">{shiftLabels[shiftName]}</span>
                    <span className="text-sm font-medium text-gray-600">（{currentCount}/{TOTAL_CAPACITY}）</span>
                </div>
                {!isScheduleView && (
                    <div className="text-[10px] text-gray-500 font-mono">
                        [{modeString}]
                    </div>
                )}
            </div>
            {isOpen ? <ChevronUp size={18} className="text-gray-500"/> : <ChevronDown size={18} className="text-gray-500"/>}
        </div>

        {/* Content Area */}
        {isOpen && (
            <div className="px-4 pb-2">
                {WARDS.map((ward) => {
                    const wardPatients = patientsByWard[ward] || [];
                    if (wardPatients.length === 0) return null;

                    return (
                        <div key={ward} className="mb-4">
                            {/* Ward Sub-Header - Show only in Schedule Mode if needed, or always. 
                                In Schedule mode, strict ward grouping might be less visual, but still useful. */}
                            <div className="flex items-center gap-2 mb-2 ml-1">
                                <span className="bg-gray-100 text-gray-600 text-xs font-bold px-2 py-0.5 rounded border border-gray-200">
                                    {ward}
                                </span>
                                <span className="text-xs text-gray-400 font-medium">
                                    {wardPatients.length}/{WARD_CAPACITY[ward] || '-'}
                                </span>
                                <div className="h-px bg-gray-200 flex-1"></div>
                            </div>
                            
                            {/* Patients List/Grid */}
                            {isScheduleView ? (
                                <div className="flex flex-col">
                                    {wardPatients.map(patient => (
                                        <ScheduleRow 
                                          key={patient.id} 
                                          patient={patient} 
                                          onOpenPanel={onOpenPanel}
                                          shiftName={shiftName}
                                        />
                                    ))}
                                </div>
                            ) : (
                                <div className={`${viewMode === 'overview' ? 'grid grid-cols-3 gap-2' : 'flex flex-col'}`}>
                                    {wardPatients.map(patient => (
                                        <PatientCard 
                                            key={patient.id} 
                                            patient={patient} 
                                            viewMode={viewMode}
                                            onOpenPanel={onOpenPanel} 
                                            onUpdatePatient={onUpdatePatient}
                                            isSimple={isSimple}
                                        />
                                    ))}
                                </div>
                            )}
                        </div>
                    );
                })}
                
                {/* Fallback for patients with undefined/unknown wards */}
                {Object.keys(patientsByWard).filter(w => !WARDS.includes(w)).map(ward => (
                   <div key={ward} className="mb-3">
                       <div className="flex items-center gap-2 mb-2 ml-1">
                            <span className="bg-gray-100 text-gray-600 text-xs font-bold px-2 py-0.5 rounded">
                                {ward}
                            </span>
                            <div className="h-px bg-gray-200 flex-1"></div>
                        </div>
                        {isScheduleView ? (
                            <div className="flex flex-col">
                                {patientsByWard[ward].map(patient => (
                                    <ScheduleRow 
                                      key={patient.id} 
                                      patient={patient} 
                                      onOpenPanel={onOpenPanel}
                                      shiftName={shiftName}
                                    />
                                ))}
                            </div>
                        ) : (
                            <div className={`${viewMode === 'overview' ? 'grid grid-cols-3 gap-2' : 'flex flex-col'}`}>
                                {patientsByWard[ward].map(patient => (
                                    <PatientCard 
                                        key={patient.id} 
                                        patient={patient} 
                                        viewMode={viewMode}
                                        onOpenPanel={onOpenPanel} 
                                        onUpdatePatient={onUpdatePatient}
                                        isSimple={isSimple}
                                    />
                                ))}
                            </div>
                        )}
                   </div>
                ))}
            </div>
        )}
    </div>
  );
};

export default ShiftSection;