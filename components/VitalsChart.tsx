import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import { Vitals } from '../types';

interface VitalsChartProps {
  data: Vitals[];
  mini?: boolean; // New prop for small view
}

const VitalsChart: React.FC<VitalsChartProps> = ({ data, mini = false }) => {
  if (!data || data.length === 0) {
    return (
      <div className={`flex items-center justify-center text-gray-300 bg-gray-50 rounded border border-dashed border-gray-100 ${mini ? 'h-full text-[10px]' : 'h-64 text-sm'}`}>
        无数据
      </div>
    );
  }

  // Colors configuration
  const colorSBP = "#ef4444"; // Red
  const colorDBP = "#3b82f6"; // Blue
  const colorHR = "#94a3b8";  // Grey

  if (mini) {
    return (
      <div className="h-full w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 2, right: 0, bottom: 2, left: 0 }}>
            <Line type="monotone" dataKey="sbp" stroke={colorSBP} strokeWidth={2} dot={false} isAnimationActive={false} />
            <Line type="monotone" dataKey="dbp" stroke={colorDBP} strokeWidth={2} dot={false} isAnimationActive={false} />
            <Line type="monotone" dataKey="hr" stroke={colorHR} strokeWidth={2} dot={false} strokeDasharray="3 3" isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  }

  return (
    <div className="h-64 w-full bg-white p-2 rounded-lg">
      <h4 className="text-sm font-semibold mb-2 text-slate-700 px-2">血压心率趋势</h4>
      <div className="flex gap-4 px-2 mb-2 text-xs">
         <div className="flex items-center gap-1"><div className="w-2 h-0.5 bg-red-500"></div>收缩压</div>
         <div className="flex items-center gap-1"><div className="w-2 h-0.5 bg-blue-500"></div>舒张压</div>
         <div className="flex items-center gap-1"><div className="w-2 h-0.5 bg-slate-400 border-t border-dashed"></div>心率</div>
      </div>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{
            top: 5,
            right: 10,
            left: -10,
            bottom: 5,
          }}
        >
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis 
            dataKey="timestamp" 
            tick={{ fontSize: 10, fill: '#64748b' }} 
            axisLine={false}
            tickLine={false}
          />
          <YAxis 
            yAxisId="left" 
            tick={{ fontSize: 10, fill: '#64748b' }} 
            axisLine={false}
            tickLine={false}
            domain={['auto', 'auto']}
          />
          <YAxis 
            yAxisId="right" 
            orientation="right" 
            tick={{ fontSize: 10, fill: '#94a3b8' }} 
            axisLine={false}
            tickLine={false}
            domain={['auto', 'auto']}
          />
          <Tooltip 
            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
            labelStyle={{ color: '#64748b', fontSize: '12px' }}
          />
          
          <Line yAxisId="left" type="monotone" dataKey="sbp" name="收缩压" stroke={colorSBP} strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
          <Line yAxisId="left" type="monotone" dataKey="dbp" name="舒张压" stroke={colorDBP} strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
          <Line yAxisId="right" type="monotone" dataKey="hr" name="心率" stroke={colorHR} strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} strokeDasharray="3 3" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default VitalsChart;