import React from 'react';
import { AppState } from '../lib/store';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, 
  LineChart, Line, CartesianGrid 
} from 'recharts';
import { Shield, Zap, Mic, Target, Flame, Trophy } from 'lucide-react';
import { cn } from '../lib/utils';
import { format, subDays, parseISO } from 'date-fns';

const ICONS: Record<string, React.ReactNode> = {
  zap: <Zap size={24} />,
  mic: <Mic size={24} />,
  target: <Target size={24} />,
  flame: <Flame size={24} />,
  shield: <Shield size={24} />,
};

export function Analytics({ state, setState }: { state: AppState, setState: React.Dispatch<React.SetStateAction<AppState>> }) {
  const [weightInput, setWeightInput] = React.useState('');

  const handleSaveWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const w = parseFloat(weightInput);
    if (!w || w <= 0) return;
    
    const today = new Date().toISOString().split('T')[0];
    setState(prev => {
      const history = prev.weightHistory || [];
      const exists = history.find(entry => entry.date === today);
      let newHistory;
      if (exists) {
        newHistory = history.map(entry => entry.date === today ? { ...entry, weight: w } : entry);
      } else {
        newHistory = [...history, { date: today, weight: w }];
      }
      return { ...prev, weightHistory: newHistory.sort((a, b) => a.date.localeCompare(b.date)) };
    });
    setWeightInput('');
  };
  // Generate last 7 days of data for charts
  const historyData = Array.from({ length: 7 }).map((_, i) => {
    const d = subDays(new Date(), 6 - i);
    const dateStr = d.toISOString().split('T')[0];
    const stat = state.stats?.[dateStr] || { habitsChecked: 0, tasksCompleted: 0 };
    
    // Calculate journal entries for this date
    const journalsCount = state.journals?.filter(j => j.date === dateStr).length || 0;

    return {
      name: format(d, 'EE'),
      date: dateStr,
      tasks: stat.tasksCompleted,
      habits: stat.habitsChecked,
      journals: journalsCount,
    };
  });

  return (
    <div className="max-w-5xl mx-auto space-y-12 animate-fade-in">
      <header className="border-b border-white/10 pb-4 mb-6">
        <h1 className="text-xs font-mono uppercase tracking-[0.3em] text-blue-500 mb-1">Analytics Engine</h1>
        <h2 className="text-3xl font-light tracking-tight">АНАЛИЗ ПРОГРЕССА: <span className="font-medium">ДАННЫЕ</span></h2>
        <p className="text-sm opacity-50 mt-2 max-w-xl text-[#e0e0e0]">
          Субъектность измеряется регулярностью. Визуализация твоей дисциплины.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        {/* Tasks & Habits Chart */}
        <div className="bg-[#121212] border border-white/5 rounded-2xl p-6 shadow-2xl relative overflow-hidden">
           <div className="absolute w-32 h-32 bg-blue-600/10 blur-[50px] -top-10 -right-10 pointer-events-none"></div>
           <h3 className="text-[10px] font-mono uppercase tracking-widest text-[#e0e0e0] opacity-60 mb-6 flex items-center gap-2">
             <Target size={14} className="text-blue-500" />
             Задачи и Привычки
           </h3>
           <div className="h-64 mt-4 text-[10px] font-mono">
             <ResponsiveContainer width="100%" height="100%">
               <LineChart data={historyData}>
                 <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                 <XAxis dataKey="name" stroke="#ffffff40" tick={{ fill: '#ffffff80' }} axisLine={false} tickLine={false} />
                 <Tooltip 
                   contentStyle={{ backgroundColor: '#0a0a0a', border: '1px solid #ffffff10', borderRadius: '8px' }}
                 />
                 <Line type="stepAfter" dataKey="tasks" stroke="#3b82f6" strokeWidth={2} dot={{ fill: '#0a0a0a', r: 4, strokeWidth: 2 }} name="Задачи" />
                 <Line type="monotone" dataKey="habits" stroke="#22c55e" strokeWidth={2} dot={{ fill: '#0a0a0a', r: 4, strokeWidth: 2 }} name="Трекеры" />
               </LineChart>
             </ResponsiveContainer>
           </div>
        </div>

        {/* Journals Chart */}
        <div className="bg-[#121212] border border-white/5 rounded-2xl p-6 shadow-2xl relative overflow-hidden">
           <div className="absolute w-32 h-32 bg-purple-600/10 blur-[50px] -top-10 -right-10 pointer-events-none"></div>
           <h3 className="text-[10px] font-mono uppercase tracking-widest text-[#e0e0e0] opacity-60 mb-6 flex items-center gap-2">
             <Trophy size={14} className="text-purple-500" />
             Ведение дневников
           </h3>
           <div className="h-64 mt-4 text-[10px] font-mono">
             <ResponsiveContainer width="100%" height="100%">
               <BarChart data={historyData}>
                 <XAxis dataKey="name" stroke="#ffffff40" tick={{ fill: '#ffffff80' }} axisLine={false} tickLine={false} />
                 <Tooltip 
                   cursor={{ fill: '#ffffff05' }}
                   contentStyle={{ backgroundColor: '#0a0a0a', border: '1px solid #ffffff10', borderRadius: '8px' }}
                   itemStyle={{ color: '#a855f7' }}
                 />
                 <Bar dataKey="journals" fill="#a855f7" radius={[4, 4, 0, 0]} maxBarSize={40} name="Записи" />
               </BarChart>
             </ResponsiveContainer>
           </div>
        </div>

        {/* Weight Chart */}
        <div className="bg-[#121212] border border-white/5 rounded-2xl p-6 shadow-2xl relative overflow-hidden">
           <div className="absolute w-32 h-32 bg-green-600/10 blur-[50px] -top-10 -right-10 pointer-events-none"></div>
           <div className="flex justify-between items-center mb-6">
             <h3 className="text-[10px] font-mono uppercase tracking-widest text-[#e0e0e0] opacity-60 flex items-center gap-2">
               <Trophy size={14} className="text-green-500" />
               Вес тела
             </h3>
             <form onSubmit={handleSaveWeight} className="flex gap-2">
               <input 
                 type="number" 
                 step="0.1"
                 placeholder="Вес (кг)" 
                 value={weightInput}
                 onChange={e => setWeightInput(e.target.value)}
                 className="w-24 bg-[#1a1a1a] border border-white/10 rounded px-2 py-1 text-xs focus:outline-none focus:border-green-500/50 text-white font-mono"
               />
               <button type="submit" disabled={!weightInput} className="bg-green-500/20 text-green-400 hover:bg-green-500/30 px-3 py-1 rounded text-xs font-mono uppercase tracking-widest transition-colors disabled:opacity-50">Save</button>
             </form>
           </div>
           <div className="h-64 mt-4 text-[10px] font-mono">
             <ResponsiveContainer width="100%" height="100%">
               <LineChart data={state.weightHistory || []}>
                 <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                 <XAxis dataKey="date" stroke="#ffffff40" tick={{ fill: '#ffffff80' }} tickFormatter={(val) => format(parseISO(val), 'dd.MM')} axisLine={false} tickLine={false} />
                 <YAxis domain={['auto', 'auto']} stroke="#ffffff40" tick={{ fill: '#ffffff80' }} axisLine={false} tickLine={false} />
                 <Tooltip 
                   contentStyle={{ backgroundColor: '#0a0a0a', border: '1px solid #ffffff10', borderRadius: '8px' }}
                   formatter={(value: number) => [`${value} кг`, 'Вес']}
                   labelFormatter={(label) => format(parseISO(label as string), 'dd MMM yyyy')}
                 />
                 <Line type="monotone" dataKey="weight" stroke="#22c55e" strokeWidth={3} dot={{ fill: '#0a0a0a', r: 4, strokeWidth: 2 }} name="Вес" />
               </LineChart>
             </ResponsiveContainer>
           </div>
        </div>

      </div>
    </div>
  );
}
