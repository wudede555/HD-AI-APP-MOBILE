
import React, { useState, useEffect, useRef } from 'react';
import { 
    X, Activity, FileText, Clock, Clipboard, Pill, FilePlus, 
    User, Phone, AlertCircle, ShieldAlert, TrendingUp, ChevronRight, ChevronLeft, ChevronDown,
    Plus, Edit2, Ban, CheckSquare, Square, Trash2, Check, Calendar as CalendarIcon,
    PlayCircle, PauseCircle, PenTool, FlaskConical, History
} from 'lucide-react';
import { 
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList
} from 'recharts';
import { Patient, LabIndicator, Order, Medication, Prescription } from '../types';
import VitalsChart from './VitalsChart';

export type TabId = 'chart' | 'vitals' | 'labs' | 'rx' | 'orders' | 'meds' | 'history';

const FREQUENCY_OPTIONS = ['qd', 'bid', 'tid', 'qn', 'qod', 'qw', 'biw', 'tiw', 'st'];
const ORDER_NAMES = ['0.9%氯化钠注射液', '5%葡萄糖注射液', '血液透析', '血液透析滤过', '低分子肝素钙注射液', '重组人促红素注射液', '蔗糖铁注射液', '左卡尼汀注射液', '骨化三醇胶胶囊', '其它'];

interface FloatingPanelProps {
  isOpen: boolean;
  onClose: () => void;
  patient: Patient | null;
  initialTab?: TabId;
  initialAction?: string;
  onUpdatePatient: (id: string, updates: Partial<Patient>) => void;
}

