
import React, { useState } from 'react';
import { Activity, Clock, ArrowLeft, FlaskConical, FilePlus, ClipboardCheck, History, Pill } from 'lucide-react';
import { Patient } from '../types';
import VitalsChart from './VitalsChart';

interface PatientCardProps {
  patient: Patient;
  viewMode: 'detail' | 'overview';
  onOpenPanel: (patient: Patient, tab?: string, action?: string) => void;
  onUpdatePatient: (id: string, updates: Partial<Patient>) => void;
  isSimple?: boolean; // New prop to control detailed vs simple view
}

const PatientCard: React.FC<PatientCardProps> = ({ patient, viewMode, onOpenPanel, onUpdatePatient, isSimple = false }) => {
  const { prescription, latestVitals } = patient;
  const [showTypeConfirm, setShowTypeConfirm] = useState(false);
  
  // Progress Calculation
  const progressPercent = Math.min(100, Math.max(0, (prescription.ultrafiltrationCurrent / prescription.ultrafiltrationTarget) * 100));
  const remainingMinutes = prescription.durationMinutes - prescription.elapsedMinutes;
  const remainingTimeStr = remainingMinutes > 0 ? `${Math.floor(remainingMinutes / 60)}h${remainingMinutes % 60}m` : '0m';

  const handleTypeClick = (e: React.MouseEvent) => {
      e.stopPropagation();
      setShowTypeConfirm(true);
  };

  const confirmTypeChange = () => {
      const newType = patient.patientType === 'Inpatient' ? 'Outpatient' : 'Inpatient';
      onUpdatePatient(patient.id, { patientType: newType });
      setShowTypeConfirm(false);
  };

  const PatientTypeBadge = ({ compact = false }: { compact?: boolean }) => (
      <span 
        onClick={handleTypeClick}
        className={`inline-block rounded cursor-pointer transition-colors border select-none shrink-0 ${
            patient.patientType === 'Inpatient' 
                ? 'bg-blue-50 text-blue-600 border-blue-100 active:bg-blue-100' 
                : 'bg-green-50 text-green-600 border-green-100 active:bg-green-100'
        } ${compact ? 'px-[3px] py-[1px] text-[9px]' : 'px-1.5 py-0.5 text-xs font-bold'}`}
      >
        {patient.patientType === 'Inpatient' ? '住院' : '门诊'}
      </span>
  );

  const TypeConfirmModal = () => (
      <div 
        className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-[1px] px-8 animate-in fade-in duration-200" 
        onClick={(e) => { e.stopPropagation(); setShowTypeConfirm(false); }}
      >
        <div 
            className="bg-white rounded-2xl shadow-2xl w-full max-w-xs overflow-hidden transform transition-all animate-in zoom-in-95 duration-200" 
            onClick={e => e.stopPropagation()}
        >
            <div className="p-5 text-center">
                <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-blue-50 mb-4">
                    <History className="h-6 w-6 text-blue-600" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">切换患者类型</h3>
                <p className="text-sm text-gray-500 mb-6">
                    确定将 <span className="font-bold text-gray-800">{patient.name}</span> 的类型从
                    <span className="font-bold mx-1 text-gray-700">{patient.patientType === 'Inpatient' ? '住院' : '门诊'}</span>
                    变更为
                    <span className={`font-bold mx-1 ${patient.patientType === 'Inpatient' ? 'text-green-600' : 'text-blue-600'}`}>
                        {patient.patientType === 'Inpatient' ? '门诊' : '住院'}
                    </span>
                    吗？
                </p>
                <div className="grid grid-cols-2 gap-3">
                    <button 
                        onClick={(e) => { e.stopPropagation(); setShowTypeConfirm(false); }}
                        className="py-2.5 bg-gray-100 text-gray-700 rounded-xl font-bold text-sm hover:bg-gray-200 transition-colors"
                    >
                        取消
                    </button>
                    <button 
                        onClick={(e) => { e.stopPropagation(); confirmTypeChange(); }}
                        className="py-2.5 bg-blue-600 text-white rounded-xl font-bold text-sm hover:bg-blue-700 transition-colors shadow-sm"
                    >
                        确认
                    </button>
                </div>
            </div>
        </div>
      </div>
  );

  // --- OVERVIEW MODE (Grid Item) ---
  if (viewMode === 'overview') {
    return (
      <>
        <div 
            className="bg-white rounded-lg shadow-sm border border-gray-200 px-1.5 py-2 flex flex-col h-full hover:shadow-md transition-shadow cursor-pointer relative overflow-hidden group"
            onClick={() => onOpenPanel(patient, 'chart')}
        >
            {/* Row 1: Bed, Name, Mode */}
            <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-1 min-w-0 flex-1 overflow-hidden mr-0.5">
                    {!isSimple && <span className="font-bold text-gray-900 text-xs leading-none flex-shrink-0">{patient.bedNo}</span>}
                    <span className="font-medium text-gray-600 text-[11px] truncate leading-none pt-0.5">{patient.name}</span>
                </div>
                <span 
                    onClick={(e) => { e.stopPropagation(); onOpenPanel(patient, 'rx'); }}
                    className={`px-1 py-[1px] rounded-[3px] text-[9px] font-bold border leading-none flex-shrink-0 ${
                        patient.mode === 'HDF' ? 'text-purple-600 border-purple-100 bg-purple-50' : 'text-blue-600 border-blue-100 bg-blue-50'
                    }`}
                >
                    {patient.mode}
                </span>
            </div>
            
            {/* Conditional Content based on isSimple */}
            {!isSimple ? (
              <>
                {/* Row 2: Progress Stats - Click opens Rx */}
                <div 
                    className="flex justify-between items-end text-[10px] mb-1 whitespace-nowrap overflow-hidden w-full"
                    onClick={(e) => { e.stopPropagation(); onOpenPanel(patient, 'rx'); }}
                >
                    <div className="flex items-baseline leading-none tracking-tighter">
                        <span className="text-gray-900 font-bold text-sm">{prescription.ultrafiltrationCurrent.toFixed(2)}</span>
                        <span className="text-gray-400 font-normal mx-[1px] text-[10px] transform translate-y-[-1px]">/</span>
                        <span className="text-gray-500 font-medium text-[10px]">{prescription.ultrafiltrationTarget}</span>
                    </div>
                    <div className={`font-medium leading-none tracking-tight flex items-center mb-0.5 ${remainingMinutes < 30 ? 'text-orange-500' : 'text-blue-600'}`}>
                        <Clock size={9} className="mr-0.5" strokeWidth={2.5} />
                        {remainingTimeStr}
                    </div>
                </div>

                {/* Row 3: Progress Bar */}
                <div 
                    className="w-full bg-gray-100 rounded-full h-1 overflow-hidden mb-1.5"
                    onClick={(e) => { e.stopPropagation(); onOpenPanel(patient, 'rx'); }}
                >
                    <div className="bg-emerald-500 h-1 rounded-full" style={{ width: `${progressPercent}%` }}></div>
                </div>

                {/* Row 4: Chart & Vitals - Click opens Vitals */}
                <div 
                    className="flex-1 flex flex-col justify-end min-h-[36px]"
                    onClick={(e) => { e.stopPropagation(); onOpenPanel(patient, 'vitals'); }}
                >
                    <div className="h-8 w-full -mx-0.5 pointer-events-none">
                        <VitalsChart data={patient.vitalsHistory} mini={true} />
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-medium text-gray-600 leading-none pt-0.5 border-t border-gray-50/50 mt-0.5">
                        <span className={latestVitals.sbp > 140 || latestVitals.sbp < 90 ? 'text-red-500 font-bold' : ''}>
                        {latestVitals.sbp}/{latestVitals.dbp}
                        </span>
                        <span className={`flex items-center ${latestVitals.hr > 100 || latestVitals.hr < 60 ? 'text-red-500 font-bold' : ''}`}>
                            <Activity size={9} className="mr-0.5" />{latestVitals.hr}
                        </span>
                    </div>
                </div>
              </>
            ) : (
               /* Simple Mode Overview Content */
               <div className="flex-1 flex flex-col justify-end">
                   <div className="mt-1 flex items-center gap-1 flex-wrap">
                      <PatientTypeBadge compact />
                   </div>
                   <div className="text-[10px] text-gray-400 mt-2 truncate">
                      {patient.diagnosis}
                   </div>
               </div>
            )}
        </div>
      </>
    );
  }

  // --- DETAIL MODE (List Item) ---
  return (
    <>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 mb-3 overflow-hidden p-4 relative transition-all active:bg-gray-50" onClick={() => onOpenPanel(patient)}>
        {/* Top Section: Avatar, Info, Chart */}
        <div className={`flex justify-between ${isSimple ? 'items-center' : 'items-start'} mb-3`}>
            {/* Left: Avatar & Text Info -> Opens Chart */}
            <div 
                className={`flex gap-3 min-w-0 flex-1 cursor-pointer ${isSimple ? 'items-center' : ''}`}
                onClick={(e) => { e.stopPropagation(); onOpenPanel(patient, 'chart'); }}
            >
                <img src={patient.avatarUrl} alt={patient.name} className="w-12 h-12 rounded-full bg-gray-200 object-cover shrink-0" />
                <div className="flex-1 min-w-0">
                    {isSimple ? (
                        <div className="flex flex-col gap-1.5 min-w-0 justify-center">
                            {/* Row 1: Name & Insurance */}
                            <div className="flex items-center gap-2">
                                <span className="text-base font-bold text-gray-800 leading-none truncate">{patient.name}</span>
                                <span className="text-xs text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100 shrink-0">
                                    {patient.insuranceType}
                                </span>
                            </div>
                            
                            {/* Row 2: Details */}
                            <div className="flex items-center gap-2 text-xs text-gray-500 whitespace-nowrap overflow-hidden">
                                <span className="shrink-0">干体重:{prescription.dryWeight}kg</span>
                                <PatientTypeBadge compact />
                                <span className="shrink-0 text-gray-400">
                                    ({patient.gender === 'Male' ? '男' : '女'}, {patient.age})
                                </span>
                                <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border leading-none shrink-0 ${
                                    patient.mode === 'HDF' ? 'text-purple-600 border-purple-200 bg-purple-50' : 'text-blue-600 border-blue-200 bg-blue-50'
                                }`}>{patient.mode}</span>
                            </div>
                        </div>
                    ) : (
                        <>
                            <div className="flex items-baseline gap-2 mb-0.5">
                                <span className="text-lg font-bold text-gray-900 leading-none">{patient.bedNo}</span>
                                <span className="text-base font-bold text-gray-800 leading-none truncate">{patient.name}</span>
                                <PatientTypeBadge />
                            </div>
                            <div className="text-xs text-gray-500 flex items-center gap-2 mt-1">
                                    <span>({patient.gender === 'Male' ? '男' : '女'}，{patient.age})</span>
                                    <span className={`px-1.5 py-0.5 rounded border ${
                                    patient.mode === 'HDF' ? 'text-purple-600 border-purple-200 bg-purple-50' : 'text-blue-600 border-blue-200 bg-blue-50'
                                    }`}>{patient.mode}</span>
                            </div>
                        </>
                    )}
                </div>
            </div>
            
            {/* Right: Chart & Vitals Numeric Display - HIDDEN IN SIMPLE MODE */}
            {!isSimple && (
                <div 
                    className="flex flex-col items-end -mt-1 -mr-2 cursor-pointer"
                    onClick={(e) => { e.stopPropagation(); onOpenPanel(patient, 'vitals'); }}
                >
                    <div className="w-24 h-10 mb-1 pointer-events-none">
                        <VitalsChart data={patient.vitalsHistory} mini={true} />
                    </div>
                    <div className="flex items-center gap-2 text-xs font-medium">
                        <span className={latestVitals.sbp > 140 || latestVitals.sbp < 90 ? 'text-red-500 font-bold' : 'text-gray-700'}>
                            {latestVitals.sbp}/{latestVitals.dbp}
                        </span>
                        <span className={`flex items-center gap-0.5 ${latestVitals.hr > 100 || latestVitals.hr < 60 ? 'text-red-500 font-bold' : 'text-gray-500'}`}>
                            <Activity size={10} /> {latestVitals.hr}
                        </span>
                    </div>
                </div>
            )}
        </div>

        {/* Middle Section: Treatment Info -> Opens Prescription (Rx) - HIDDEN IN SIMPLE MODE */}
        {!isSimple && (
            <div 
                className="cursor-pointer active:bg-gray-50 rounded-lg p-1 -mx-1 transition-colors"
                onClick={(e) => { e.stopPropagation(); onOpenPanel(patient, 'rx'); }}
            >
                {/* Weight Info (Updated Symbols) */}
                <div className="flex items-center gap-4 mb-3 text-sm text-gray-700">
                    {/* Dry Weight */}
                    <div className="flex items-center gap-1" title="干体重">
                        <span className="font-bold text-gray-500 text-xs font-sans bg-gray-100 px-1 rounded">W</span>
                        <span className="font-bold text-gray-800">{prescription.dryWeight}</span>
                    </div>
                    
                    {/* Pre-dialysis Weight */}
                    <div className="flex items-center gap-1" title="透前体重">
                        <div className="flex items-center bg-orange-50 px-1 rounded text-orange-600 gap-0.5">
                            <span className="font-bold text-xs font-sans">W</span>
                            <ArrowLeft size={10} strokeWidth={3} />
                        </div>
                        <span className="font-bold text-gray-800">{prescription.preDialysisWeight}</span>
                    </div>

                    {/* Weight Gain */}
                    <div className="text-blue-600 font-medium bg-blue-50 px-1.5 py-0.5 rounded text-xs">
                        △{prescription.weightGain} ({prescription.weightGainPercent}%)
                    </div>
                </div>

                {/* Progress Section */}
                <div className="mb-3">
                    <div className="flex justify-between items-center text-xs mb-1.5">
                        <div className="flex items-center gap-1 text-gray-500 font-medium">
                            <Clock size={12} />
                            <span>{remainingTimeStr}</span>
                        </div>
                        <span className="font-bold text-blue-600">{prescription.ultrafiltrationCurrent}L/{prescription.ultrafiltrationTarget}L</span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-1.5">
                            <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: `${progressPercent}%` }}></div>
                    </div>
                </div>

                {/* Anticoagulant */}
                <div className="bg-gray-50 rounded px-3 py-2">
                    <div className="text-xs text-gray-500 flex items-center gap-1">
                        <span>抗凝剂:</span>
                        <span className="text-gray-700 font-medium">
                            {prescription.anticoagulantName} {prescription.anticoagulantDose}
                        </span>
                    </div>
                </div>
            </div>
        )}

        {/* Footer Actions - Retained in all modes */}
        <div className={`grid grid-cols-5 gap-2 pt-3 border-t border-gray-50 ${isSimple ? 'mt-1 pt-3' : ''}`}>
            <button 
                onClick={(e) => { e.stopPropagation(); onOpenPanel(patient, 'labs'); }}
                className="flex items-center justify-center gap-1 text-gray-500 hover:text-blue-600 hover:bg-blue-50 py-2 rounded transition-colors"
            >
                <FlaskConical size={14} />
                <span className="text-xs font-medium">检验</span>
            </button>
            <button 
                onClick={(e) => { e.stopPropagation(); onOpenPanel(patient, 'orders'); }}
                className="flex items-center justify-center gap-1 text-gray-500 hover:text-blue-600 hover:bg-blue-50 py-2 rounded transition-colors"
            >
                <FilePlus size={14} />
                <span className="text-xs font-medium">医嘱</span>
            </button>
            <button 
                onClick={(e) => { e.stopPropagation(); onOpenPanel(patient, 'meds'); }}
                className="flex items-center justify-center gap-1 text-gray-500 hover:text-blue-600 hover:bg-blue-50 py-2 rounded transition-colors"
            >
                <Pill size={14} />
                <span className="text-xs font-medium">用药</span>
            </button>
            <button 
                onClick={(e) => { e.stopPropagation(); onOpenPanel(patient, 'history', 'writeSummary'); }}
                className="flex items-center justify-center gap-1 text-gray-500 hover:text-blue-600 hover:bg-blue-50 py-2 rounded transition-colors"
            >
                <ClipboardCheck size={14} />
                <span className="text-xs font-medium">小结</span>
            </button>
            <button 
                onClick={(e) => { e.stopPropagation(); onOpenPanel(patient, 'history'); }}
                className="flex items-center justify-center gap-1 text-gray-500 hover:text-blue-600 hover:bg-blue-50 py-2 rounded transition-colors"
            >
                <History size={14} />
                <span className="text-xs font-medium">历史</span>
            </button>
        </div>
        </div>
        {showTypeConfirm && <TypeConfirmModal />}
    </>
  );
};

export default PatientCard;
