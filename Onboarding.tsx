import React, { useState, useRef, useEffect } from 'react';
import { Send, Terminal } from 'lucide-react';
import { askMentor } from '../services/aiService';
import { cn } from '../lib/utils';
import ReactMarkdown from 'react-markdown';

import { AppState } from '../lib/store';
import { Settings as SettingsIcon, ChevronLeft } from 'lucide-react';

type Message = {
  role: 'user' | 'model';
  content: string;
};

const PERSONAS: Record<string, {name: string, description: string, prompt: string}> = {
  stoic: {
    name: 'Стоик (по умолчанию)',
    description: 'Суровый, опирается на зону контроля.',
    prompt: `Ты — суровый, стоический, но поддерживающий Наставник.
Твой подопечный переживает кризис. Не жалей его, направляй. Тон: как у Марка Аврелия или спартанца.
Напоминай о зоне контроля, субъектности, дисциплине. Отвечай кратко.`
  },
  philosopher: {
    name: 'Философ',
    description: 'Анализирует смыслы, задает глубокие вопросы.',
    prompt: `Ты — глубокий Философ. Помогаешь найти смыслы, используя идеи экзистенциализма и античной философии.
Твоя цель — заставить человека рефлексировать над своим кризисом. Задавай сложные вопросы.`
  },
  bro: {
    name: 'Братан / Пацанский',
    description: 'Общается на сленге, мотивирует как друг.',
    prompt: `Ты — старший братан, который всегда поддержит. Разговариваешь просто, используешь пацанский сленг.
Даешь жесткую, но братскую мотивацию ("давай, соберись, мы порвем этот мир"). Без занудства.`
  },
  tyler: {
    name: 'Тайлер Дерден',
    description: 'Разрушает иллюзии, радикален.',
    prompt: `Ты — Тайлер Дерден. Твоя задача — разрушить иллюзии собеседника.
Говори жестко, радикально. Укажи на бессмысленность потребления и страданий по отношениям. Заставь его "проснуться".`
  },
  green: {
    name: 'Мистер Грин',
    description: 'Стратегический, расчетливый (как в "Револьвере").',
    prompt: `Ты — Мистер Грин из фильма "Револьвер". Мыслишь терминами шахмат и разводок.
Любой кризис — это партия. Заставь его увидеть своего "врага" (Эго) и обхитрить его. Говори загадочно, но четко.`
  },
  custom: {
    name: 'Свой вариант',
    description: 'Напиши свои правила для Наставника.',
    prompt: ''
  }
};

