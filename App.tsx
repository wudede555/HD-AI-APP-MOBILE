
import React, { useState, useMemo } from 'react';
import Header from './components/Header';
import ShiftSection from './components/ShiftSection';
import PatientCard from './components/PatientCard';
import FloatingPanel from './components/FloatingPanel';
import { MOCK_PATIENTS } from './constants';
import { FilterState, Patient, ShiftType } from './types';
import { TabId } from './components/FloatingPanel';

function App() {
  const [patients, setPatients] = useState<Patient[]>(MOCK_PATIENTS);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date());
  
  // Tab state management
  const [activeTab, setActiveTab] = useState<TabId>('chart'); // Current/Initial tab to show
  const [lastTab, setLastTab] = useState<TabId>('chart');     // Remember last accessed tab
  const [initialAction, setInitialAction] = useState<string | undefined>(undefined);

  const [filterState, setFilterState] = useState<FilterState>({
    tab: 'today',
    viewMode: 'detail',
    ward: '',
    shift: '',
    patientType: '',
    insuranceType: '',
    scheduleStatus: '',
    status: ''
  });

  const handleUpdatePatient = (id: string, updates: Partial<Patient>) => {
    setPatients(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));
    if (selectedPatient && selectedPatient.id === id) {
        setSelectedPatient(prev => prev ? { ...prev, ...updates } : null);
    }
  };

  const handleOpenPanel = (patient: Patient, tab?: string, action?: string) => {
    setSelectedPatient(patient);
    
    if (tab) {
        // If specific tab requested, open it and update last used
        setActiveTab(tab as TabId);
        setLastTab(tab as TabId);
    } else {
        // If no tab specified (blank area click), open last used tab
        setActiveTab(lastTab);
    }
    
    setInitialAction(action);
    setIsPanelOpen(true);
  };

  const handleClosePanel = () => {
    setIsPanelOpen(false);
    setInitialAction(undefined);
    setTimeout(() => setSelectedPatient(null), 300); // Wait for animation
  };

  // Calculate current shift based on time
  const currentShift = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return ShiftType.MORNING;
    if (hour < 18) return ShiftType.AFTERNOON;
    return ShiftType.NIGHT;
  }, []);

  // Filter Logic
  const filteredPatients = useMemo(() => {
    return patients.filter(p => {
      // 1. Search Query
      const matchesSearch = 
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        p.bedNo.toLowerCase().includes(searchQuery.toLowerCase());
      if (!matchesSearch) return false;
      
      // 2. Tab Filter (Mock logic)
      if (filterState.tab === 'mine') {
         // Mock: only display odd IDs for "mine"
         if (parseInt(p.id.replace('p', '')) % 2 === 0) return false;
      }
      
      // 3. Ward Filter
      if (filterState.ward && filterState.ward !== '' && p.ward !== filterState.ward) {
        return false;
      }

      // 4. Shift Filter (Used in Today/Schedule view)
      if (filterState.shift && filterState.shift !== '' && p.shift !== filterState.shift) {
        return false;
      }

      // 5. Patient Type Filter
      if (filterState.patientType && filterState.patientType !== '' && p.patientType !== filterState.patientType) {
        return false;
      }

      // 6. Insurance Type Filter (New)
      if (filterState.insuranceType && filterState.insuranceType !== '' && p.insuranceType !== filterState.insuranceType) {
        return false;
      }

      // 7. Schedule Status Filter (New - for "Scheduled Today")
      if (filterState.scheduleStatus === 'today') {
          // In this mock, all patients have a shift assigned which implies they are scheduled.
          // In a real app, you would check if they have a shift entry for `selectedDate` or today.
          if (!p.shift) return false;
      }

      // Schedule Mock Logic: 
      // For demo purposes, we just return the same patients but maybe shuffle/filter slightly 
      // or just assume the current mock data is for the selected date.
      if (filterState.tab === 'schedule') {
          // In a real app, we would fetch schedule for `selectedDate`
          return true; 
      }

      return true;
    }).sort((a, b) => a.bedNo.localeCompare(b.bedNo, 'zh-CN', { numeric: true }));
  }, [patients, searchQuery, filterState, selectedDate]);

  // Group by Shift
  const groupedPatients = useMemo(() => {
    const morning = filteredPatients.filter(p => p.shift === ShiftType.MORNING);
    const afternoon = filteredPatients.filter(p => p.shift === ShiftType.AFTERNOON);
    const night = filteredPatients.filter(p => p.shift === ShiftType.NIGHT);
    
    return {
        [ShiftType.MORNING]: morning,
        [ShiftType.AFTERNOON]: afternoon,
        [ShiftType.NIGHT]: night,
    };
  }, [filteredPatients]);

  // Determine if we should show simplified card (hide vitals/prescription)
  const isSimpleCard = filterState.tab === 'all' || filterState.tab === 'mine';
  const isScheduleView = filterState.tab === 'schedule';

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
        <Header 
            totalCount={filteredPatients.length}
            filterState={filterState}
            setFilterState={setFilterState}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            selectedDate={selectedDate}
            setSelectedDate={setSelectedDate}
        />

        <main className="py-2">
            {isSimpleCard ? (
                <div className={`px-4 pb-2 ${filterState.viewMode === 'overview' ? 'grid grid-cols-3 gap-2' : 'flex flex-col'}`}>
                    {filteredPatients.map(patient => (
                        <PatientCard 
                            key={patient.id} 
                            patient={patient} 
                            viewMode={filterState.viewMode}
                            onOpenPanel={handleOpenPanel} 
                            onUpdatePatient={handleUpdatePatient}
                            isSimple={true}
                        />
                    ))}
                </div>
            ) : (
                <>
                    <ShiftSection 
                        shiftName={ShiftType.MORNING} 
                        patients={groupedPatients[ShiftType.MORNING]} 
                        viewMode={filterState.viewMode}
                        onOpenPanel={handleOpenPanel} 
                        onUpdatePatient={handleUpdatePatient}
                        defaultOpen={currentShift === ShiftType.MORNING || isScheduleView}
                        isSimple={isSimpleCard}
                        isScheduleView={isScheduleView}
                    />
                    <ShiftSection 
                        shiftName={ShiftType.AFTERNOON} 
                        patients={groupedPatients[ShiftType.AFTERNOON]} 
                        viewMode={filterState.viewMode}
                        onOpenPanel={handleOpenPanel} 
                        onUpdatePatient={handleUpdatePatient}
                        defaultOpen={currentShift === ShiftType.AFTERNOON || isScheduleView}
                        isSimple={isSimpleCard}
                        isScheduleView={isScheduleView}
                    />
                    <ShiftSection 
                        shiftName={ShiftType.NIGHT} 
                        patients={groupedPatients[ShiftType.NIGHT]} 
                        viewMode={filterState.viewMode}
                        onOpenPanel={handleOpenPanel} 
                        onUpdatePatient={handleUpdatePatient}
                        defaultOpen={currentShift === ShiftType.NIGHT || isScheduleView}
                        isSimple={isSimpleCard}
                        isScheduleView={isScheduleView}
                    />
                </>
            )}

            {filteredPatients.length === 0 && (
                <div className="text-center py-10 text-gray-400">
                    未找到符合条件的患者。
                </div>
            )}
        </main>

        <FloatingPanel 
            isOpen={isPanelOpen} 
            onClose={handleClosePanel} 
            patient={selectedPatient}
            initialTab={activeTab}
            initialAction={initialAction}
            onUpdatePatient={handleUpdatePatient}
        />
    </div>
  );
}

export default App;
