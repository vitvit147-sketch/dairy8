import React, { useState, useMemo } from 'react';
import { AppState, Deal, Client, DealStatus, CrmTask } from '../lib/store';
import { v4 as uuidv4 } from 'uuid';
import { Plus, User, Phone, Mail, Building, Trash2, Banknote, Edit2, GripVertical, UserPlus, FileText, CheckCircle2, Circle, ListTodo } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

const STATUSES: { id: DealStatus; label: string; color: string }[] = [
  { id: 'lead', label: 'Новый лид', color: 'bg-white/10 text-white/70' },
  { id: 'contacted', label: 'В контакте', color: 'bg-blue-500/20 text-blue-400' },
  { id: 'negotiation', label: 'Переговоры', color: 'bg-amber-500/20 text-amber-400' },
  { id: 'won', label: 'Успешно', color: 'bg-green-500/20 text-green-400' },
  { id: 'lost', label: 'Провал', color: 'bg-red-500/20 text-red-400' },
];

export function KanbanBoard({ state, setState }: { state: AppState, setState: React.Dispatch<React.SetStateAction<AppState>> }) {
  const [view, setView] = useState<'deals' | 'clients'>('deals');
  const [draggedDealId, setDraggedDealId] = useState<string | null>(null);

  const [isClientModalOpen, setIsClientModalOpen] = useState(false);
  const [isDealModalOpen, setIsDealModalOpen] = useState(false);
  
  const [clientForm, setClientForm] = useState<Partial<Client>>({});
  const [dealForm, setDealForm] = useState<Partial<Deal>>({ status: 'lead', value: 0 });

  const clients = state.clients || [];
  const deals = state.deals || [];

  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedDealId(id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDrop = (e: React.DragEvent, targetStatus: DealStatus) => {
    e.preventDefault();
    if (!draggedDealId) return;

    setState(prev => ({
      ...prev,
      deals: (prev.deals || []).map(d => 
        d.id === draggedDealId ? { ...d, status: targetStatus } : d
      )
    }));
    setDraggedDealId(null);
  };

  const saveClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientForm.name) return;

    const newClient: Client = {
      id: clientForm.id || uuidv4(),
      name: clientForm.name,
      email: clientForm.email || '',
      phone: clientForm.phone || '',
      company: clientForm.company || '',
      notes: clientForm.notes || '',
      createdAt: clientForm.createdAt || new Date().toISOString(),
      tasks: clientForm.tasks || []
    };

    setState(prev => {
      const exists = (prev.clients || []).find(c => c.id === newClient.id);
      return {
        ...prev,
        clients: exists 
          ? (prev.clients || []).map(c => c.id === newClient.id ? newClient : c)
          : [...(prev.clients || []), newClient]
      };
    });

    setIsClientModalOpen(false);
    setClientForm({});
  };

  const saveDeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dealForm.title || !dealForm.clientId) return;

    const newDeal: Deal = {
      id: dealForm.id || uuidv4(),
      title: dealForm.title,
      clientId: dealForm.clientId,
      value: Number(dealForm.value) || 0,
      status: dealForm.status || 'lead',
      createdAt: dealForm.createdAt || new Date().toISOString(),
      tasks: dealForm.tasks || []
    };

    setState(prev => {
      const exists = (prev.deals || []).find(d => d.id === newDeal.id);
      return {
        ...prev,
        deals: exists 
          ? (prev.deals || []).map(d => d.id === newDeal.id ? newDeal : d)
          : [...(prev.deals || []), newDeal]
      };
    });

    setIsDealModalOpen(false);
    setDealForm({ status: 'lead', value: 0 });
  };

  const ClientCard = ({ client }: { client: Client }) => (
    <div className="bg-[#121212] border border-white/5 rounded-xl p-4 hover:border-white/20 transition-colors group">
      <div className="flex justify-between items-start">
        <div>
          <h3 className="font-bold text-[#e0e0e0]">{client.name}</h3>
          {client.company && <p className="text-xs text-white/50 flex items-center gap-1 mt-1"><Building size={12}/> {client.company}</p>}
        </div>
        <button 
           onClick={() => { setClientForm(client); setIsClientModalOpen(true); }}
           className="opacity-0 group-hover:opacity-100 p-1 text-white/40 hover:text-primary transition-all"
        >
          <Edit2 size={14} />
        </button>
      </div>
      <div className="mt-4 space-y-2 text-xs text-white/60">
         {client.phone && <p className="flex items-center gap-2"><Phone size={12} className="text-primary"/> {client.phone}</p>}
         {client.email && <p className="flex items-center gap-2"><Mail size={12} className="text-primary"/> {client.email}</p>}
         {(client.tasks?.length || 0) > 0 && (
           <p className="flex items-center gap-2 pt-2 border-t border-white/5 mt-2">
             <ListTodo size={12} className="text-primary"/> 
             {client.tasks?.filter(t => t.completed).length || 0} / {client.tasks?.length || 0} задач
           </p>
         )}
      </div>
    </div>
  );

  const getClientName = (id: string) => clients.find(c => c.id === id)?.name || 'Неизвестно';
  const [newTaskTitle, setNewTaskTitle] = useState('');

  return (
    <div className="h-full flex flex-col space-y-6 max-w-[1600px] mx-auto animate-fade-in relative pt-0 md:pt-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl tracking-tighter uppercase font-black text-[#e0e0e0] mb-1 leading-none shadow-sm flex items-center gap-2">
            CRM <span className="text-sm border border-primary/30 text-primary px-2 rounded-full py-0.5 ml-2 font-mono font-normal">Sales</span>
          </h1>
          <p className="text-white/40 text-sm font-mono tracking-wide mt-2">Управление сделками и клиентами</p>
        </div>
        
        <div className="flex bg-[#121212] rounded p-1 border border-white/5">
           <button 
             onClick={() => setView('deals')}
             className={cn("px-4 py-2 text-xs uppercase font-mono tracking-wider rounded transition-colors", view === 'deals' ? "bg-primary text-black font-bold" : "text-white/50 hover:text-white")}
           >
             Сделки
           </button>
           <button 
             onClick={() => setView('clients')}
             className={cn("px-4 py-2 text-xs uppercase font-mono tracking-wider rounded transition-colors", view === 'clients' ? "bg-primary text-black font-bold" : "text-white/50 hover:text-white")}
           >
             Клиенты
           </button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden flex flex-col">
          {view === 'clients' ? (
             <div className="flex-1 flex flex-col h-full overflow-hidden">
                <div className="flex justify-end mb-4">
                   <button 
                     onClick={() => { setClientForm({}); setIsClientModalOpen(true); }}
                     className="bg-primary hover:bg-primary/80 text-black px-4 py-2 rounded text-xs font-bold uppercase tracking-wider flex items-center gap-2"
                   >
                     <UserPlus size={16} /> Добавить клиента
                   </button>
                </div>
                {clients.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center border border-dashed border-white/10 rounded-2xl">
                     <p className="text-white/30 font-mono text-sm">Список клиентов пуст</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 overflow-y-auto pb-24">
                     {clients.map(c => <ClientCard key={c.id} client={c} />)}
                  </div>
                )}
             </div>
          ) : (
             <div className="flex-1 flex flex-col h-full overflow-hidden">
                <div className="flex justify-end mb-4">
                   <button 
                     onClick={() => { setDealForm({ status: 'lead', value: 0 }); setIsDealModalOpen(true); }}
                     className="bg-primary hover:bg-primary/80 text-black px-4 py-2 rounded text-xs font-bold uppercase tracking-wider flex items-center gap-2"
                   >
                     <Plus size={16} /> Новая сделка
                   </button>
                </div>
                
                <div className="flex-1 overflow-x-auto overflow-y-hidden flex gap-4 pb-4">
                   {STATUSES.map(status => {
                     const columnDeals = deals.filter(d => d.status === status.id);
                     const totalValue = columnDeals.reduce((sum, d) => sum + d.value, 0);

                     return (
                       <div 
                         key={status.id}
                         className="flex-shrink-0 w-80 flex flex-col bg-[#0a0a0a] rounded-xl border border-white/5 h-full overflow-hidden"
                         onDragOver={e => e.preventDefault()}
                         onDrop={e => handleDrop(e, status.id)}
                       >
                          <div className="p-3 border-b border-white/5 bg-[#121212]">
                             <div className="flex justify-between items-center mb-2">
                               <span className={cn("text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded-sm", status.color)}>
                                 {status.label}
                               </span>
                               <span className="text-white/40 text-xs font-mono">{columnDeals.length}</span>
                             </div>
                             <div className="text-white/70 font-mono text-sm font-bold flex items-center gap-1">
                               <Banknote size={14} className="text-primary/70"/>
                               {totalValue.toLocaleString()} ₽
                             </div>
                          </div>
                          
                          <div className="flex-1 overflow-y-auto p-2 space-y-2">
                             {columnDeals.map(deal => (
                                <div 
                                  key={deal.id}
                                  draggable
                                  onDragStart={e => handleDragStart(e, deal.id)}
                                  className={cn(
                                    "bg-[#1a1a1a] p-3 rounded-lg border cursor-grab active:cursor-grabbing hover:border-primary/50 transition-colors group",
                                    draggedDealId === deal.id ? "opacity-30 border-primary" : "border-white/5"
                                  )}
                                >
                                   <div className="flex justify-between items-start mb-2">
                                      <h4 className="font-medium text-[#e0e0e0] text-sm">{deal.title}</h4>
                                      <button 
                                        onClick={() => { setDealForm(deal); setIsDealModalOpen(true); }}
                                        className="opacity-0 group-hover:opacity-100 text-white/40 hover:text-white transition-all p-1"
                                      >
                                        <Edit2 size={12}/>
                                      </button>
                                   </div>
                                   <p className="text-xs text-white/50 mb-3 flex items-center gap-1">
                                      <User size={10}/> {getClientName(deal.clientId)}
                                   </p>
                                   <div className="flex justify-between items-center text-xs font-mono">
                                      <span className="text-primary font-bold">{deal.value.toLocaleString()} ₽</span>
                                      <div className="flex items-center gap-2">
                                        {(deal.tasks?.length || 0) > 0 && (
                                           <span className="text-white/40 flex items-center gap-1">
                                             <ListTodo size={10} />
                                             {deal.tasks?.filter(t => t.completed).length}/{deal.tasks?.length}
                                           </span>
                                        )}
                                        <span className="text-white/30">{new Date(deal.createdAt).toLocaleDateString()}</span>
                                      </div>
                                   </div>
                                </div>
                             ))}
                          </div>
                       </div>
                     );
                   })}
                </div>
             </div>
          )}
      </div>

      {/* Client Modal */}
      {isClientModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#121212] border border-white/10 rounded-2xl p-6 w-full max-w-2xl shadow-2xl flex flex-col md:flex-row gap-6 max-h-[90vh]"
          >
            <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
              <h2 className="text-xl font-bold uppercase tracking-tight mb-6 flex items-center gap-2">
                 <UserPlus className="text-primary" /> {clientForm.id ? "Редактировать клиента" : "Новый клиент"}
              </h2>
              <form id="client-form" onSubmit={saveClient} className="space-y-4">
                 <div>
                    <label className="block text-[10px] uppercase font-mono tracking-widest text-white/50 mb-1">Имя / Название</label>
                    <input required value={clientForm.name || ''} onChange={e => setClientForm({...clientForm, name: e.target.value})} className="w-full bg-[#1a1a1a] border border-white/10 rounded p-2 text-sm focus:outline-none focus:border-primary/50 text-white" />
                 </div>
                 <div>
                    <label className="block text-[10px] uppercase font-mono tracking-widest text-white/50 mb-1">Компания</label>
                    <input value={clientForm.company || ''} onChange={e => setClientForm({...clientForm, company: e.target.value})} className="w-full bg-[#1a1a1a] border border-white/10 rounded p-2 text-sm focus:outline-none focus:border-primary/50 text-white" />
                 </div>
                 <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] uppercase font-mono tracking-widest text-white/50 mb-1">Телефон</label>
                      <input value={clientForm.phone || ''} onChange={e => setClientForm({...clientForm, phone: e.target.value})} className="w-full bg-[#1a1a1a] border border-white/10 rounded p-2 text-sm focus:outline-none focus:border-primary/50 text-white" />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase font-mono tracking-widest text-white/50 mb-1">Email</label>
                      <input type="email" value={clientForm.email || ''} onChange={e => setClientForm({...clientForm, email: e.target.value})} className="w-full bg-[#1a1a1a] border border-white/10 rounded p-2 text-sm focus:outline-none focus:border-primary/50 text-white" />
                    </div>
                 </div>
                 <div>
                    <label className="block text-[10px] uppercase font-mono tracking-widest text-white/50 mb-1">Заметки</label>
                    <textarea value={clientForm.notes || ''} onChange={e => setClientForm({...clientForm, notes: e.target.value})} className="w-full bg-[#1a1a1a] border border-white/10 rounded p-2 text-sm focus:outline-none focus:border-primary/50 text-white min-h-[80px]" />
                 </div>
                 
                 <div className="flex gap-2 justify-end pt-4 border-t border-white/5">
                   <button type="button" onClick={() => setIsClientModalOpen(false)} className="px-4 py-2 rounded text-xs uppercase font-bold tracking-wider text-white/50 hover:bg-white/5">Отмена</button>
                   <button form="client-form" type="submit" className="px-6 py-2 bg-primary text-black rounded text-xs uppercase font-bold tracking-wider hover:bg-primary/80">Сохранить</button>
                 </div>
              </form>
            </div>
            {/* Tasks Section for Client */}
            <div className="w-full md:w-64 flex flex-col pt-6 md:pt-0 border-t md:border-t-0 md:border-l border-white/5 md:pl-6 overflow-hidden">
               <h3 className="text-sm font-bold uppercase tracking-widest text-white/70 mb-4 flex items-center gap-2">
                 <ListTodo size={14} className="text-primary"/> Задачи
               </h3>
               
               <div className="flex-1 overflow-y-auto space-y-2 mb-4 custom-scrollbar">
                 {(clientForm.tasks || []).length === 0 ? (
                   <div className="text-center p-4 border border-dashed border-white/10 rounded-xl text-white/30 text-xs font-mono">Нет задач</div>
                 ) : (
                   (clientForm.tasks || []).map(task => (
                     <div key={task.id} className="flex items-start gap-2 group">
                       <button 
                         type="button"
                         onClick={() => setClientForm(prev => ({...prev, tasks: (prev.tasks || []).map(t => t.id === task.id ? {...t, completed: !t.completed} : t)}))}
                         className={cn("mt-0.5 shrink-0 transition-colors", task.completed ? "text-primary" : "text-white/30 hover:text-white/70")}
                       >
                         {task.completed ? <CheckCircle2 size={16}/> : <Circle size={16}/>}
                       </button>
                       <span className={cn("text-sm flex-1", task.completed ? "line-through text-white/30" : "text-white/80")}>
                         {task.title}
                       </span>
                       <button 
                         type="button"
                         onClick={() => setClientForm(prev => ({...prev, tasks: (prev.tasks || []).filter(t => t.id !== task.id)}))}
                         className="opacity-0 group-hover:opacity-100 text-white/30 hover:text-red-500 p-1"
                       >
                          <Trash2 size={12}/>
                       </button>
                     </div>
                   ))
                 )}
               </div>
               
               <div className="flex gap-2">
                  <input 
                    type="text" 
                    placeholder="Новая задача..." 
                    value={newTaskTitle}
                    onChange={e => setNewTaskTitle(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (newTaskTitle.trim()) {
                          setClientForm(prev => ({...prev, tasks: [...(prev.tasks || []), { id: uuidv4(), title: newTaskTitle.trim(), completed: false }]}));
                          setNewTaskTitle('');
                        }
                      }
                    }}
                    className="flex-1 bg-[#1a1a1a] border border-white/10 rounded p-2 text-xs focus:outline-none focus:border-primary/50 text-white"
                  />
                  <button 
                    type="button"
                    onClick={() => {
                      if (newTaskTitle.trim()) {
                        setClientForm(prev => ({...prev, tasks: [...(prev.tasks || []), { id: uuidv4(), title: newTaskTitle.trim(), completed: false }]}));
                        setNewTaskTitle('');
                      }
                    }}
                    className="p-2 bg-white/5 hover:bg-white/10 text-white/70 rounded transition-colors"
                  >
                     <Plus size={16}/>
                  </button>
               </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Deal Modal */}
      {isDealModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#121212] border border-white/10 rounded-2xl p-6 w-full max-w-2xl shadow-2xl flex flex-col md:flex-row gap-6 max-h-[90vh]"
          >
            <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
              <h2 className="text-xl font-bold uppercase tracking-tight mb-6 flex items-center gap-2">
                 <FileText className="text-primary" /> {dealForm.id ? "Редактировать сделку" : "Новая сделка"}
              </h2>
              <form id="deal-form" onSubmit={saveDeal} className="space-y-4">
                 <div>
                    <label className="block text-[10px] uppercase font-mono tracking-widest text-white/50 mb-1">Название сделки</label>
                    <input required value={dealForm.title || ''} onChange={e => setDealForm({...dealForm, title: e.target.value})} className="w-full bg-[#1a1a1a] border border-white/10 rounded p-2 text-sm focus:outline-none focus:border-primary/50 text-white" />
                 </div>
                 
                 {clients.length === 0 ? (
                   <div className="bg-red-500/10 border border-red-500/20 rounded p-3 text-xs text-red-400">
                      Сначала добавьте клиента во вкладке "Клиенты"
                   </div>
                 ) : (
                   <div>
                      <label className="block text-[10px] uppercase font-mono tracking-widest text-white/50 mb-1">Клиент</label>
                      <select required value={dealForm.clientId || ''} onChange={e => setDealForm({...dealForm, clientId: e.target.value})} className="w-full bg-[#1a1a1a] border border-white/10 rounded p-2 text-sm focus:outline-none focus:border-primary/50 text-white">
                         <option value="" disabled>Выберите клиента</option>
                         {clients.map(c => <option key={c.id} value={c.id}>{c.name} {c.company ? `(${c.company})` : ''}</option>)}
                      </select>
                   </div>
                 )}
  
                 <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] uppercase font-mono tracking-widest text-white/50 mb-1">Сумма</label>
                      <div className="relative">
                         <Banknote size={14} className="absolute left-2 text-white/30 top-1/2 -translate-y-1/2" />
                         <input required type="number" value={dealForm.value || 0} onChange={e => setDealForm({...dealForm, value: Number(e.target.value)})} className="w-full bg-[#1a1a1a] border border-white/10 rounded p-2 pl-8 text-sm focus:outline-none focus:border-primary/50 text-white" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase font-mono tracking-widest text-white/50 mb-1">Этап</label>
                      <select required value={dealForm.status || 'lead'} onChange={e => setDealForm({...dealForm, status: e.target.value as DealStatus})} className="w-full bg-[#1a1a1a] border border-white/10 rounded p-2 text-sm focus:outline-none focus:border-primary/50 text-white">
                         {STATUSES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                      </select>
                    </div>
                 </div>
                 
                 <div className="flex gap-2 justify-end pt-4 border-t border-white/5">
                   <button type="button" onClick={() => setIsDealModalOpen(false)} className="px-4 py-2 rounded text-xs uppercase font-bold tracking-wider text-white/50 hover:bg-white/5">Отмена</button>
                   <button form="deal-form" type="submit" disabled={clients.length === 0} className="px-6 py-2 bg-primary text-black rounded text-xs uppercase font-bold tracking-wider hover:bg-primary/80 disabled:opacity-50">Сохранить</button>
                 </div>
              </form>
            </div>
            {/* Tasks Section for Deal */}
            <div className="w-full md:w-64 flex flex-col pt-6 md:pt-0 border-t md:border-t-0 md:border-l border-white/5 md:pl-6 overflow-hidden">
               <h3 className="text-sm font-bold uppercase tracking-widest text-white/70 mb-4 flex items-center gap-2">
                 <ListTodo size={14} className="text-primary"/> Задачи
               </h3>
               
               <div className="flex-1 overflow-y-auto space-y-2 mb-4 custom-scrollbar">
                 {(dealForm.tasks || []).length === 0 ? (
                   <div className="text-center p-4 border border-dashed border-white/10 rounded-xl text-white/30 text-xs font-mono">Нет задач</div>
                 ) : (
                   (dealForm.tasks || []).map(task => (
                     <div key={task.id} className="flex items-start gap-2 group">
                       <button 
                         type="button"
                         onClick={() => setDealForm(prev => ({...prev, tasks: (prev.tasks || []).map(t => t.id === task.id ? {...t, completed: !t.completed} : t)}))}
                         className={cn("mt-0.5 shrink-0 transition-colors", task.completed ? "text-primary" : "text-white/30 hover:text-white/70")}
                       >
                         {task.completed ? <CheckCircle2 size={16}/> : <Circle size={16}/>}
                       </button>
                       <span className={cn("text-sm flex-1", task.completed ? "line-through text-white/30" : "text-white/80")}>
                         {task.title}
                       </span>
                       <button 
                         type="button"
                         onClick={() => setDealForm(prev => ({...prev, tasks: (prev.tasks || []).filter(t => t.id !== task.id)}))}
                         className="opacity-0 group-hover:opacity-100 text-white/30 hover:text-red-500 p-1"
                       >
                          <Trash2 size={12}/>
                       </button>
                     </div>
                   ))
                 )}
               </div>
               
               <div className="flex gap-2">
                  <input 
                    type="text" 
                    placeholder="Новая задача..." 
                    value={newTaskTitle}
                    onChange={e => setNewTaskTitle(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (newTaskTitle.trim()) {
                          setDealForm(prev => ({...prev, tasks: [...(prev.tasks || []), { id: uuidv4(), title: newTaskTitle.trim(), completed: false }]}));
                          setNewTaskTitle('');
                        }
                      }
                    }}
                    className="flex-1 bg-[#1a1a1a] border border-white/10 rounded p-2 text-xs focus:outline-none focus:border-primary/50 text-white"
                  />
                  <button 
                    type="button"
                    onClick={() => {
                      if (newTaskTitle.trim()) {
                        setDealForm(prev => ({...prev, tasks: [...(prev.tasks || []), { id: uuidv4(), title: newTaskTitle.trim(), completed: false }]}));
                        setNewTaskTitle('');
                      }
                    }}
                    className="p-2 bg-white/5 hover:bg-white/10 text-white/70 rounded transition-colors"
                  >
                     <Plus size={16}/>
                  </button>
               </div>
            </div>
          </motion.div>
        </div>
      )}

    </div>
  );
}
