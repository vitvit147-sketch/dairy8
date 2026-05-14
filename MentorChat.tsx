import React, { useState } from 'react';
import { AppState, JournalEntry } from '../lib/store';
import { Book, Download, CheckSquare, Square, Trash2, Copy, Plus, GripVertical, Settings2, X, Edit2, BrainCircuit, Sparkles } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { deleteDocumentFromFirebase } from '../lib/sync';
import { auth } from '../lib/firebase';
import Markdown from 'react-markdown';

export function Journals({ state, setState }: { state: AppState, setState: React.Dispatch<React.SetStateAction<AppState>> }) {
  const customJournals = state.settings?.customJournals || [
    { id: 'gratitude', name: 'Дневник благодарности' },
    { id: 'morningPages', name: 'Утренние страницы' },
    { id: 'achievements', name: 'Дневник успехов' }
  ];

  const defaultActive = customJournals.length > 0 ? customJournals[0].id : '';
  const [activeType, setActiveType] = useState<string>(defaultActive);
  const [content, setContent] = useState('');
  const [selectedEntries, setSelectedEntries] = useState<string[]>([]);
  const [isEditMode, setIsEditMode] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const [showAiPanel, setShowAiPanel] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('Проанализируй эти записи. Какие паттерны ты видишь? Как я могу стать еще лучше?');
  const [aiResponse, setAiResponse] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // When customJournals change, ensure activeType is valid
  React.useEffect(() => {
    if (activeType !== 'all' && customJournals.length > 0 && !customJournals.find(j => j.id === activeType)) {
      setActiveType(customJournals[0].id);
    }
  }, [customJournals, activeType]);

  const today = new Date().toISOString().split('T')[0];
  const allEntries = activeType === 'all' 
    ? (state.journals || []).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    : (state.journals || []).filter(j => j.type === activeType).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const handleSave = () => {
    if (!content.trim() || !activeType || activeType === 'all') return;

    const newEntry: JournalEntry = {
      id: uuidv4(),
      type: activeType,
      date: today,
      content: content.trim(),
    };

    setState(prev => ({
      ...prev,
      journals: [...(prev.journals || []), newEntry]
    }));

    setContent('');
  };

  const downloadFile = (filename: string, text: string, type: 'txt' | 'doc' = 'txt') => {
    let blob: Blob;
    let finalFilename = filename;

    if (type === 'doc') {
      const htmlContent = `
        <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
        <head><meta charset='utf-8'><title>Export</title></head><body>
          ${text.split('\n').map(line => `<p>${line}</p>`).join('')}
        </body></html>
      `;
      blob = new Blob(['\ufeff', htmlContent], { type: 'application/msword;charset=utf-8' });
      finalFilename = filename.replace('.txt', '.doc');
    } else {
      blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = finalFilename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadSelected = (format: 'txt' | 'doc') => {
    if (selectedEntries.length === 0) return;
    
    const entriesToDownload = allEntries.filter(e => selectedEntries.includes(e.id));
    const combinedText = entriesToDownload
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .map(e => `--- ${e.date} ---\n${e.content}\n`)
      .join('\n');
      
    downloadFile(`Экспорт_${activeType}.txt`, combinedText, format);
    setSelectedEntries([]);
  };

  const handleCopySelected = () => {
    if (selectedEntries.length === 0) return;
    
    const entriesToDownload = allEntries.filter(e => selectedEntries.includes(e.id));
    const combinedText = entriesToDownload
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .map(e => `--- ${e.date} ---\n${e.content}\n`)
      .join('\n');
      
    navigator.clipboard.writeText(combinedText).then(() => {
      setSelectedEntries([]);
    }).catch(err => {
      console.error('Failed to copy: ', err);
    });
  };

  const toggleSelection = (id: string) => {
    setSelectedEntries(prev => 
      prev.includes(id) ? prev.filter(e => e !== id) : [...prev, id]
    );
  };

  const toggleAll = () => {
    if (selectedEntries.length === allEntries.length) {
      setSelectedEntries([]);
    } else {
      setSelectedEntries(allEntries.map(e => e.id));
    }
  };

  const deleteSelected = () => {
    if (selectedEntries.length === 0) return;
    if (!window.confirm('Точно удалить выбранные записи?')) return;

    const user = auth.currentUser;
    if (user) {
      selectedEntries.forEach(id => deleteDocumentFromFirebase(user.uid, 'journals', id));
    }

    setState(prev => ({
      ...prev,
      journals: prev.journals.filter(j => !selectedEntries.includes(j.id))
    }));
    setSelectedEntries([]);
  };

  // --- Setting functions ---
  const handleAddJournal = () => {
    const defaultName = `Новый дневник ${customJournals.length + 1}`;
    const newId = uuidv4();
    setState(prev => ({
      ...prev,
      settings: {
        ...prev.settings,
        customJournals: [...customJournals, { id: newId, name: defaultName }]
      }
    }));
  };

  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedId(id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    if (!draggedId || draggedId === targetId) return;

    // Real-time hover reordering for better UX
    const list = [...customJournals];
    const draggedIndex = list.findIndex(j => j.id === draggedId);
    const targetIndex = list.findIndex(j => j.id === targetId);

    if (draggedIndex === -1 || targetIndex === -1) return;

    const [draggedItem] = list.splice(draggedIndex, 1);
    list.splice(targetIndex, 0, draggedItem);

    setState(prev => ({
      ...prev,
      settings: {
        ...prev.settings,
        customJournals: list
      }
    }));
  };

  const handleDragEnd = () => {
    setDraggedId(null);
  };

  const handleAnalyze = async () => {
    if (selectedEntries.length === 0) return;
    
    setIsAnalyzing(true);
    setAiResponse('');
    
    const entriesContent = allEntries
      .filter(e => selectedEntries.includes(e.id))
      .map(e => `[${e.date} (${customJournals.find(j => j.id === e.type)?.name || 'Неизвестно'})]: ${e.content}`)
      .join('\n\n');

    const promptText = `${aiPrompt}\n\nМои записи:\n${entriesContent}`;

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          promptText,
          model: 'gemini-2.0-flash'
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Server error: ${response.status}`);
      }

      const data = await response.json();
      setAiResponse(data.text || 'Нет ответа.');
    } catch (e: any) {
      setAiResponse('Ошибка при запросе к нейросети: ' + e.message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleRenameJournal = (id: string, newName: string) => {
    setState(prev => ({
      ...prev,
      settings: {
        ...prev.settings,
        customJournals: customJournals.map(j => j.id === id ? { ...j, name: newName } : j)
      }
    }));
  };

  const handleDeleteJournal = (id: string) => {
    if (customJournals.length <= 1) return alert('Должен остаться хотя бы один дневник.');
    if (!window.confirm('Удалить дневник? (записи останутся в базе, но не будут отображаться)')) return;
    setState(prev => ({
      ...prev,
      settings: {
        ...prev.settings,
        customJournals: customJournals.filter(j => j.id !== id)
      }
    }));
  };

  const currentJournalInfo = activeType === 'all' ? { name: 'Все записи', id: 'all' } : customJournals.find(j => j.id === activeType) || { name: 'Неизвестный', id: 'unknown' };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in pb-12">
      <header className="border-b border-white/10 pb-4">
        <h1 className="text-xs font-mono uppercase tracking-[0.3em] text-primary mb-1">Introspection Protocol</h1>
        <h2 className="text-3xl font-light tracking-tight">ДНЕВНИКИ И <span className="font-medium">ЗАМЕТКИ</span></h2>
      </header>

      {/* Tabs / Management Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-4">
        <div className="flex gap-4 overflow-x-auto flex-1 pb-2 md:pb-0 scrollbar-hide">
          <button
            onClick={() => {
              setActiveType('all');
              setSelectedEntries([]);
            }}
            className={cn("px-4 py-2 font-mono text-xs uppercase transition-colors border-b-2 whitespace-nowrap", activeType === 'all' ? "border-primary text-primary font-bold tracking-widest" : "border-transparent text-white/40 hover:text-white/80 tracking-widest")}
          >
            Все записи
          </button>
          {customJournals.map(type => (
            <button
              key={type.id}
              onClick={() => {
                setActiveType(type.id);
                setSelectedEntries([]);
              }}
              className={cn("px-4 py-2 font-mono text-xs uppercase transition-colors border-b-2 whitespace-nowrap", activeType === type.id ? "border-primary text-primary font-bold tracking-widest" : "border-transparent text-white/40 hover:text-white/80 tracking-widest")}
            >
              {type.name}
            </button>
          ))}
        </div>
        <button 
          onClick={() => setIsEditMode(!isEditMode)}
          className={cn(
            "flex items-center gap-2 px-3 py-1.5 rounded transition-colors text-xs font-mono uppercase tracking-widest whitespace-nowrap self-start md:self-auto",
            isEditMode ? "bg-primary text-black font-bold" : "bg-white/5 text-white/50 hover:bg-white/10"
          )}
        >
          {isEditMode ? <><CheckSquare size={14}/> Готово</> : <><Settings2 size={14}/> Настроить вкладки</>}
        </button>
      </div>

      {isEditMode && (
        <div className="p-6 bg-[#1a1a1a] border border-white/10 rounded-xl space-y-4">
           <div className="flex justify-between items-end mb-4">
              <div>
                 <h3 className="text-sm font-bold uppercase tracking-widest text-[#e0e0e0] mb-1">Управление дневниками</h3>
                 <p className="text-xs text-white/40">Добавляй, переименовывай и меняй порядок.</p>
              </div>
              <button 
                onClick={handleAddJournal}
                className="bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded flex items-center gap-2 text-xs font-mono uppercase transition-colors"
                >
                <Plus size={14} /> Добавить дневник
              </button>
           </div>
           
           <div className="space-y-2">
             {customJournals.map((j) => (
               <div 
                 key={j.id} 
                 draggable
                 onDragStart={(e) => handleDragStart(e, j.id)}
                 onDragOver={(e) => handleDragOver(e, j.id)}
                 onDragEnd={handleDragEnd}
                 className={cn(
                   "flex items-center gap-3 bg-[#121212] p-2 pr-4 rounded border group transition-all",
                   draggedId === j.id ? "opacity-30 border-primary/50" : "border-white/5 opacity-100 hover:border-white/20"
                 )}
               >
                  <div className="text-white/20 px-2 cursor-grab active:cursor-grabbing hover:text-white/60 transition-colors">
                    <GripVertical size={16} />
                  </div>
                  <input 
                    value={j.name} 
                    onChange={e => handleRenameJournal(j.id, e.target.value)}
                    className="flex-1 bg-transparent text-sm font-mono text-[#e0e0e0] focus:outline-none border-b border-transparent focus:border-white/30 px-2 py-1"
                  />
                  <button 
                    onClick={() => handleDeleteJournal(j.id)}
                    className="text-white/30 hover:text-red-400 p-2 opacity-0 group-hover:opacity-100 transition-all font-mono"
                  >
                    <Trash2 size={14}/>
                  </button>
               </div>
             ))}
           </div>
        </div>
      )}

      {/* Write Area */}
      {!isEditMode && activeType && activeType !== 'all' && (
        <div className="bg-[#121212] border border-white/10 rounded-2xl p-6 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-[0.03] pointer-events-none text-white">
            <Book size={120} />
          </div>
          
          <div className="relative z-10 mb-6">
            <h3 className="font-medium text-[#e0e0e0] flex items-center gap-2 mb-2 text-lg">
              <Book size={18} className="text-primary" />
              {currentJournalInfo.name}
            </h3>
            
            {activeType === 'morningPages' ? (
              <p className="text-xs text-white/50 leading-relaxed max-w-2xl bg-white/5 p-3 rounded mt-2 border border-white/5">
                <strong className="text-white/80">Утренние страницы</strong> — это метод освобождения разума. Пиши 30 минут без остановки всё, что приходит в голову. Это снижает тревожность, разгоняет креативность и помогает настроиться на день. Не перечитывай сразу, просто выписывай поток сознания.
              </p>
            ) : activeType === 'gratitude' ? (
              <p className="text-xs text-white/50 leading-relaxed max-w-2xl bg-white/5 p-3 rounded mt-2 border border-white/5">
                <strong className="text-white/80">Дневник благодарности</strong> — фокус на позитивных аспектах. Запиши 3-5 вещей, за которые ты благодарен сегодня. Это тренирует мозг замечать хорошее, улучшает настроение и формирует устойчивую психику.
              </p>
            ) : activeType === 'ideas' ? (
               <p className="text-xs text-white/50 leading-relaxed max-w-2xl bg-white/5 p-3 rounded mt-2 border border-white/5">
                <strong className="text-white/80">Банк Идей</strong> — склад инсайтов, гипотез и быстрых мыслей. Записывай любую идею без оценки, потом отберешь самое стоящее. Главное — зафиксировать.
              </p>
            ) : (
              <p className="text-xs text-white/50 leading-relaxed max-w-2xl bg-white/5 p-3 rounded mt-2 border border-white/5">
                 Свободный формат ведения записей. Выплесни мысли на бумагу. Никаких рамок и ограничений. Разгрузи голову.
              </p>
            )}
          </div>

          <div className="relative z-10 space-y-4">
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Начни писать здесь..."
              className="w-full h-48 bg-[#0a0a0a] border border-white/10 rounded-xl p-4 text-[#e0e0e0] text-sm resize-none focus:outline-none focus:border-primary/50 transition-colors placeholder:text-white/20 font-mono leading-relaxed"
            />
            <div className="flex justify-end">
              <button
                onClick={handleSave}
                disabled={!content.trim()}
                className="px-6 py-3 bg-white text-black font-bold uppercase tracking-tighter text-xs rounded hover:bg-gray-200 transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                Сохранить запись
              </button>
            </div>
          </div>
        </div>
      )}

      {/* History */}
      {!isEditMode && allEntries.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <h4 className="text-[10px] uppercase font-mono tracking-widest text-white/40">История записей</h4>
            
            {(selectedEntries.length > 0 || allEntries.length > 0) && (
              <div className="flex flex-wrap items-center gap-2">
                <button 
                  onClick={toggleAll}
                  className="px-3 py-2 md:py-1 bg-[#1a1a1a] border border-white/10 rounded text-[10px] uppercase font-mono text-white/60 hover:text-white flex-1 md:flex-none text-center"
                >
                  {selectedEntries.length === allEntries.length ? 'Снять выделение' : 'Выделить всё'}
                </button>

                {selectedEntries.length > 0 && (
                  <>
                    <button 
                      onClick={() => setShowAiPanel(!showAiPanel)}
                      className={cn(
                        "px-3 py-2 md:py-1 border rounded text-[10px] uppercase font-mono flex items-center justify-center gap-1 flex-1 md:flex-none transition-colors",
                        showAiPanel ? "bg-primary text-black border-primary" : "bg-primary/10 border-primary/20 text-primary hover:bg-primary/20"
                      )}
                      title="ИИ Анализ"
                    >
                       <BrainCircuit size={12} /> Анализ ИИ
                    </button>
                    <button 
                      onClick={() => handleDownloadSelected('txt')}
                      className="px-3 py-2 md:py-1 bg-white/10 border border-white/10 rounded text-[10px] uppercase font-mono text-white hover:bg-white/20 flex items-center justify-center gap-1 flex-1 md:flex-none"
                      title="Скачать в формате .txt"
                    >
                      <Download size={12} /> в .txt ({selectedEntries.length})
                    </button>
                    <button 
                      onClick={() => handleDownloadSelected('doc')}
                      className="px-3 py-2 md:py-1 bg-white/10 border border-white/10 rounded text-[10px] uppercase font-mono text-white hover:bg-white/20 flex items-center justify-center gap-1 flex-1 md:flex-none"
                      title="Скачать в формате Word"
                    >
                      <Download size={12} /> в Word
                    </button>
                    <button 
                      onClick={handleCopySelected}
                      className="px-3 py-2 md:py-1 bg-white/10 border border-white/10 rounded text-[10px] uppercase font-mono text-white hover:bg-white/20 flex items-center justify-center gap-1 flex-1 md:flex-none"
                      title="Скопировать"
                    >
                      <Copy size={12} /> Скопировать
                    </button>
                    <button 
                      onClick={deleteSelected}
                      className="px-3 py-2 md:py-1 bg-red-500/10 border border-red-500/20 rounded text-[10px] uppercase font-mono text-red-500 hover:bg-red-500/20 flex items-center justify-center gap-1 flex-1 md:flex-none"
                    >
                      <Trash2 size={12} /> Удалить
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          <AnimatePresence>
             {showAiPanel && selectedEntries.length > 0 && (
                <motion.div 
                   initial={{ height: 0, opacity: 0 }}
                   animate={{ height: 'auto', opacity: 1 }}
                   exit={{ height: 0, opacity: 0 }}
                   className="overflow-hidden"
                >
                   <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 md:p-6 mb-4 mt-2">
                       <h3 className="text-sm font-bold uppercase tracking-widest text-[#e0e0e0] flex items-center gap-2 mb-4">
                          <Sparkles size={16} className="text-primary" />
                          Нейросетевой анализ ({selectedEntries.length} записей)
                       </h3>
                       <div className="flex gap-4 mb-4 flex-col md:flex-row">
                          <input 
                             type="text" 
                             value={aiPrompt}
                             onChange={e => setAiPrompt(e.target.value)}
                             className="flex-1 bg-[#121212] border border-white/10 rounded p-3 text-sm focus:outline-none focus:border-primary/50 text-[#e0e0e0]"
                             placeholder="Задай вопрос нейросети..."
                          />
                          <button 
                             onClick={handleAnalyze}
                             disabled={isAnalyzing}
                             className="px-6 py-3 bg-primary text-black font-bold uppercase text-xs rounded hover:bg-primary/80 transition-colors disabled:opacity-50 flex items-center gap-2 shrink-0 justify-center"
                          >
                             {isAnalyzing ? <div className="w-4 h-4 rounded-full border-2 border-black/20 border-t-black animate-spin" /> : <BrainCircuit size={16} />}
                             {isAnalyzing ? 'Анализ...' : 'Анализировать'}
                          </button>
                       </div>
                       
                       {aiResponse && (
                          <div className="bg-[#0a0a0a] border border-white/10 rounded p-4 text-sm mt-4 text-[#e0e0e0] opacity-90 leading-relaxed font-sans overflow-x-auto my-content-markdown">
                            <div className="markdown-body">
                              <Markdown>{aiResponse}</Markdown>
                            </div>
                          </div>
                       )}
                   </div>
                </motion.div>
             )}
          </AnimatePresence>

          <div className="space-y-4">
            {allEntries.map(entry => {
              const isSelected = selectedEntries.includes(entry.id);
              return (
                <div 
                  key={entry.id} 
                  className={cn(
                    "p-4 border rounded-xl text-sm font-mono whitespace-pre-wrap transition-colors cursor-pointer flex gap-4",
                    isSelected ? "bg-primary/10 border-primary/30 text-white" : "bg-[#1a1a1a] border-white/5 text-[#e0e0e0] hover:border-white/20"
                  )}
                  onClick={() => toggleSelection(entry.id)}
                >
                  <div className="mt-1">
                    {isSelected ? <CheckSquare size={16} className="text-primary" /> : <Square size={16} className="text-white/30" />}
                  </div>
                  <div className="flex-1">
                    <div className="text-[10px] text-white/40 mb-2 flex items-center justify-between">
                      {entry.date}
                      {activeType === 'all' && (
                        <span className="bg-white/5 border border-white/10 px-2 py-0.5 rounded text-[9px] uppercase tracking-widest text-primary/70">
                          {customJournals.find(j => j.id === entry.type)?.name || 'Неизвестно'}
                        </span>
                      )}
                    </div>
                    <div className="leading-relaxed">{entry.content}</div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  );
}
