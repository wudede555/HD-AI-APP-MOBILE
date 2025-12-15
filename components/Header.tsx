
import React, { useState } from 'react';
import { Search, ChevronDown, LayoutGrid, List, Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { FilterState, ShiftType } from '../types';
import CalendarModal from './CalendarModal';

interface HeaderProps {
  totalCount: number;
  filterState: FilterState;
  setFilterState: React.Dispatch<React.SetStateAction<FilterState>>;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  selectedDate: Date;
  setSelectedDate: (d: Date) => void;
}

const Header: React.FC<HeaderProps> = ({ totalCount, filterState, setFilterState, searchQuery, setSearchQuery, selectedDate, setSelectedDate }) => {
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);

  const handleSelect = (key: keyof FilterState, value: string) => {
    setFilterState(prev => ({ ...prev, [key]: value }));
  };

  // Filter Options
  const WARD_OPTIONS = [
    { label: '全部病区', value: '' },
    { label: 'A区', value: 'A区' },
    { label: 'B区', value: 'B区' },
    { label: 'C区', value: 'C区' },
  ];

  const SHIFT_OPTIONS = [
    { label: '全部班次', value: '' },
    { label: '上午', value: ShiftType.MORNING },
    { label: '下午', value: ShiftType.AFTERNOON },
    { label: '夜班', value: ShiftType.NIGHT },
  ];

  const PATIENT_TYPE_OPTIONS = [
    { label: '全部类型', value: '' },
    { label: '门诊', value: 'Outpatient' },
    { label: '住院', value: 'Inpatient' },
  ];

  const INSURANCE_OPTIONS = [
    { label: '全部医保', value: '' },
    { label: '职工医保', value: '职工医保' },
    { label: '居民医保', value: '居民医保' },
    { label: '公费医疗', value: '公费医疗' },
    { label: '自费', value: '自费' },
  ];

  const SCHEDULE_OPTIONS = [
    { label: '全部排班', value: '' },
    { label: '今日排班', value: 'today' },
  ];

  const getLabel = (options: { label: string, value: string }[], currentValue: string, defaultLabel: string) => {
    if (!currentValue || currentValue === 'all') return defaultLabel;
    const found = options.find(opt => opt.value === currentValue);
    return found ? found.label : defaultLabel;
  };

  const MobileSelect = ({ 
    value, 
    onChange, 
    options, 
    label 
  }: { 
    value: string, 
    onChange: (val: string) => void, 
    options: {label: string, value: string}[], 
    label: string 
  }) => (
    <div className="relative inline-block shrink-0">
        <div className={`flex items-center gap-1 px-2 py-1.5 border rounded-full text-xs whitespace-nowrap transition-colors ${
            value ? 'bg-blue-50 border-blue-200 text-blue-600 font-medium' : 'bg-white border-gray-200 text-gray-600'
        }`}>
            {getLabel(options, value, label)} 
            <ChevronDown size={12} className="opacity-60"/>
        </div>
        <select 
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="absolute inset-0 w-full h-full opacity-0 z-10"
        >
            {options.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
        </select>
    </div>
  );

  const handleDateChange = (days: number) => {
      const newDate = new Date(selectedDate);
      newDate.setDate(newDate.getDate() + days);
      setSelectedDate(newDate);
  };

  const isScheduleMode = filterState.tab === 'schedule';
  const isSimpleTab = filterState.tab === 'all' || filterState.tab === 'mine';

  return (
    <>
    <div className="sticky top-0 z-30 bg-white shadow-sm border-b border-gray-100">
      {/* Search Bar */}
      <div className="px-4 py-2 bg-primary">
        <div className="relative">
          <input
            type="text"
            placeholder="搜索姓名、床位号..."
            className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white/20 text-white placeholder-white/70 backdrop-blur-sm focus:outline-none focus:bg-white focus:text-gray-800 focus:placeholder-gray-400 transition-all text-sm"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <Search className="absolute left-3 top-3 text-white/70" size={18} />
        </div>
      </div>

      {/* Main Tabs - Scrollable */}
      <div className="flex border-b border-gray-100 overflow-x-auto no-scrollbar touch-pan-x">
        <button
          onClick={() => setFilterState(prev => ({ ...prev, tab: 'today' }))}
          className={`flex-shrink-0 w-1/4 min-w-[85px] py-3 text-sm font-semibold text-center relative active:bg-gray-50 transition-colors ${filterState.tab === 'today' ? 'text-primary' : 'text-gray-500'}`}
        >
          当日治疗
          {filterState.tab === 'today' && <div className="absolute bottom-0 left-1/4 right-1/4 h-0.5 bg-primary rounded-t-full"></div>}
        </button>
         <button
          onClick={() => setFilterState(prev => ({ ...prev, tab: 'schedule' }))}
          className={`flex-shrink-0 w-1/4 min-w-[85px] py-3 text-sm font-semibold text-center relative active:bg-gray-50 transition-colors ${filterState.tab === 'schedule' ? 'text-primary' : 'text-gray-500'}`}
        >
          排班
          {filterState.tab === 'schedule' && <div className="absolute bottom-0 left-1/4 right-1/4 h-0.5 bg-primary rounded-t-full"></div>}
        </button>
        <button
          onClick={() => setFilterState(prev => ({ ...prev, tab: 'all' }))}
          className={`flex-shrink-0 w-1/4 min-w-[85px] py-3 text-sm font-semibold text-center relative active:bg-gray-50 transition-colors ${filterState.tab === 'all' ? 'text-primary' : 'text-gray-500'}`}
        >
          全部患者
          {filterState.tab === 'all' && <div className="absolute bottom-0 left-1/4 right-1/4 h-0.5 bg-primary rounded-t-full"></div>}
        </button>
        <button
          onClick={() => setFilterState(prev => ({ ...prev, tab: 'mine' }))}
          className={`flex-shrink-0 w-1/4 min-w-[85px] py-3 text-sm font-semibold text-center relative active:bg-gray-50 transition-colors ${filterState.tab === 'mine' ? 'text-primary' : 'text-gray-500'}`}
        >
          我的患者
          {filterState.tab === 'mine' && <div className="absolute bottom-0 left-1/4 right-1/4 h-0.5 bg-primary rounded-t-full"></div>}
        </button>
      </div>

      {/* Sub Filters & Stats */}
      <div className="px-3 py-2 flex items-center bg-gray-50 border-b border-gray-100 justify-between">
        
        {/* Left Side: Scrollable Filters */}
        <div className="flex-1 flex items-center gap-2 overflow-x-auto no-scrollbar min-w-0 pr-2 mask-linear-gradient-right">
          
          {isScheduleMode && (
              <div className="flex items-center bg-white rounded-full border border-gray-200 p-0.5 shrink-0 shadow-sm">
                  <button onClick={() => handleDateChange(-1)} className="p-1.5 text-gray-500 hover:text-blue-600 active:bg-gray-100 rounded-full">
                      <ChevronLeft size={14} />
                  </button>
                  <div 
                    className="flex items-center gap-1 px-2 text-sm font-bold text-gray-700 justify-center cursor-pointer active:opacity-70"
                    onClick={() => setIsCalendarOpen(true)}
                  >
                       <Calendar size={14} className="text-blue-500 mb-0.5"/>
                       <span className="whitespace-nowrap">{selectedDate.toLocaleDateString('zh-CN', {month:'numeric', day:'numeric'})}</span>
                  </div>
                  <button onClick={() => handleDateChange(1)} className="p-1.5 text-gray-500 hover:text-blue-600 active:bg-gray-100 rounded-full">
                      <ChevronRight size={14} />
                  </button>
              </div>
          )}

          {!isSimpleTab ? (
            <>
              <MobileSelect 
                value={filterState.ward} 
                onChange={(v) => handleSelect('ward', v)} 
                options={WARD_OPTIONS} 
                label="病区" 
              />
              
              <MobileSelect 
                value={filterState.shift} 
                onChange={(v) => handleSelect('shift', v)} 
                options={SHIFT_OPTIONS} 
                label="班次" 
              />
            </>
          ) : (
            <>
               <MobileSelect 
                value={filterState.scheduleStatus} 
                onChange={(v) => handleSelect('scheduleStatus', v)} 
                options={SCHEDULE_OPTIONS} 
                label="排班" 
              />
               <MobileSelect 
                value={filterState.insuranceType} 
                onChange={(v) => handleSelect('insuranceType', v)} 
                options={INSURANCE_OPTIONS} 
                label="医保" 
              />
            </>
          )}

          <MobileSelect 
            value={filterState.patientType} 
            onChange={(v) => handleSelect('patientType', v)} 
            options={PATIENT_TYPE_OPTIONS} 
            label="类型" 
          />
        </div>
        
        {/* Right Side: Fixed Stats & Toggle */}
        <div className="flex items-center gap-2 shrink-0 pl-2 border-l border-gray-200 ml-1">
             <div className="text-xs font-bold text-gray-700 whitespace-nowrap flex flex-col items-end leading-tight">
                <span>
                    {isScheduleMode ? '排班' : isSimpleTab ? (filterState.tab === 'mine' ? '我的' : '全部') : '今天'}
                </span>
                <span className="text-gray-400 font-normal">{totalCount}人</span>
             </div>
             {!isScheduleMode && (
                 <div className="flex bg-gray-200 rounded-lg p-0.5 ml-1">
                    <button 
                    onClick={() => setFilterState(prev => ({ ...prev, viewMode: 'detail' }))}
                    className={`p-1.5 rounded-md transition-all ${filterState.viewMode === 'detail' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500'}`}
                    >
                        <List size={16} />
                    </button>
                    <button 
                    onClick={() => setFilterState(prev => ({ ...prev, viewMode: 'overview' }))}
                    className={`p-1.5 rounded-md transition-all ${filterState.viewMode === 'overview' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500'}`}
                    >
                        <LayoutGrid size={16} />
                    </button>
                 </div>
             )}
        </div>
      </div>
    </div>

    <CalendarModal 
        isOpen={isCalendarOpen} 
        onClose={() => setIsCalendarOpen(false)} 
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
    />
    </>
  );
};

export default Header;
