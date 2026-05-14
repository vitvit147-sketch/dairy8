import React, { useState, useMemo } from 'react';
import { AppState, Transaction, TransactionType } from '../lib/store';
import { v4 as uuidv4 } from 'uuid';
import { Plus, Wallet, ArrowUpCircle, ArrowDownCircle, Trash2, PieChart as PieChartIcon, Calendar, Filter } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend } from 'recharts';

const EXPENSE_CATEGORIES = ['Продукты', 'Транспорт', 'Жилье', 'Развлечения', 'Здоровье', 'Образование', 'Одежда', 'Другое'];
const INCOME_CATEGORIES = ['Зарплата', 'Фриланс', 'Инвестиции', 'Подарки', 'Бизнес', 'Другое'];

export function FinanceManager({ state, setState }: { state: AppState, setState: React.Dispatch<React.SetStateAction<AppState>> }) {
  const allTransactions = state.transactions || [];
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formType, setFormType] = useState<TransactionType>('expense');
  const [form, setForm] = useState<Partial<Transaction>>({ type: 'expense', amount: 0, date: new Date().toISOString().split('T')[0] });
  const [period, setPeriod] = useState<'all' | 'month' | 'week'>('month');

  const transactions = useMemo(() => {
    const today = new Date();
    return allTransactions.filter(t => {
      if (period === 'all') return true;
      const tDate = new Date(t.date);
      if (period === 'month') {
        return tDate.getMonth() === today.getMonth() && tDate.getFullYear() === today.getFullYear();
      }
      if (period === 'week') {
        const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
        return tDate >= weekAgo && tDate <= today;
      }
      return true;
    });
  }, [allTransactions, period]);

  const totalIncome = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
  const balance = totalIncome - totalExpense;

  const saveTransaction = (e: React.FormEvent) => {
     e.preventDefault();
     if (!form.amount || form.amount <= 0 || !form.category) return;

     const newTx: Transaction = {
       id: uuidv4(),
       amount: form.amount,
       type: formType,
       category: form.category,
       date: form.date || new Date().toISOString().split('T')[0],
       description: form.description || ''
     };

     setState(prev => ({
       ...prev,
       transactions: [...(prev.transactions || []), newTx].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
     }));

     setIsModalOpen(false);
     setForm({ type: 'expense', amount: 0, date: new Date().toISOString().split('T')[0] });
  };

  const deleteTransaction = (id: string) => {
     setState(prev => ({
       ...prev,
       transactions: (prev.transactions || []).filter(t => t.id !== id)
     }));
  };

  const chartData = useMemo(() => {
     const expenseMap: Record<string, number> = {};
     transactions.filter(t => t.type === 'expense').forEach(t => {
        expenseMap[t.category] = (expenseMap[t.category] || 0) + t.amount;
     });
     return Object.entries(expenseMap).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [transactions]);

  const groupedTransactions = useMemo(() => {
     const groups: Record<string, Transaction[]> = {};
     transactions.forEach(t => {
        if (!groups[t.date]) groups[t.date] = [];
        groups[t.date].push(t);
     });
     return Object.entries(groups).sort((a,b) => b[0].localeCompare(a[0]));
  }, [transactions]);

  const COLORS = ['#f97316', '#eab308', '#3b82f6', '#10b981', '#8b5cf6', '#ec4899', '#64748b', '#ef4444'];

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in pt-0 md:pt-4">
       {/* Header */}
       <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
         <div>
           <h1 className="text-3xl tracking-tighter uppercase font-black text-[#e0e0e0] mb-1 leading-none shadow-sm flex items-center gap-3">
             Финансы <span className="text-[10px] border border-primary/30 text-primary px-2 rounded-full py-1 font-mono font-bold tracking-widest bg-primary/10">PRO</span>
           </h1>
           <p className="text-white/40 text-sm font-mono tracking-wide mt-2">Баланс, доходы и расходы</p>
         </div>
         <div className="flex items-center gap-4 w-full md:w-auto">
            <div className="flex items-center bg-[#121212] rounded-lg p-1 border border-white/5 shadow-inner flex-1 md:flex-none">
              <button 
                onClick={() => setPeriod('week')}
                className={cn("flex-1 md:flex-none px-4 py-1.5 rounded-md text-xs font-mono font-bold transition-all", period === 'week' ? "bg-white/10 text-white shadow" : "text-white/40 hover:text-white/70")}
              >
                Неделя
              </button>
              <button 
                onClick={() => setPeriod('month')}
                className={cn("flex-1 md:flex-none px-4 py-1.5 rounded-md text-xs font-mono font-bold transition-all", period === 'month' ? "bg-white/10 text-white shadow" : "text-white/40 hover:text-white/70")}
              >
                Месяц
              </button>
              <button 
                onClick={() => setPeriod('all')}
                className={cn("flex-1 md:flex-none px-4 py-1.5 rounded-md text-xs font-mono font-bold transition-all", period === 'all' ? "bg-white/10 text-white shadow" : "text-white/40 hover:text-white/70")}
              >
                Все
              </button>
            </div>
            <button 
                onClick={() => { setFormType('expense'); setForm({ type: 'expense', amount: 0, date: new Date().toISOString().split('T')[0] }); setIsModalOpen(true); }}
                className="bg-primary hover:bg-primary/80 text-black px-6 py-2.5 rounded text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-transform hover:scale-105 shadow-neon shrink-0"
            >
                <Plus size={16} /> <span className="hidden sm:inline">Новая запись</span>
            </button>
         </div>
       </div>

       {/* Summary Cards */}
       <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-[#121212] border border-white/5 rounded-2xl p-6 relative overflow-hidden group">
             <div className="absolute top-0 right-0 p-6 opacity-[0.03] pointer-events-none transition-transform group-hover:scale-110">
               <Wallet size={80} className="text-white" />
             </div>
             <p className="text-[10px] font-mono tracking-widest uppercase text-white/50 mb-2">Общий баланс</p>
             <h2 className={cn("text-4xl font-light tracking-tight", balance >= 0 ? "text-[#e0e0e0]" : "text-red-400")}>
               {balance.toLocaleString()} ₽
             </h2>
          </div>
          <div className="bg-[#121212] border border-green-500/10 rounded-2xl p-6 relative overflow-hidden group">
             <div className="absolute top-0 right-0 p-6 opacity-[0.03] pointer-events-none transition-transform group-hover:scale-110">
               <ArrowUpCircle size={80} className="text-green-500" />
             </div>
             <p className="text-[10px] font-mono tracking-widest uppercase text-green-500/50 mb-2">Доходы</p>
             <h2 className="text-4xl font-light tracking-tight text-green-400">
               +{totalIncome.toLocaleString()} ₽
             </h2>
          </div>
          <div className="bg-[#121212] border border-red-500/10 rounded-2xl p-6 relative overflow-hidden group">
             <div className="absolute top-0 right-0 p-6 opacity-[0.03] pointer-events-none transition-transform group-hover:scale-110">
               <ArrowDownCircle size={80} className="text-red-500" />
             </div>
             <p className="text-[10px] font-mono tracking-widest uppercase text-red-500/50 mb-2">Расходы</p>
             <h2 className="text-4xl font-light tracking-tight text-red-400">
               -{totalExpense.toLocaleString()} ₽
             </h2>
          </div>
       </div>

       <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Chart & Categories */}
          <div className="bg-[#121212] border border-white/5 rounded-2xl p-6 lg:col-span-1 flex flex-col min-h-[300px]">
             <h3 className="text-[10px] font-mono tracking-widest uppercase text-white/50 mb-4 w-full text-left">Структура расходов</h3>
             {chartData.length > 0 ? (
                <div className="flex-1 overflow-y-auto pr-2">
                   <div className="w-full h-48 mb-6">
                      <ResponsiveContainer width="100%" height="100%">
                         <PieChart>
                            <Pie
                              data={chartData}
                              cx="50%"
                              cy="50%"
                              innerRadius={50}
                              outerRadius={70}
                              paddingAngle={5}
                              dataKey="value"
                              stroke="rgba(0,0,0,0)"
                            >
                              {chartData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                              ))}
                            </Pie>
                            <RechartsTooltip 
                               contentStyle={{ backgroundColor: '#0a0a0a', border: '1px solid #ffffff10', borderRadius: '8px' }}
                               itemStyle={{ color: '#ffffff' }}
                               formatter={(value: number) => `${value.toLocaleString()} ₽`}
                            />
                         </PieChart>
                      </ResponsiveContainer>
                   </div>
                   <div className="space-y-4">
                     {chartData.map((data, idx) => {
                       const percent = Math.round((data.value / totalExpense) * 100);
                       return (
                         <div key={data.name}>
                           <div className="flex justify-between text-xs mb-1">
                             <div className="flex items-center gap-2">
                               <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                               <span className="text-white/80">{data.name}</span>
                             </div>
                             <span className="font-mono text-[#e0e0e0] font-bold">{data.value.toLocaleString()} ₽ ({percent}%)</span>
                           </div>
                           <div className="w-full bg-white/5 rounded-full overflow-hidden h-1.5">
                             <div className="h-full rounded-full" style={{ width: `${Math.min(percent, 100)}%`, backgroundColor: COLORS[idx % COLORS.length] }} />
                           </div>
                         </div>
                       );
                     })}
                   </div>
                </div>
             ) : (
                <div className="flex-1 flex flex-col items-center justify-center opacity-30">
                  <PieChartIcon size={48} className="mb-4" />
                  <p className="text-sm font-mono">Нет данных</p>
                </div>
             )}
          </div>

          {/* Transaction List */}
          <div className="bg-[#0a0a0a] border border-white/5 rounded-2xl p-6 lg:col-span-2 flex flex-col h-[500px]">
             <h3 className="text-[10px] font-mono tracking-widest uppercase text-white/50 mb-4 border-b border-white/5 pb-2">История операций</h3>
             
             {transactions.length === 0 ? (
                <div className="flex-1 flex items-center justify-center border border-dashed border-white/10 rounded-xl">
                   <p className="text-white/30 font-mono text-sm">Операций нет</p>
                </div>
             ) : (
                <div className="flex-1 overflow-y-auto pr-2 space-y-6">
                   {groupedTransactions.map(([date, txs]) => {
                     const dateIncome = txs.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
                     const dateExpense = txs.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
                     const dayTotal = dateIncome - dateExpense;
                     
                     return (
                       <div key={date}>
                         <div className="flex justify-between items-center mb-3">
                           <h4 className="text-xs font-mono font-bold text-white/60 tracking-wider">
                             {new Date(date).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}
                           </h4>
                           <span className={cn("text-[10px] font-mono", dayTotal !== 0 ? (dayTotal > 0 ? "text-green-500/50" : "text-white/30") : "hidden")}>
                             {dayTotal > 0 && '+'}{dayTotal.toLocaleString()} ₽
                           </span>
                         </div>
                         <div className="space-y-2">
                           {txs.map(t => (
                              <div key={t.id} className="flex items-center justify-between p-3 bg-[#121212] rounded-xl border border-white/5 group hover:border-white/20 transition-colors">
                                 <div className="flex items-center gap-4">
                                    <div className={cn(
                                       "w-10 h-10 rounded-full flex items-center justify-center shrink-0",
                                       t.type === 'income' ? "bg-green-500/10 text-green-500" : "bg-red-500/10 text-red-500"
                                    )}>
                                       {t.type === 'income' ? <ArrowUpCircle size={20} /> : <ArrowDownCircle size={20} />}
                                    </div>
                                    <div>
                                       <p className="text-[#e0e0e0] font-medium text-sm">{t.category}</p>
                                       <div className="flex items-center gap-2 mt-1">
                                          {t.description && <span className="text-[10px] opacity-40 truncate max-w-[150px] md:max-w-[300px]">{t.description}</span>}
                                       </div>
                                    </div>
                                 </div>
                                 <div className="flex items-center gap-4">
                                    <p className={cn(
                                       "font-mono font-bold text-sm",
                                       t.type === 'income' ? "text-green-400" : "text-[#e0e0e0]"
                                    )}>
                                       {t.type === 'income' ? '+' : '-'}{t.amount.toLocaleString()} ₽
                                    </p>
                                    <button 
                                       onClick={() => deleteTransaction(t.id)}
                                       className="opacity-0 group-hover:opacity-100 p-2 text-white/30 hover:text-red-500 transition-all font-mono"
                                    >
                                       <Trash2 size={14} />
                                    </button>
                                 </div>
                              </div>
                           ))}
                         </div>
                       </div>
                     );
                   })}
                </div>
             )}
          </div>
       </div>

       {/* Modal */}
       {isModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#121212] border border-white/10 rounded-2xl p-6 w-full max-w-sm shadow-2xl"
          >
            <h2 className="text-xl font-bold uppercase tracking-tight mb-6">Новая операция</h2>
            
            <div className="flex bg-[#1a1a1a] rounded p-1 border border-white/5 mb-6">
               <button 
                 type="button"
                 onClick={() => { setFormType('expense'); setForm({ ...form, category: '' }); }}
                 className={cn("flex-1 py-2 text-xs uppercase font-mono tracking-wider rounded transition-colors text-center", formType === 'expense' ? "bg-red-500/20 text-red-400 font-bold" : "text-white/50 hover:text-white")}
               >
                 Расход
               </button>
               <button 
                 type="button"
                 onClick={() => { setFormType('income'); setForm({ ...form, category: '' }); }}
                 className={cn("flex-1 py-2 text-xs uppercase font-mono tracking-wider rounded transition-colors text-center", formType === 'income' ? "bg-green-500/20 text-green-400 font-bold" : "text-white/50 hover:text-white")}
               >
                 Доход
               </button>
            </div>

            <form onSubmit={saveTransaction} className="space-y-4">
               <div>
                  <label className="block text-[10px] uppercase font-mono tracking-widest text-white/50 mb-1">Сумма (₽)</label>
                  <input autoFocus required type="number" min="0" value={form.amount || ''} onChange={e => setForm({...form, amount: Number(e.target.value)})} className="w-full bg-[#1a1a1a] border border-white/10 rounded p-3 text-lg font-bold font-mono focus:outline-none focus:border-primary/50 text-white" />
               </div>
               
               <div>
                  <label className="block text-[10px] uppercase font-mono tracking-widest text-white/50 mb-1">Категория</label>
                  <select required value={form.category || ''} onChange={e => setForm({...form, category: e.target.value})} className="w-full bg-[#1a1a1a] border border-white/10 rounded p-2 text-sm focus:outline-none focus:border-primary/50 text-white appearance-none">
                     <option value="" disabled>Выберите категория...</option>
                     {(formType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
               </div>

               <div>
                 <label className="block text-[10px] uppercase font-mono tracking-widest text-white/50 mb-1">Дата</label>
                 <input required type="date" value={form.date || ''} onChange={e => setForm({...form, date: e.target.value})} className="w-full bg-[#1a1a1a] border border-white/10 rounded p-2 text-sm focus:outline-none focus:border-primary/50 text-white" />
               </div>

               <div>
                  <label className="block text-[10px] uppercase font-mono tracking-widest text-white/50 mb-1">Примечание</label>
                  <input value={form.description || ''} onChange={e => setForm({...form, description: e.target.value})} placeholder="Дополнительно (необязательно)" className="w-full bg-[#1a1a1a] border border-white/10 rounded p-2 text-sm focus:outline-none focus:border-primary/50 text-white" />
               </div>
               
               <div className="flex gap-2 justify-end pt-6 border-t border-white/5">
                 <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 rounded text-xs uppercase font-bold tracking-wider text-white/50 hover:bg-white/5">Отмена</button>
                 <button type="submit" className={cn("px-6 py-2 text-black rounded text-xs uppercase font-bold tracking-wider transition-colors", formType === 'income' ? "bg-green-500 hover:bg-green-400" : "bg-primary hover:bg-primary/80")}>
                   Добавить
                 </button>
               </div>
            </form>
          </motion.div>
        </div>
      )}

    </div>
  );
}