const FloatingPanel: React.FC<FloatingPanelProps> = ({ isOpen, onClose, patient, initialTab = 'chart', initialAction, onUpdatePatient }) => {
  const [activeTab, setActiveTab] = useState<TabId>(initialTab);
  const [isVisible, setIsVisible] = useState(false);
  
  // Swipe to close logic
  const [dragOffset, setDragOffset] = useState(0);
  const touchStartY = useRef(0);
  const isDragging = useRef(false);

  // Content Swipe Logic (Tabs)
  const contentTouchStart = useRef<{x: number, y: number} | null>(null);
  
  // Navigation Scroll logic
  const tabsContainerRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // History Navigation Scroll logic
  const historyContainerRef = useRef<HTMLDivElement>(null);
  const historyItemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Labs specific state
  const [labTab, setLabTab] = useState<'indicators' | 'reports'>('indicators');
  const [selectedLabIndicator, setSelectedLabIndicator] = useState<LabIndicator | null>(null);

  // Rx specific state
  const [rxState, setRxState] = useState<Prescription | null>(null);

  // Orders specific state
  const [orderTab, setOrderTab] = useState<'LongTerm' | 'Temporary'>('LongTerm');
  const [localOrders, setLocalOrders] = useState<Order[]>([]);
  const [isBatchMode, setIsBatchMode] = useState(false);
  const [selectedOrderIds, setSelectedOrderIds] = useState<Set<string>>(new Set());
  const [editingOrder, setEditingOrder] = useState<Partial<Order> | null>(null);

  // Medications specific state
  const [localMeds, setLocalMeds] = useState<Medication[]>([]);
  const [medBatchMode, setMedBatchMode] = useState(false);
  const [selectedMedIds, setSelectedMedIds] = useState<Set<string>>(new Set());
  const [editingMed, setEditingMed] = useState<Partial<Medication> | null>(null);

  // History specific state
  const [selectedHistoryId, setSelectedHistoryId] = useState<string>('');
  const [isSummaryModalOpen, setIsSummaryModalOpen] = useState(false);
  const [tempSummary, setTempSummary] = useState('');
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [calendarViewDate, setCalendarViewDate] = useState(new Date());
  
  // Long press refs
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const tabs: { id: TabId, label: string, icon: any }[] = [
    { id: 'chart', label: '病历', icon: User },
    { id: 'vitals', label: '体征', icon: Activity },
    { id: 'labs', label: '检验', icon: FlaskConical },
    { id: 'rx', label: '处方', icon: Clipboard },
    { id: 'orders', label: '医嘱', icon: FilePlus },
    { id: 'meds', label: '用药', icon: Pill },
    { id: 'history', label: '历史', icon: History },
  ];

  useEffect(() => {
    if (isOpen) {
      setIsVisible(true);
      if (initialTab) setActiveTab(initialTab);
      setDragOffset(0);
      document.body.style.overflow = 'hidden';
    } else {
      const timer = setTimeout(() => setIsVisible(false), 300);
      document.body.style.overflow = '';
      return () => clearTimeout(timer);
    }
  }, [isOpen, initialTab]);
  
  // Auto-scroll tabs to center active item
  useEffect(() => {
    const timer = setTimeout(() => {
        const index = tabs.findIndex(t => t.id === activeTab);
        if (index !== -1 && tabRefs.current[index] && tabsContainerRef.current) {
            const tabEl = tabRefs.current[index];
            const container = tabsContainerRef.current;
            const scrollLeft = tabEl.offsetLeft - (container.offsetWidth / 2) + (tabEl.offsetWidth / 2);
            container.scrollTo({ left: scrollLeft, behavior: 'smooth' });
        }
    }, 100); 
    return () => clearTimeout(timer);
  }, [activeTab, isOpen]);

  // Auto-scroll history items to center selected date
  useEffect(() => {
    if (activeTab === 'history' && patient?.historyRecords) {
        const timer = setTimeout(() => {
            const index = patient.historyRecords.findIndex(h => h.id === selectedHistoryId);
            if (index !== -1 && historyItemRefs.current[index] && historyContainerRef.current) {
                const item = historyItemRefs.current[index];
                const container = historyContainerRef.current;
                const scrollLeft = item.offsetLeft - (container.offsetWidth / 2) + (item.offsetWidth / 2);
                container.scrollTo({ left: scrollLeft, behavior: 'smooth' });
            }
        }, 100);
        return () => clearTimeout(timer);
    }
  }, [selectedHistoryId, activeTab, isOpen]);

  // Reset states
  useEffect(() => {
      setSelectedLabIndicator(null);
      setIsBatchMode(false);
      setSelectedOrderIds(new Set());
      setEditingOrder(null);
      setMedBatchMode(false);
      setSelectedMedIds(new Set());
      setEditingMed(null);
      setLabTab('indicators');
      setIsSummaryModalOpen(false);
      setIsCalendarOpen(false);
      
      if (patient) {
        setLocalOrders(patient.orders);
        setLocalMeds(patient.medications);
        setRxState({...patient.prescription}); // Init Rx State
        if (patient.historyRecords && patient.historyRecords.length > 0) {
            if (!selectedHistoryId || !patient.historyRecords.find(h => h.id === selectedHistoryId)) {
                 setSelectedHistoryId(patient.historyRecords[0].id);
            }
        }
        if (activeTab === 'history' && initialAction === 'writeSummary') {
             if (patient.historyRecords && patient.historyRecords.length > 0) {
                 const h = patient.historyRecords[0];
                 setTempSummary(h.summary || '');
                 setIsSummaryModalOpen(true);
             }
        }
      }
  }, [activeTab, patient, initialAction]);

  // --- Header Pull Down Logic ---
  const handleHeaderTouchStart = (e: React.TouchEvent) => {
    touchStartY.current = e.touches[0].clientY;
    isDragging.current = true;
  };

  const handleHeaderTouchMove = (e: React.TouchEvent) => {
    if (!isDragging.current) return;
    const currentY = e.touches[0].clientY;
    const diff = currentY - touchStartY.current;
    if (diff > 0) setDragOffset(diff); // Only drag down
  };

  const handleHeaderTouchEnd = () => {
    isDragging.current = false;
    if (dragOffset > 100) onClose(); // Threshold to close
    else setDragOffset(0);
  };

  // --- Tab Switching Swipe Logic ---
  const handleContentTouchStart = (e: React.TouchEvent) => {
    // IMPORTANT: Ignore swipe if user is touching a horizontal scroll area (like History Timeline or Charts)
    const target = e.target as HTMLElement;
    
    // Check if we are touching inside an overflow-x-auto container or a chart
    if (target.closest('.overflow-x-auto') || target.closest('.recharts-wrapper') || target.closest('.recharts-surface')) {
        contentTouchStart.current = null;
        return;
    }
    
    contentTouchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };

  const handleContentTouchEnd = (e: React.TouchEvent) => {
    if (!contentTouchStart.current) return;
    
    const deltaX = e.changedTouches[0].clientX - contentTouchStart.current.x;
    const deltaY = e.changedTouches[0].clientY - contentTouchStart.current.y;
    contentTouchStart.current = null;

    // Logic: Swipe must be horizontal (>40px) and dominant (1.5x vertical)
    if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY) * 1.5) {
        const currentIndex = tabs.findIndex(t => t.id === activeTab);
        if (deltaX < 0) { // Swipe Left -> Next Tab
            if (currentIndex < tabs.length - 1) setActiveTab(tabs[currentIndex + 1].id);
        } else { // Swipe Right -> Prev Tab
            if (currentIndex > 0) setActiveTab(tabs[currentIndex - 1].id);
        }
    }
  };

  if (!isVisible && !isOpen) return null;
  if (!patient) return null;

  // --- Helper Functions ---
  const handleOrderLongPress = (id: string) => {
    longPressTimer.current = setTimeout(() => {
        setIsBatchMode(true);
        setSelectedOrderIds(new Set([id]));
    }, 600);
  };
  const handleOrderTouchEnd = () => { if (longPressTimer.current) clearTimeout(longPressTimer.current); };
  const toggleOrderSelection = (id: string) => {
      const newSet = new Set(selectedOrderIds);
      if (newSet.has(id)) newSet.delete(id); else newSet.add(id);
      setSelectedOrderIds(newSet);
      if (newSet.size === 0) setIsBatchMode(false);
  };
  const handleSaveOrder = () => {
      if (!editingOrder || !editingOrder.content) return;
      if (editingOrder.id) {
          setLocalOrders(prev => prev.map(o => o.id === editingOrder.id ? { ...o, ...editingOrder } as Order : o));
      } else {
          const newOrder: Order = {
              id: `new-${Date.now()}`, type: orderTab, content: editingOrder.content, status: 'Active',
              timestamp: new Date().toLocaleTimeString('zh-CN', {hour:'2-digit', minute:'2-digit'}),
              doctor: '当前医生', ...editingOrder as any
          };
          setLocalOrders(prev => [newOrder, ...prev]);
      }
      setEditingOrder(null);
  };
  const handleStopOrder = (id: string) => setLocalOrders(prev => prev.map(o => o.id === id ? { ...o, status: 'Stopped' } : o));
  const handleEnableOrder = (id: string) => setLocalOrders(prev => prev.map(o => o.id === id ? { ...o, status: 'Active' } : o));
  const handleBatchStop = () => {
      setLocalOrders(prev => prev.map(o => selectedOrderIds.has(o.id) ? { ...o, status: 'Stopped' } : o));
      setIsBatchMode(false);
      setSelectedOrderIds(new Set());
  };

  const handleMedLongPress = (id: string) => {
    longPressTimer.current = setTimeout(() => {
        setMedBatchMode(true);
        setSelectedMedIds(new Set([id]));
    }, 600);
  };
  const handleMedTouchEnd = () => { if (longPressTimer.current) clearTimeout(longPressTimer.current); };
  const toggleMedSelection = (id: string) => {
      const newSet = new Set(selectedMedIds);
      if (newSet.has(id)) newSet.delete(id); else newSet.add(id);
      setSelectedMedIds(newSet);
      if (newSet.size === 0) setMedBatchMode(false);
  };
  const handleSaveMed = () => {
      if (!editingMed || !editingMed.name) return;
      if (editingMed.id) {
          setLocalMeds(prev => prev.map(m => m.id === editingMed.id ? { ...m, ...editingMed } as Medication : m));
      } else {
          const newMed: Medication = {
              id: `med-${Date.now()}`, status: 'Active', startDate: new Date().toISOString().split('T')[0],
              ...editingMed as any
          };
          setLocalMeds(prev => [newMed, ...prev]);
      }
      setEditingMed(null);
  };
  const handleDeleteMed = (id: string) => setLocalMeds(prev => prev.filter(m => m.id !== id));
  const handleToggleMedStatus = (id: string) => setLocalMeds(prev => prev.map(m => m.id === id ? { ...m, status: m.status === 'Active' ? 'Stopped' : 'Active' } : m));
  const handleBatchMedDelete = () => {
      setLocalMeds(prev => prev.filter(m => !selectedMedIds.has(m.id)));
      setMedBatchMode(false);
      setSelectedMedIds(new Set());
  };
  const handleBatchMedStatus = (newStatus: 'Active' | 'Stopped') => {
      setLocalMeds(prev => prev.map(m => selectedMedIds.has(m.id) ? { ...m, status: newStatus } : m));
      setMedBatchMode(false);
      setSelectedMedIds(new Set());
  };

  const handleSaveRx = () => {
      if (patient && rxState) {
          onUpdatePatient(patient.id, { prescription: rxState });
          onClose();
      }
  };

  const selectedHistory = patient.historyRecords?.find(h => h.id === selectedHistoryId);
  const handleOpenSummary = () => {
      if (selectedHistory) {
          setTempSummary(selectedHistory.summary || '');
          setIsSummaryModalOpen(true);
      }
  };
  const handleSaveSummary = () => {
      if (selectedHistory) {
          selectedHistory.summary = tempSummary;
          setIsSummaryModalOpen(false);
      }
  };
  const handleHistoryDateClick = (historyId: string, dateStr: string) => {
      if (selectedHistoryId === historyId) {
          const [y, m, d] = dateStr.split('-').map(Number);
          setCalendarViewDate(new Date(y, m - 1, d));
          setIsCalendarOpen(true);
      } else {
          setSelectedHistoryId(historyId);
      }
  };
  const formatDateKey = (year: number, month: number, day: number) => `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const quickSummaryTags = ["治疗过程顺利", "无不良反应", "安全下机", "内瘘杂音良好", "血压波动"];
  const displayedOrders = localOrders.filter(o => o.type === orderTab);

  return (
    <>
      <div 
        className={`fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0'}`}
        onClick={onClose}
      />
      
      <div 
        className={`fixed bottom-0 left-0 right-0 bg-gray-50 rounded-t-2xl z-50 shadow-2xl transition-transform duration-300 ease-out h-[94vh] flex flex-col will-change-transform ${isOpen ? 'translate-y-0' : 'translate-y-full'}`}
        style={{ transform: isOpen ? `translateY(${dragOffset}px)` : 'translateY(100%)', transition: isDragging.current ? 'none' : 'transform 0.3s ease-out' }}
      >
        {/* Header Area with Pull Down Handler */}
        <div 
            className="bg-white rounded-t-2xl flex-shrink-0 relative touch-none"
            onTouchStart={handleHeaderTouchStart}
            onTouchMove={handleHeaderTouchMove}
            onTouchEnd={handleHeaderTouchEnd}
        >
            {/* Drag Handle */}
            <div className="w-full flex justify-center pt-3 pb-1 cursor-grab active:cursor-grabbing">
                <div className="w-12 h-1.5 bg-gray-300 rounded-full"></div>
            </div>

            {/* Patient Header */}
            <div className="px-4 py-2 border-b border-gray-100 flex justify-between items-center">
                <div>
                    <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                    <span className="bg-blue-600 text-white px-2 py-0.5 rounded text-sm font-bold">{patient.bedNo}</span>
                    {patient.name}
                    <span className="text-sm font-normal text-gray-500 ml-1">
                        ({patient.gender === 'Male' ? '男' : '女'}，{patient.age}岁)
                    </span>
                    </h2>
                    <p className="text-xs text-gray-500 mt-1 flex items-center gap-2">
                    {patient.ward} • {patient.mode} 
                    <span className={`px-1.5 py-0.5 rounded text-[10px] border ${
                        patient.patientType === 'Inpatient' ? 'bg-blue-50 text-blue-600 border-blue-100' : 'bg-green-50 text-green-600 border-green-100'
                    }`}>
                        {patient.patientType === 'Inpatient' ? '住院' : '门诊'}
                    </span>
                    </p>
                </div>
                <button onClick={onClose} className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors">
                    <X size={20} className="text-gray-600" />
                </button>
            </div>
        </div>

        {/* Tabs - Horizontal Scroll */}
        <div 
            ref={tabsContainerRef}
            className="flex overflow-x-auto no-scrollbar bg-white border-b border-gray-100 shrink-0 sticky top-0 z-10 px-2 py-2 gap-1.5 shadow-[0_2px_8px_rgba(0,0,0,0.02)] touch-pan-x"
        >
          {tabs.map((tab, idx) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={el => { tabRefs.current[idx] = el; }}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-shrink-0 flex flex-col items-center justify-center gap-1 py-1.5 min-w-[60px] rounded-xl transition-all duration-300 ${
                  isActive 
                    ? 'bg-blue-50 text-blue-600 shadow-sm ring-1 ring-blue-100' 
                    : 'bg-transparent text-gray-400 hover:bg-gray-50'
                }`}
              >
                <Icon size={20} className={isActive ? "stroke-2" : "stroke-[1.5]"} />
                <span className={`text-[10px] ${isActive ? 'font-bold' : 'font-medium'}`}>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content Container - Handles Tab Switch Swipe */}
        <div 
            className="flex-1 overflow-hidden relative flex flex-col bg-gray-50 touch-pan-y"
            onTouchStart={handleContentTouchStart}
            onTouchEnd={handleContentTouchEnd}
        >
          <div className={`w-full h-full flex flex-col ${['orders', 'labs', 'history'].includes(activeTab) ? '' : 'p-4'}`}>
          
          {/* 1. CHART */}
          {activeTab === 'chart' && (
            <div className="h-full overflow-y-auto space-y-4 pb-20 no-scrollbar touch-pan-y">
              <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-gray-100 flex items-center gap-2">
                  <User size={18} className="text-blue-500" />
                  <h3 className="font-bold text-gray-800">基本信息</h3>
                </div>
                <div className="p-4 grid grid-cols-2 gap-y-4 gap-x-6 text-sm">
                   <div className="col-span-1">
                      <span className="text-gray-500 text-xs block mb-1">性别</span>
                      <span className="text-gray-900 font-medium">{patient.gender === 'Male' ? '男' : '女'}</span>
                   </div>
                   <div className="col-span-1">
                      <span className="text-gray-500 text-xs block mb-1">年龄</span>
                      <span className="text-gray-900 font-medium">{patient.age}岁</span>
                   </div>
                   <div className="col-span-1">
                      <span className="text-gray-500 text-xs block mb-1">患者类型</span>
                      <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                        patient.patientType === 'Inpatient' ? 'bg-blue-50 text-blue-600' : 'bg-green-50 text-green-600'
                      }`}>
                        {patient.patientType === 'Inpatient' ? '住院患者' : '门诊患者'}
                      </span>
                   </div>
                   <div className="col-span-1">
                      <span className="text-gray-500 text-xs block mb-1">血型</span>
                      <span className="text-gray-900 font-medium">A型</span>
                   </div>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                 <div className="px-4 py-3 border-b border-gray-100 flex items-center gap-2">
                    <Phone size={18} className="text-green-500" />
                    <h3 className="font-bold text-gray-800">联系方式</h3>
                 </div>
                 <div className="p-4 space-y-4">
                    <div className="flex items-center justify-between">
                       <div>
                          <span className="text-gray-500 text-xs block mb-1">本人电话</span>
                          <span className="text-gray-900 font-medium font-mono text-base tracking-wide">{patient.phone}</span>
                       </div>
                       <a href={`tel:${patient.phone}`} className="p-2 bg-green-50 text-green-600 rounded-full active:bg-green-100">
                          <Phone size={16} />
                       </a>
                    </div>
                    <div className="h-px bg-gray-50"></div>
                    <div className="flex items-center justify-between">
                       <div>
                          <span className="text-gray-500 text-xs block mb-1">家属联系人 <span className="text-gray-400">({patient.familyContact})</span></span>
                          <span className="text-gray-900 font-medium font-mono text-base tracking-wide">{patient.familyPhone}</span>
                       </div>
                       <a href={`tel:${patient.familyPhone}`} className="p-2 bg-green-50 text-green-600 rounded-full active:bg-green-100">
                          <Phone size={16} />
                       </a>
                    </div>
                 </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-gray-100 flex items-center gap-2">
                  <ShieldAlert size={18} className="text-amber-500" />
                  <h3 className="font-bold text-gray-800">诊疗摘要</h3>
                </div>
                <div className="p-4 space-y-4 text-sm">
                   <div>
                      <span className="text-gray-500 text-xs block mb-1">主要诊断</span>
                      <span className="text-gray-900 font-medium">{patient.diagnosis}</span>
                   </div>
                   <div className="bg-red-50 p-3 rounded-lg flex items-start gap-2">
                      <AlertCircle size={16} className="text-red-500 shrink-0 mt-0.5" />
                      <div>
                        <span className="text-red-800 font-bold block text-xs mb-0.5">过敏史</span>
                        <span className="text-red-600 font-medium">{patient.allergies}</span>
                      </div>
                   </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. VITALS */}
          {activeTab === 'vitals' && (
             <div className="bg-white rounded-xl p-4 shadow-sm h-full flex flex-col overflow-y-auto no-scrollbar touch-pan-y">
                 <h3 className="font-bold text-gray-800 mb-4 border-l-4 border-red-500 pl-2">实时生命体征</h3>
                 <div className="flex items-end gap-2 mb-6 px-2">
                    <div>
                        <span className="text-gray-500 text-xs block mb-1">血压</span>
                        <span className="text-4xl font-bold text-gray-800 tracking-tight">{patient.latestVitals.sbp}/{patient.latestVitals.dbp}</span>
                        <span className="text-sm text-gray-500 ml-1">mmHg</span>
                    </div>
                    <div className="ml-auto text-right">
                        <span className="text-gray-500 text-xs block mb-1">心率</span>
                        <span className="flex items-center justify-end gap-1 text-red-500 font-bold text-3xl">
                           <Activity size={24} className="animate-pulse"/> {patient.latestVitals.hr}
                        </span>
                        <span className="text-sm text-gray-500">bpm</span>
                    </div>
                 </div>
                 <div className="flex-1 min-h-[300px]">
                    <VitalsChart data={patient.vitalsHistory} />
                 </div>
                 <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                    <div className="bg-gray-50 p-2 rounded-lg">
                        <div className="text-xs text-gray-500">平均动脉压</div>
                        <div className="font-bold text-gray-700">{Math.round(patient.latestVitals.dbp + (patient.latestVitals.sbp - patient.latestVitals.dbp)/3)}</div>
                    </div>
                    <div className="bg-gray-50 p-2 rounded-lg">
                        <div className="text-xs text-gray-500">脉压差</div>
                        <div className="font-bold text-gray-700">{patient.latestVitals.sbp - patient.latestVitals.dbp}</div>
                    </div>
                    <div className="bg-gray-50 p-2 rounded-lg">
                        <div className="text-xs text-gray-500">采集时间</div>
                        <div className="font-bold text-gray-700">{patient.latestVitals.timestamp}</div>
                    </div>
                 </div>
             </div>
          )}

          {/* 3. LABS */}
          {activeTab === 'labs' && (
            <div className="bg-white rounded-xl shadow-sm overflow-hidden flex flex-col h-full relative">
                <div className="flex bg-slate-100 p-1 rounded-t-xl mx-2 mt-2 flex-shrink-0">
                    <button 
                        onClick={() => { setLabTab('indicators'); }}
                        className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium rounded-lg transition-colors ${labTab === 'indicators' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500'}`}
                    >
                        <TrendingUp size={16} /> 检验指标
                    </button>
                    <button 
                        onClick={() => { setLabTab('reports'); }}
                        className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium rounded-lg transition-colors ${labTab === 'reports' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500'}`}
                    >
                        <FileText size={16} /> 检验报告
                    </button>
                </div>

                {labTab === 'indicators' ? (
                <>
                    <div className="flex-1 overflow-y-auto divide-y divide-gray-100 no-scrollbar pb-20 touch-pan-y">
                            {patient.labIndicators.map((lab) => (
                            <div 
                                key={lab.id} 
                                className="p-4 flex items-center justify-between hover:bg-gray-50 active:bg-gray-100 cursor-pointer transition-colors"
                                onClick={() => setSelectedLabIndicator(lab)}
                            >
                                <div className="w-1/3 pr-2">
                                    <div className="text-gray-800 font-medium text-sm truncate">{lab.name}</div>
                                </div>
                                <div className="w-1/3 flex items-center justify-center gap-2">
                                    <span className="text-gray-900 font-bold text-lg">{lab.value}</span>
                                    <TrendingUp size={16} className="text-gray-500" />
                                </div>
                                <div className="w-1/3 text-right">
                                    <div className="text-xs text-gray-500">{lab.range}{lab.unit}</div>
                                    {lab.flag !== 'normal' && (
                                        <div className={`text-xs font-bold ${lab.flag === 'high' ? 'text-red-500' : 'text-blue-500'}`}>
                                            {lab.flag === 'high' ? '↑ 偏高' : '↓ 偏低'}
                                        </div>
                                    )}
                                </div>
                            </div>
                            ))}
                    </div>
                    {selectedLabIndicator && (
                        <div className="absolute inset-0 bg-white z-10 flex flex-col animate-in slide-in-from-right duration-200">
                            <div className="flex items-center gap-2 p-3 border-b border-gray-100 flex-shrink-0">
                                <button 
                                    onClick={(e) => { e.stopPropagation(); setSelectedLabIndicator(null); }}
                                    className="p-1.5 hover:bg-gray-100 rounded-full"
                                >
                                    <ChevronRight className="rotate-180 text-gray-600" size={20} />
                                </button>
                                <span className="font-bold text-gray-800">{selectedLabIndicator.name}趋势</span>
                            </div>
                            <div className="flex-1 flex flex-col overflow-hidden">
                                <div className="py-4 px-4 text-center flex-shrink-0">
                                    <div className="text-xs text-gray-500 mb-1">最新结果</div>
                                    <div className="flex items-baseline justify-center gap-1">
                                        <span className="text-3xl font-bold text-blue-600 font-mono tracking-tighter">{selectedLabIndicator.value}</span>
                                        <span className="text-xs text-gray-500 font-medium">{selectedLabIndicator.unit}</span>
                                    </div>
                                    <div className="mt-2">
                                        <span className="text-[10px] text-gray-500 bg-gray-50 px-2 py-0.5 rounded-full border border-gray-100">参考范围: {selectedLabIndicator.range}</span>
                                    </div>
                                </div>
                                <div className="flex-1 w-full min-h-0 pb-2">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <LineChart data={selectedLabIndicator.history} margin={{ top: 30, right: 15, left: 15, bottom: 20 }}>
                                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                            <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} dy={10} interval="preserveStartEnd" />
                                            <YAxis hide={true} domain={['auto', 'auto']} padding={{ top: 20, bottom: 20 }} />
                                            <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', padding: '8px 12px', fontSize: '12px' }} itemStyle={{ color: '#0ea5e9', fontWeight: 'bold' }} labelStyle={{ color: '#64748b', fontSize: '12px', marginBottom: '4px' }} />
                                            <Line type="monotone" dataKey="value" stroke="#0ea5e9" strokeWidth={3} dot={{ r: 4, fill: '#fff', strokeWidth: 2, stroke: '#0ea5e9' }} activeDot={{ r: 6, fill: '#0ea5e9', stroke: '#fff', strokeWidth: 2 }} isAnimationActive={true}>
                                                <LabelList dataKey="value" position="top" offset={10} fontSize={11} fill="#64748b" fontWeight={500} formatter={(val: number) => val} />
                                            </Line>
                                        </LineChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        </div>
                    )}
                </>
                ) : (
                    <div className="flex-1 overflow-y-auto p-4 no-scrollbar pb-20 space-y-3 touch-pan-y">
                        {patient.labReports.length === 0 ? (
                             <div className="flex flex-col items-center justify-center py-10 text-gray-400">
                                <FileText size={40} className="mb-2 opacity-50" />
                                <p>暂无检验报告</p>
                            </div>
                        ) : (
                            patient.labReports.map((report) => (
                                <div key={report.id} className="bg-white p-3 rounded-xl border border-gray-100 shadow-sm flex items-start gap-3 active:bg-gray-50 transition-colors">
                                    <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center flex-shrink-0 text-blue-500">
                                        <FileText size={20} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex justify-between items-start mb-1">
                                            <h4 className="font-bold text-gray-800 text-sm truncate">{report.title}</h4>
                                            <span className={`text-[10px] px-1.5 py-0.5 rounded border ${
                                                report.status === 'Final' ? 'bg-green-50 text-green-600 border-green-100' : 'bg-orange-50 text-orange-600 border-orange-100'
                                            }`}>
                                                {report.status === 'Final' ? '已审核' : '待审核'}
                                            </span>
                                        </div>
                                        <div className="flex justify-between items-center text-xs text-gray-400 mt-1">
                                            <span>{report.dept} • {report.doctor}</span>
                                            <span>{report.date}</span>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                )}
            </div>
          )}

          {/* 4. RX */}
          {activeTab === 'rx' && rxState && (
            <div className="bg-white rounded-xl shadow-sm flex flex-col h-full overflow-hidden relative">
                <div className="flex-1 overflow-y-auto p-3 space-y-3 text-sm no-scrollbar touch-pan-y pb-20">
                    <div className="bg-slate-50 p-2 rounded border border-gray-200 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-y-2 mb-2">
                            <div className="flex items-center gap-1">
                                <span className="text-gray-600">干体重:</span>
                                <div className="flex items-center">
                                    <input 
                                        type="number" 
                                        value={rxState.dryWeight} 
                                        onChange={(e) => {
                                            const val = parseFloat(e.target.value);
                                            setRxState(prev => {
                                                if(!prev) return null;
                                                const newGain = parseFloat((prev.preDialysisWeight - val).toFixed(2));
                                                const newPercent = parseFloat(((newGain / val) * 100).toFixed(1));
                                                return { ...prev, dryWeight: val, weightGain: newGain, weightGainPercent: newPercent };
                                            })
                                        }}
                                        className="w-14 h-7 border border-gray-300 rounded px-1 text-center bg-white focus:border-blue-500 outline-none" 
                                    />
                                    <span className="ml-1 text-gray-500">kg</span>
                                </div>
                            </div>
                            <div className="flex items-center gap-1">
                                <span className="text-red-500">*</span>
                                <span className="text-gray-600">超滤量({rxState.weightGainPercent}%):</span>
                                <div className="flex items-center">
                                    <input 
                                        type="number" 
                                        value={rxState.ultrafiltrationTarget} 
                                        onChange={(e) => setRxState(prev => prev ? {...prev, ultrafiltrationTarget: parseFloat(e.target.value)} : null)}
                                        className="w-14 h-7 border border-gray-300 rounded px-1 text-center bg-white focus:border-blue-500 outline-none" 
                                    />
                                    <span className="ml-1 text-gray-500">L</span>
                                </div>
                            </div>
                        </div>
                        <div className="flex items-center justify-between border-t border-gray-200 pt-2">
                            <div className="text-gray-600">透前血压: <span className="font-medium text-gray-900">{patient.latestVitals.sbp}/{patient.latestVitals.dbp}mmHg</span></div>
                            <label className="flex items-center gap-1 text-blue-600 font-medium cursor-pointer">
                                <input type="checkbox" className="accent-blue-600 w-3.5 h-3.5" defaultChecked /> 同步至方案
                            </label>
                        </div>
                    </div>
                    <div className="space-y-3 px-1">
                        <div className="flex items-center gap-2">
                            <div className="flex-1 flex flex-col gap-1">
                                <label className="text-gray-500 text-xs">透析时间:</label>
                                <div className="flex items-center">
                                    <input 
                                        type="number" 
                                        value={rxState.durationMinutes / 60} 
                                        onChange={(e) => setRxState(prev => prev ? {...prev, durationMinutes: parseFloat(e.target.value) * 60} : null)}
                                        className="w-full h-8 border border-gray-300 rounded px-2 outline-none focus:border-blue-500" 
                                    />
                                    <span className="ml-1 text-gray-500 text-xs">h</span>
                                </div>
                            </div>
                            <div className="flex-1 flex flex-col gap-1">
                                <label className="text-gray-500 text-xs">标准血流量:</label>
                                <div className="flex items-center">
                                    <input type="number" defaultValue="200" className="w-full h-8 border border-gray-300 rounded px-2 outline-none focus:border-blue-500" />
                                    <span className="ml-1 text-gray-500 text-xs whitespace-nowrap">ml/min</span>
                                </div>
                            </div>
                        </div>
                        <div className="flex flex-col gap-1">
                            <label className="text-gray-500 text-xs">抗凝方式:</label>
                            <select 
                                className="w-full h-8 border border-gray-300 rounded px-2 outline-none focus:border-blue-500 bg-white"
                                value={rxState.anticoagulantName}
                                onChange={(e) => setRxState(prev => prev ? {...prev, anticoagulantName: e.target.value} : null)}
                            >
                                <option value="低分子肝素">低分子肝素</option>
                                <option value="普通肝素">普通肝素</option>
                                <option value="无肝素">无肝素</option>
                                <option value="那屈肝素">那屈肝素</option>
                                <option value="阿加曲班">阿加曲班</option>
                            </select>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="flex-1 flex flex-col gap-1">
                                <label className="text-gray-500 text-xs">首剂量:</label>
                                <input 
                                    type="text" 
                                    value={rxState.anticoagulantDose} 
                                    onChange={(e) => setRxState(prev => prev ? {...prev, anticoagulantDose: e.target.value} : null)}
                                    className="w-full h-8 border border-gray-300 rounded px-2 outline-none focus:border-blue-500" 
                                />
                            </div>
                            <div className="flex-1 flex flex-col gap-1">
                                <label className="text-gray-500 text-xs">追加量:</label>
                                <input type="text" defaultValue="0" className="w-full h-8 border border-gray-300 rounded px-2 outline-none focus:border-blue-500" />
                            </div>
                        </div>
                    </div>
                </div>
                {/* Fixed Footer for Adjust and Confirm */}
                <div className="p-3 border-t border-gray-100 bg-white shrink-0 safe-area-bottom absolute bottom-0 left-0 right-0 z-10">
                    <button 
                        onClick={handleSaveRx}
                        className="w-full bg-blue-600 text-white font-bold py-3 rounded-xl shadow-md hover:bg-blue-700 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                    >
                        <Check size={18} />
                        调整并确认
                    </button>
                </div>
            </div>
          )}

          {/* 5. ORDERS */}
          {activeTab === 'orders' && (
            <div className="bg-white rounded-xl shadow-sm overflow-hidden flex flex-col h-full relative">
                <div className="flex bg-slate-100 p-1 rounded-t-xl mx-2 mt-2">
                    <button 
                        onClick={() => { setOrderTab('LongTerm'); setIsBatchMode(false); }}
                        className={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors ${orderTab === 'LongTerm' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500'}`}
                    >
                        长期医嘱
                    </button>
                    <button 
                        onClick={() => { setOrderTab('Temporary'); setIsBatchMode(false); }}
                        className={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors ${orderTab === 'Temporary' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500'}`}
                    >
                        临时医嘱
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto px-2 py-2 pb-20 no-scrollbar touch-pan-y">
                    {displayedOrders.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-10 text-gray-400">
                             <FilePlus size={40} className="mb-2 opacity-50" />
                             <p>暂无{orderTab === 'LongTerm' ? '长期' : '临时'}医嘱</p>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {displayedOrders.map((order) => {
                                const isSelected = selectedOrderIds.has(order.id);
                                return (
                                    <div 
                                        key={order.id} 
                                        className={`p-3 rounded-lg border transition-all relative ${
                                            isBatchMode && isSelected ? 'bg-blue-50 border-blue-300' : 'bg-white border-gray-100'
                                        }`}
                                        onTouchStart={() => !isBatchMode && handleOrderLongPress(order.id)}
                                        onTouchEnd={handleOrderTouchEnd}
                                        onMouseDown={() => !isBatchMode && handleOrderLongPress(order.id)}
                                        onMouseUp={handleOrderTouchEnd}
                                        onClick={() => isBatchMode && toggleOrderSelection(order.id)}
                                    >
                                        <div className="flex items-start gap-3">
                                            {isBatchMode && (
                                                <div className="mt-1 text-blue-600">
                                                    {isSelected ? <CheckSquare size={20} /> : <Square size={20} />}
                                                </div>
                                            )}
                                            <div className="flex-1">
                                                <div className="flex justify-between items-start mb-1">
                                                    <span className={`font-medium text-base ${order.status === 'Stopped' ? 'text-gray-400 line-through' : 'text-gray-800'}`}>
                                                        {order.content} 
                                                        {order.frequency ? ` ${order.frequency}` : ''}
                                                    </span>
                                                    <span className={`text-xs px-2 py-0.5 rounded ${
                                                        order.status === 'Completed' ? 'bg-gray-100 text-gray-500' : 
                                                        order.status === 'Stopped' ? 'bg-red-50 text-red-400' :
                                                        'bg-blue-50 text-blue-600'
                                                    }`}>
                                                        {order.status === 'Completed' ? '已执行' : order.status === 'Stopped' ? '已停用' : '执行中'}
                                                    </span>
                                                </div>
                                                <div className="text-xs text-gray-400 flex justify-between items-center">
                                                    <span>{order.doctor} • {order.timestamp}</span>
                                                </div>
                                            </div>
                                        </div>
                                        {!isBatchMode && (
                                            <div className="flex justify-end gap-2 mt-2 pt-2 border-t border-gray-50">
                                                {order.status === 'Active' ? (
                                                    <>
                                                        <button 
                                                            onClick={() => setEditingOrder(order)}
                                                            className="flex items-center gap-1 text-xs text-blue-600 px-2 py-1 rounded hover:bg-blue-50"
                                                        >
                                                            <Edit2 size={12} /> 编辑
                                                        </button>
                                                        <button 
                                                            onClick={() => handleStopOrder(order.id)}
                                                            className="flex items-center gap-1 text-xs text-red-500 px-2 py-1 rounded hover:bg-red-50"
                                                        >
                                                            <Ban size={12} /> 停用
                                                        </button>
                                                    </>
                                                ) : order.status === 'Stopped' ? (
                                                     <button 
                                                        onClick={() => handleEnableOrder(order.id)}
                                                        className="flex items-center gap-1 text-xs text-green-600 px-2 py-1 rounded hover:bg-green-50"
                                                    >
                                                        <Check size={12} /> 启用
                                                    </button>
                                                ) : null}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
                {!isBatchMode && (
                    <button 
                        onClick={() => setEditingOrder({ 
                            content: '',
                            startTime: new Date().toISOString().split('T')[0],
                            dept: '血透室',
                            execDept: '血透室'
                        })}
                        className="absolute bottom-6 right-6 w-12 h-12 bg-blue-600 text-white rounded-full shadow-lg flex items-center justify-center active:scale-95 transition-transform"
                    >
                        <Plus size={24} />
                    </button>
                )}
                {isBatchMode && (
                    <div className="absolute bottom-4 left-4 right-4 bg-white shadow-xl border border-gray-200 rounded-lg p-2 flex items-center justify-between animate-in slide-in-from-bottom duration-200">
                         <div className="text-sm text-gray-600 px-2">已选 {selectedOrderIds.size} 项</div>
                         <div className="flex gap-2">
                             <button 
                                onClick={() => { setIsBatchMode(false); setSelectedOrderIds(new Set()); }}
                                className="px-3 py-1.5 text-sm text-gray-600 bg-gray-100 rounded hover:bg-gray-200"
                             >
                                 取消
                             </button>
                             <button 
                                onClick={handleBatchStop}
                                className="px-3 py-1.5 text-sm text-white bg-red-500 rounded hover:bg-red-600 flex items-center gap-1"
                             >
                                 <Ban size={14} /> 批量停用
                             </button>
                         </div>
                    </div>
                )}
                {editingOrder && (
                    <div className="absolute inset-0 bg-gray-50 z-50 flex flex-col animate-in fade-in duration-200">
                        <div className="bg-blue-100/80 backdrop-blur px-4 py-3 flex justify-between items-center border-b border-blue-200">
                            <h3 className="font-bold text-gray-800 text-lg">患者医嘱</h3>
                            <button onClick={() => setEditingOrder(null)} className="p-1 rounded-full hover:bg-blue-200/50">
                                <X size={22} className="text-gray-600" />
                            </button>
                        </div>
                        
                        <div className="flex-1 overflow-y-auto p-4 touch-pan-y">
                            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 space-y-4">
                                <div className="flex flex-col gap-1">
                                    <label className="text-sm font-medium text-gray-700">医嘱名称:</label>
                                    <div className="relative">
                                    <select 
                                        value={editingOrder.name || ''}
                                        onChange={e => {
                                            const val = e.target.value;
                                            setEditingOrder(prev => ({...prev, name: val, content: prev?.content || val}));
                                        }}
                                        className="w-full border border-gray-300 rounded-md py-2.5 px-3 appearance-none bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none text-base"
                                    >
                                        <option value="">请选择</option>
                                        {ORDER_NAMES.map(n => <option key={n} value={n}>{n}</option>)}
                                    </select>
                                    <ChevronRight className="absolute right-3 top-3 rotate-90 text-gray-400" size={16}/>
                                    </div>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <label className="text-sm font-medium text-gray-700 flex items-center gap-1">
                                    <span className="text-red-500">*</span> 医嘱内容:
                                    </label>
                                    <input 
                                        type="text" 
                                        value={editingOrder.content || ''}
                                        onChange={e => setEditingOrder(prev => ({...prev, content: e.target.value}))}
                                        placeholder="医嘱内容"
                                        className="w-full border border-gray-300 rounded-md py-2.5 px-3 focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none text-base"
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="flex flex-col gap-1">
                                        <label className="text-sm font-medium text-gray-700">频次:</label>
                                        <div className="relative">
                                        <select 
                                            value={editingOrder.frequency || ''}
                                            onChange={e => setEditingOrder(prev => ({...prev, frequency: e.target.value}))}
                                            className="w-full border border-gray-300 rounded-md py-2.5 px-3 appearance-none bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none text-base"
                                        >
                                            <option value="">请选择</option>
                                            {FREQUENCY_OPTIONS.map(f => <option key={f} value={f}>{f}</option>)}
                                        </select>
                                        <ChevronDown className="absolute right-2 top-3.5 text-gray-400" size={14}/>
                                        </div>
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <label className="text-sm font-medium text-gray-700">使用时机:</label>
                                        <input 
                                            type="text" 
                                            value={editingOrder.timing || ''}
                                            onChange={e => setEditingOrder(prev => ({...prev, timing: e.target.value}))}
                                            placeholder="如: 饭后"
                                            className="w-full border border-gray-300 rounded-md py-2.5 px-3 focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none text-base"
                                        />
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <label className="text-sm font-medium text-gray-700">开始时间:</label>
                                        <input 
                                            type="date" 
                                            value={editingOrder.startTime || new Date().toISOString().split('T')[0]}
                                            onChange={e => setEditingOrder(prev => ({...prev, startTime: e.target.value}))}
                                            className="w-full border border-gray-300 rounded-md py-2.5 px-3 focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none text-base"
                                        />
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <label className="text-sm font-medium text-gray-700">停用时间:</label>
                                        <input 
                                            type="date" 
                                            value={editingOrder.stopTime || ''}
                                            onChange={e => setEditingOrder(prev => ({...prev, stopTime: e.target.value}))}
                                            className="w-full border border-gray-300 rounded-md py-2.5 px-3 focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none text-base"
                                        />
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="flex flex-col gap-1">
                                        <label className="text-sm font-medium text-gray-700">开嘱科室:</label>
                                        <input 
                                            type="text" 
                                            value={editingOrder.dept || '血透室'}
                                            onChange={e => setEditingOrder(prev => ({...prev, dept: e.target.value}))}
                                            className="w-full border border-gray-300 rounded-md py-2.5 px-3 focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none text-base"
                                        />
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <label className="text-sm font-medium text-gray-700">执行科室:</label>
                                        <input 
                                            type="text" 
                                            value={editingOrder.execDept || '血透室'}
                                            onChange={e => setEditingOrder(prev => ({...prev, execDept: e.target.value}))}
                                            className="w-full border border-gray-300 rounded-md py-2.5 px-3 focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none text-base"
                                        />
                                    </div>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <label className="text-sm font-medium text-gray-700">备注:</label>
                                    <textarea 
                                        rows={3}
                                        value={editingOrder.note || ''}
                                        onChange={e => setEditingOrder(prev => ({...prev, note: e.target.value}))}
                                        placeholder="请输入备注"
                                        className="w-full border border-gray-300 rounded-md py-2.5 px-3 focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none text-base resize-none"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Footer Actions */}
                        <div className="p-4 bg-white border-t border-gray-200 flex justify-end gap-3 safe-area-bottom">
                            <button 
                                onClick={() => setEditingOrder(null)}
                                className="px-6 py-2.5 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 active:bg-gray-100 transition-colors"
                            >
                                取消
                            </button>
                            <button 
                                onClick={handleSaveOrder}
                                className="px-6 py-2.5 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 active:bg-blue-800 transition-colors shadow-sm"
                            >
                                确定
                            </button>
                        </div>
                    </div>
                )}
            </div>
          )}

          {/* 6. MEDS */}
          {activeTab === 'meds' && (
             <div className="bg-white rounded-xl shadow-sm overflow-hidden flex flex-col h-full relative">
                 <div className="flex-1 overflow-y-auto px-2 py-2 pb-20 no-scrollbar touch-pan-y">
                     {localMeds.length === 0 ? (
                         <div className="flex flex-col items-center justify-center py-20 text-gray-400">
                            <Pill size={40} className="mb-2 opacity-50" />
                            <p>暂无用药记录</p>
                         </div>
                     ) : (
                         <div className="space-y-2">
                             {[...localMeds].sort((a, b) => {
                                 // Sort: Active first (-1), Stopped last (1)
                                 if (a.status === b.status) return 0;
                                 return a.status === 'Active' ? -1 : 1;
                             }).map(med => {
                                 const isSelected = selectedMedIds.has(med.id);
                                 return (
                                    <div 
                                        key={med.id}
                                        className={`p-3 rounded-lg border transition-all relative flex flex-col ${
                                            medBatchMode && isSelected ? 'bg-blue-50 border-blue-300' : 'bg-white border-gray-100'
                                        }`}
                                        onTouchStart={() => !medBatchMode && handleMedLongPress(med.id)}
                                        onTouchEnd={handleMedTouchEnd}
                                        onMouseDown={() => !medBatchMode && handleMedLongPress(med.id)}
                                        onMouseUp={handleMedTouchEnd}
                                        onClick={() => medBatchMode && toggleMedSelection(med.id)}
                                    >
                                        <div className="flex items-start gap-3">
                                            {medBatchMode && (
                                                <div className="mt-1 text-blue-600">
                                                    {isSelected ? <CheckSquare size={20} /> : <Square size={20} />}
                                                </div>
                                            )}
                                            <div className="flex-1">
                                                <div className="flex justify-between items-start mb-1">
                                                    <span className={`font-medium text-base ${med.status === 'Stopped' ? 'text-gray-400 line-through' : 'text-gray-800'}`}>
                                                        {med.name}
                                                    </span>
                                                    <span className={`text-xs px-2 py-0.5 rounded ${
                                                        med.status === 'Active' ? 'bg-blue-50 text-blue-600' : 'bg-red-50 text-red-400'
                                                    }`}>
                                                        {med.status === 'Active' ? '长期' : '停用'}
                                                    </span>
                                                </div>
                                                <div className="flex justify-between items-center mt-2">
                                                    <div className="flex items-center gap-2 text-lg text-gray-800 font-bold">
                                                        <span className="bg-gray-100 px-2 py-0.5 rounded">{med.dose}</span>
                                                        <span className="bg-gray-100 px-2 py-0.5 rounded">{med.frequency}</span>
                                                    </div>
                                                    <span className="text-base font-medium text-gray-500">{med.startDate} 开始</span>
                                                </div>
                                            </div>
                                        </div>
                                        {!medBatchMode && (
                                            <div className="flex justify-end gap-2 mt-2 pt-2 border-t border-gray-50">
                                                 <button 
                                                    onClick={(e) => { e.stopPropagation(); setEditingMed(med); }}
                                                    className="flex items-center gap-1 text-xs text-blue-600 px-2 py-1 rounded hover:bg-blue-50"
                                                >
                                                    <Edit2 size={12} /> 编辑
                                                </button>
                                                <button 
                                                    onClick={(e) => { e.stopPropagation(); handleToggleMedStatus(med.id); }}
                                                    className={`flex items-center gap-1 text-xs px-2 py-1 rounded hover:bg-opacity-50 ${
                                                        med.status === 'Active' ? 'text-red-500 hover:bg-red-50' : 'text-green-600 hover:bg-green-50'
                                                    }`}
                                                >
                                                    {med.status === 'Active' ? <><Ban size={12} /> 停用</> : <><Check size={12} /> 启用</>}
                                                </button>
                                                <button 
                                                    onClick={(e) => { e.stopPropagation(); handleDeleteMed(med.id); }}
                                                    className="flex items-center gap-1 text-xs text-gray-400 px-2 py-1 rounded hover:bg-gray-100"
                                                >
                                                    <Trash2 size={12} /> 删除
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                 );
                             })}
                         </div>
                     )}
                 </div>
                 {!medBatchMode && (
                     <button 
                        onClick={() => setEditingMed({ 
                            name: '', dose: '', frequency: '', 
                            status: 'Active', startDate: new Date().toISOString().split('T')[0],
                            id: '' // Add id to satisfy type
                        } as Medication)} // Cast to Medication or Partial<Medication>
                        className="absolute bottom-6 right-6 w-12 h-12 bg-blue-600 text-white rounded-full shadow-lg flex items-center justify-center active:scale-95 transition-transform"
                     >
                        <Plus size={24} />
                     </button>
                 )}
                 {medBatchMode && (
                    <div className="absolute bottom-4 left-4 right-4 bg-white shadow-xl border border-gray-200 rounded-lg p-2 flex items-center justify-between animate-in slide-in-from-bottom duration-200">
                         <div className="text-sm text-gray-600 px-2">已选 {selectedMedIds.size} 项</div>
                         <div className="flex gap-2">
                             <button 
                                onClick={() => { setMedBatchMode(false); setSelectedMedIds(new Set()); }}
                                className="px-3 py-1.5 text-sm text-gray-600 bg-gray-100 rounded hover:bg-gray-200"
                             >
                                 取消
                             </button>
                             <div className="flex gap-1">
                                <button 
                                    onClick={() => handleBatchMedStatus('Stopped')}
                                    className="px-3 py-1.5 text-sm text-white bg-orange-500 rounded hover:bg-orange-600 flex items-center gap-1"
                                >
                                    <Ban size={14} /> 停用
                                </button>
                                <button 
                                    onClick={handleBatchMedDelete}
                                    className="px-3 py-1.5 text-sm text-white bg-red-500 rounded hover:bg-red-600 flex items-center gap-1"
                                >
                                    <Trash2 size={14} /> 删除
                                </button>
                             </div>
                         </div>
                    </div>
                )}
                 {editingMed && (
                    <div className="absolute inset-0 bg-gray-50 z-50 flex flex-col animate-in fade-in duration-200">
                        <div className="bg-blue-100/80 backdrop-blur px-4 py-3 flex justify-between items-center border-b border-blue-200">
                            <h3 className="font-bold text-gray-800 text-lg">用药记录</h3>
                            <button onClick={() => setEditingMed(null)} className="p-1 rounded-full hover:bg-blue-200/50">
                                <X size={22} className="text-gray-600" />
                            </button>
                        </div>
                        <div className="p-4 space-y-4">
                           <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 space-y-4">
                                <div className="flex flex-col gap-1">
                                    <label className="text-sm font-medium text-gray-700">药物名称:</label>
                                    <input 
                                        type="text" 
                                        value={editingMed.name || ''}
                                        onChange={e => setEditingMed(prev => ({...prev, name: e.target.value}))}
                                        placeholder="请输入药物名称"
                                        className="w-full border border-gray-300 rounded-md py-2.5 px-3 focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none text-base"
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="flex flex-col gap-1">
                                        <label className="text-sm font-medium text-gray-700">剂量:</label>
                                        <input 
                                            type="text" 
                                            value={editingMed.dose || ''}
                                            onChange={e => setEditingMed(prev => ({...prev, dose: e.target.value}))}
                                            placeholder="如: 0.5g"
                                            className="w-full border border-gray-300 rounded-md py-2.5 px-3 focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none text-base"
                                        />
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <label className="text-sm font-medium text-gray-700">频次:</label>
                                        <div className="relative">
                                            <select 
                                                value={editingMed.frequency || ''}
                                                onChange={e => setEditingMed(prev => ({...prev, frequency: e.target.value}))}
                                                className="w-full border border-gray-300 rounded-md py-2.5 px-3 appearance-none bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none text-base"
                                            >
                                                <option value="">请选择</option>
                                                {FREQUENCY_OPTIONS.map(f => <option key={f} value={f}>{f}</option>)}
                                            </select>
                                            <ChevronDown className="absolute right-2 top-3.5 text-gray-400" size={14}/>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <label className="text-sm font-medium text-gray-700">开始日期:</label>
                                    <input 
                                        type="date" 
                                        value={editingMed.startDate || ''}
                                        onChange={e => setEditingMed(prev => ({...prev, startDate: e.target.value}))}
                                        className="w-full border border-gray-300 rounded-md py-2.5 px-3 focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none text-base"
                                    />
                                </div>
                           </div>
                        </div>
                        <div className="p-4 bg-white border-t border-gray-200 flex justify-end gap-3 safe-area-bottom mt-auto">
                            <button 
                                onClick={() => setEditingMed(null)}
                                className="px-6 py-2.5 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-50"
                            >
                                取消
                            </button>
                            <button 
                                onClick={handleSaveMed}
                                className="px-6 py-2.5 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700"
                            >
                                确定
                            </button>
                        </div>
                    </div>
                 )}
             </div>
          )}

          {/* 7. HISTORY */}
          {activeTab === 'history' && (
             <div className="flex flex-col h-full bg-gray-50 relative">
                 <div ref={historyContainerRef} className="flex overflow-x-auto no-scrollbar py-3 px-2 gap-2 bg-white border-b border-gray-100 shrink-0">
                     {patient.historyRecords.map((history, idx) => (
                         <button
                            key={history.id}
                            ref={el => { historyItemRefs.current[idx] = el; }}
                            onClick={() => handleHistoryDateClick(history.id, history.date)}
                            className={`flex-shrink-0 px-4 py-2 rounded-lg border transition-all ${
                                selectedHistoryId === history.id 
                                    ? 'bg-blue-600 text-white border-blue-600 shadow-md transform scale-105' 
                                    : 'bg-white text-gray-600 border-gray-200 hover:border-blue-300'
                            }`}
                         >
                             <div className="text-xs opacity-80">{history.date.split('-')[0]}</div>
                             <div className="font-bold text-sm">{history.date.substring(5)}</div>
                         </button>
                     ))}
                 </div>

                 <div className="flex-1 overflow-y-auto p-4 space-y-4 touch-pan-y no-scrollbar pb-20">
                     {selectedHistory ? (
                         <>
                            <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                                <div className="flex justify-between items-center mb-3">
                                    <h3 className="font-bold text-gray-800 flex items-center gap-2">
                                        <div className="w-1 h-4 bg-blue-600 rounded-full"></div>
                                        透析参数
                                    </h3>
                                    <span className="text-xs bg-blue-50 text-blue-600 px-2 py-1 rounded border border-blue-100">{selectedHistory.mode}</span>
                                </div>
                                <div className="grid grid-cols-2 gap-y-3 gap-x-4 text-sm">
                                    <div className="text-gray-500">透前体重: <span className="text-gray-900 font-medium ml-1">{selectedHistory.preWeight}kg</span></div>
                                    <div className="text-gray-500">透后体重: <span className="text-gray-900 font-medium ml-1">{selectedHistory.postWeight}kg</span></div>
                                    <div className="text-gray-500">脱水量: <span className="text-gray-900 font-medium ml-1">{selectedHistory.weightLoss}kg</span></div>
                                    <div className="text-gray-500">透前血压: <span className="text-gray-900 font-medium ml-1">{selectedHistory.preBP}</span></div>
                                </div>
                            </div>
                            
                            <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                                <h3 className="font-bold text-gray-800 flex items-center gap-2 mb-3">
                                     <div className="w-1 h-4 bg-green-500 rounded-full"></div>
                                     过程记录
                                </h3>
                                <div className="relative pl-4 space-y-6 before:absolute before:left-[5px] before:top-2 before:bottom-2 before:w-[2px] before:bg-gray-100">
                                    {selectedHistory.processRecords.map((proc, idx) => (
                                        <div key={idx} className="relative">
                                            <div className="absolute -left-[16px] top-1.5 w-2.5 h-2.5 rounded-full bg-green-500 ring-4 ring-white"></div>
                                            <div className="text-xs text-gray-400 mb-0.5">{proc.time}</div>
                                            <div className="text-sm text-gray-800 font-medium">{proc.content}</div>
                                            <div className="text-xs text-gray-500 mt-1">医生: {proc.doctor}  护士: {proc.nurse}</div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                                <div className="flex justify-between items-center mb-3">
                                    <h3 className="font-bold text-gray-800 flex items-center gap-2">
                                        <div className="w-1 h-4 bg-purple-500 rounded-full"></div>
                                        透析小结
                                    </h3>
                                    <button onClick={handleOpenSummary} className="text-blue-600 text-xs flex items-center gap-1 p-1 hover:bg-blue-50 rounded">
                                        <Edit2 size={12} /> 编辑
                                    </button>
                                </div>
                                <div className="text-sm text-gray-700 bg-gray-50 p-3 rounded-lg leading-relaxed">
                                    {selectedHistory.summary || '暂无小结'}
                                </div>
                            </div>
                         </>
                     ) : (
                         <div className="text-center py-10 text-gray-400">请选择日期查看记录</div>
                     )}
                 </div>

                 {isSummaryModalOpen && (
                    <div className="absolute inset-0 z-50 bg-gray-50 flex flex-col animate-in fade-in duration-200">
                        <div className="bg-white px-4 py-3 flex justify-between items-center border-b border-gray-200 shadow-sm">
                            <h3 className="font-bold text-gray-800">编辑小结</h3>
                            <button onClick={() => setIsSummaryModalOpen(false)} className="p-1 rounded-full hover:bg-gray-100">
                                <X size={22} className="text-gray-600" />
                            </button>
                        </div>
                        <div className="flex-1 p-4 flex flex-col">
                            <textarea 
                                className="flex-1 w-full border border-gray-300 rounded-xl p-4 text-base focus:ring-2 focus:ring-blue-100 focus:border-blue-500 outline-none resize-none shadow-inner"
                                placeholder="请输入透析小结..."
                                value={tempSummary}
                                onChange={(e) => setTempSummary(e.target.value)}
                            />
                            <div className="mt-4">
                                <div className="text-xs text-gray-500 mb-2 font-medium">快捷输入</div>
                                <div className="flex flex-wrap gap-2">
                                    {quickSummaryTags.map(tag => (
                                        <button 
                                            key={tag}
                                            onClick={() => setTempSummary(prev => prev ? `${prev}，${tag}` : tag)}
                                            className="px-3 py-1.5 bg-white border border-gray-200 rounded-full text-xs text-gray-600 hover:border-blue-300 hover:text-blue-600 active:bg-blue-50 transition-colors shadow-sm"
                                        >
                                            {tag}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                        <div className="p-4 bg-white border-t border-gray-200 flex justify-end gap-3">
                             <button 
                                onClick={() => setIsSummaryModalOpen(false)}
                                className="px-6 py-2.5 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-50"
                            >
                                取消
                            </button>
                            <button 
                                onClick={handleSaveSummary}
                                className="px-6 py-2.5 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 shadow-sm"
                            >
                                保存
                            </button>
                        </div>
                    </div>
                 )}

                 {isCalendarOpen && (
                     <div className="absolute inset-0 z-[60] bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center animate-in fade-in duration-200" onClick={() => setIsCalendarOpen(false)}>
                         <div className="bg-white w-full sm:w-[90%] max-w-sm rounded-t-2xl sm:rounded-2xl p-4 overflow-hidden animate-in slide-in-from-bottom duration-300" onClick={e => e.stopPropagation()}>
                             <div className="flex justify-between items-center mb-4">
                                 <h3 className="font-bold text-lg text-gray-800">选择日期</h3>
                                 <button onClick={() => setIsCalendarOpen(false)}><X size={20} className="text-gray-500" /></button>
                             </div>
                             <div className="h-64 flex items-center justify-center bg-gray-50 rounded-xl text-gray-400">
                                 {/* Placeholder for calendar component */}
                                 <div className="flex flex-col items-center">
                                     <CalendarIcon size={32} className="mb-2 opacity-50"/>
                                     <span>日历组件 (示例)</span>
                                     <span className="text-xs">{calendarViewDate.toLocaleDateString()}</span>
                                 </div>
                             </div>
                             <button className="w-full mt-4 bg-blue-600 text-white py-3 rounded-xl font-bold" onClick={() => setIsCalendarOpen(false)}>确定</button>
                         </div>
                     </div>
                 )}
             </div>
          )}

          </div>
        </div>
      </div>
    </>
  );
};

export default FloatingPanel;
