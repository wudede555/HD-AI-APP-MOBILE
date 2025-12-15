
import React, { useState, useEffect } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';

interface CalendarModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
}

const CalendarModal: React.FC<CalendarModalProps> = ({ isOpen, onClose, selectedDate, onSelectDate }) => {
  const [currentMonth, setCurrentMonth] = useState(new Date(selectedDate));

  useEffect(() => {
    if (isOpen) {
      setCurrentMonth(new Date(selectedDate));
    }
  }, [isOpen, selectedDate]);

  if (!isOpen) return null;

  const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);
  
  const days = [];
  for (let i = 0; i < firstDay; i++) {
    days.push(null);
  }
  for (let i = 1; i <= daysInMonth; i++) {
    days.push(new Date(year, month, i));
  }

  const handlePrevMonth = () => setCurrentMonth(new Date(year, month - 1, 1));
  const handleNextMonth = () => setCurrentMonth(new Date(year, month + 1, 1));

  const isSameDay = (d1: Date, d2: Date) => 
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate();

  const isToday = (d: Date) => isSameDay(d, new Date());

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in duration-200" onClick={onClose}>
      <div 
        className="bg-white w-full sm:w-[90%] max-w-sm rounded-t-2xl sm:rounded-2xl p-4 overflow-hidden animate-in slide-in-from-bottom duration-300 shadow-2xl" 
        onClick={e => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-lg text-gray-800">选择日期</h3>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-100">
            <X size={20} className="text-gray-500" />
          </button>
        </div>

        {/* Month Navigation */}
        <div className="flex items-center justify-between mb-4 px-2">
            <button onClick={handlePrevMonth} className="p-1 hover:bg-gray-100 rounded-full text-gray-600">
                <ChevronLeft size={20} />
            </button>
            <span className="font-bold text-gray-800 text-lg">
                {year}年 {month + 1}月
            </span>
            <button onClick={handleNextMonth} className="p-1 hover:bg-gray-100 rounded-full text-gray-600">
                <ChevronRight size={20} />
            </button>
        </div>

        {/* Calendar Grid */}
        <div className="mb-2">
            <div className="grid grid-cols-7 mb-2 text-center">
                {['日', '一', '二', '三', '四', '五', '六'].map(d => (
                    <div key={d} className="text-xs text-gray-400 font-medium py-1">{d}</div>
                ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
                {days.map((date, idx) => {
                    if (!date) return <div key={idx} className="aspect-square"></div>;
                    
                    const isSelected = isSameDay(date, selectedDate);
                    const today = isToday(date);
                    
                    return (
                        <button
                            key={idx}
                            onClick={() => {
                                onSelectDate(date);
                                onClose();
                            }}
                            className={`
                                aspect-square rounded-full flex flex-col items-center justify-center relative text-sm font-medium transition-all
                                ${isSelected ? 'bg-blue-600 text-white shadow-md' : 'text-gray-700 hover:bg-gray-100'}
                                ${today && !isSelected ? 'text-blue-600 font-bold bg-blue-50' : ''}
                            `}
                        >
                            <span>{date.getDate()}</span>
                            {today && <span className={`absolute bottom-1 w-1 h-1 rounded-full ${isSelected ? 'bg-white' : 'bg-blue-600'}`}></span>}
                        </button>
                    );
                })}
            </div>
        </div>

        <button 
            className="w-full mt-2 bg-gray-100 text-blue-600 py-3 rounded-xl font-bold active:bg-gray-200 transition-colors" 
            onClick={() => {
                onSelectDate(new Date());
                onClose();
            }}
        >
            回到今天
        </button>
      </div>
    </div>
  );
};

export default CalendarModal;