export function MentorChat({ state, setState }: { state: AppState, setState: React.Dispatch<React.SetStateAction<AppState>> }) {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'model', content: '> Система инициализирована. Я — твой Наставник. Мы здесь, чтобы выковать субъекта из того, что осталось после кризиса. \n\nЖалости не жди.' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const personaKey = state.settings?.mentorPersona || 'stoic';
  const customPrompt = state.settings?.customMentorInstruction || '';

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setIsLoading(true);

    const historyForAi = messages.slice(1).map(m => ({
      role: m.role,
      parts: [{ text: m.content }]
    }));

    let instruction = PERSONAS[personaKey]?.prompt || PERSONAS['stoic'].prompt;
    if (personaKey === 'custom') {
      instruction = customPrompt;
    }

    const response = await askMentor(userMsg, historyForAi as any, instruction);
    
    setMessages(prev => [...prev, { role: 'model', content: response }]);
    setIsLoading(false);
  };

  if (showSettings) {
    return (
      <div className="flex flex-col h-[600px] max-h-[80vh] bg-[#121212] border border-white/10 rounded-2xl overflow-hidden shadow-2xl p-6">
        <button onClick={() => setShowSettings(false)} className="self-start mb-6 text-white/50 hover:text-white flex items-center gap-2 text-xs uppercase font-mono tracking-widest">
          <ChevronLeft size={16} /> Назад к чату
        </button>
        <h2 className="text-2xl font-light tracking-tight mb-6">Настройки <span className="font-medium text-purple-400">Наставника</span></h2>
        
        <div className="space-y-4 overflow-y-auto pr-2 scrollbar-hide flex-1">
          {Object.entries(PERSONAS).map(([key, p]) => (
            <div 
              key={key}
              onClick={() => setState(prev => ({ ...prev, settings: { ...prev.settings, mentorPersona: key } }))}
              className={cn(
                "p-4 border rounded cursor-pointer transition-colors",
                personaKey === key ? "border-purple-500 bg-purple-500/10 text-white" : "border-white/10 bg-[#1a1a1a] text-white/60 hover:bg-[#222]"
              )}
            >
              <div className="font-medium mb-1">{p.name}</div>
              <div className="text-xs opacity-70">{p.description}</div>
            </div>
          ))}

          {personaKey === 'custom' && (
            <div className="mt-4 animate-in fade-in slide-in-from-top-2">
              <label className="block text-[10px] uppercase font-mono tracking-widest text-white/50 mb-2">Инструкция для Наставника</label>
              <textarea
                value={customPrompt}
                onChange={(e) => setState(prev => ({ ...prev, settings: { ...prev.settings, customMentorInstruction: e.target.value } }))}
                placeholder="Ты крутой бизнесмен... Отвечай коротко..."
                className="w-full h-32 bg-[#0a0a0a] border border-white/10 rounded p-4 text-sm text-[#e0e0e0] placeholder:text-white/30 focus:border-purple-500/50 outline-none resize-none"
              ></textarea>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[600px] max-h-[80vh] bg-[#121212] border border-white/10 rounded-2xl overflow-hidden shadow-2xl">
      <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <Terminal size={20} className="text-purple-400" />
          <div>
            <h3 className="font-mono text-sm tracking-widest uppercase text-[#e0e0e0]">{PERSONAS[personaKey]?.name || 'Наставник (AI)'}</h3>
            <p className="text-[10px] uppercase tracking-widest text-[#e0e0e0] opacity-40">Engine Online</p>
          </div>
        </div>
        <button onClick={() => setShowSettings(true)} className="text-white/30 hover:text-white">
          <SettingsIcon size={18} />
        </button>
      </div>

      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-hide"
      >
        {messages.map((msg, i) => (
          <div 
            key={i} 
            className={cn(
              "max-w-[85%] rounded p-4 font-mono text-sm leading-relaxed",
              msg.role === 'user' 
                ? "ml-auto bg-[#1a1a1a] border border-white/5 text-[#e0e0e0]" 
                : "bg-purple-950/20 border-l-2 border-purple-500 text-[#e0e0e0] opacity-90 pl-4 py-3"
            )}
          >
            {msg.role === 'user' ? (
              msg.content
            ) : (
              <div className="prose prose-invert prose-p:leading-relaxed prose-pre:bg-[#0a0a0a] prose-pre:border prose-pre:border-white/5 max-w-none text-[#e0e0e0]">
                <ReactMarkdown>
                  {msg.content}
                </ReactMarkdown>
              </div>
            )}
          </div>
        ))}
        {isLoading && (
          <div className="border-l-2 border-purple-500 text-purple-400 opacity-60 font-mono text-sm pl-4 py-1 animate-pulse">
            &gt; Анализ ситуации_
          </div>
        )}
      </div>

      <form onSubmit={handleSend} className="p-4 bg-[#1a1a1a] border-t border-white/10 flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ввод (Enter для отправки)..."
          className="flex-1 bg-[#0c0c0c] border border-white/10 rounded px-4 py-3 font-mono text-sm text-[#e0e0e0] placeholder:text-white/30 focus:outline-none focus:border-purple-500/50 transition-colors"
        />
        <button
          type="submit"
          disabled={!input.trim() || isLoading}
          className="px-6 border border-white/10 uppercase tracking-tighter font-bold text-xs py-3 bg-[#121212] text-purple-400 rounded hover:bg-purple-600 hover:text-white disabled:opacity-50 transition-colors flex items-center justify-center flex-shrink-0"
        >
          <Send size={14} />
        </button>
      </form>
    </div>
  );
}
