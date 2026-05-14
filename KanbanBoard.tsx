import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Target, Settings2, Music } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

function MatrixRain({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = canvas.width = window.innerWidth;
    let height = canvas.height = window.innerHeight;

    const columns = Math.floor(width / 20);
    const drops: number[] = [];
    for (let i = 0; i < columns; i++) {
        drops[i] = 1;
    }

    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%-+<>'.split('');

    let animationFrameId: number;

    const draw = () => {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
      ctx.fillRect(0, 0, width, height);

      const colorStr = getComputedStyle(document.documentElement).getPropertyValue('--theme-primary').trim();
      ctx.fillStyle = colorStr || '#ec4899';
      ctx.font = '15px monospace';

      for (let i = 0; i < drops.length; i++) {
        const text = chars[Math.floor(Math.random() * chars.length)];
        ctx.fillText(text, i * 20, drops[i] * 20);

        if (drops[i] * 20 > height && Math.random() > 0.975) {
          drops[i] = 0;
        }
        drops[i]++;
      }
      animationFrameId = requestAnimationFrame(draw);
    };

    draw();

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className={cn(
        "fixed inset-0 pointer-events-none z-0 transition-opacity duration-1000",
        active ? "opacity-30" : "opacity-0"
      )}
    />
  );
}

export function FocusArea({ onComplete }: { onComplete: () => void }) {
  const [workDuration, setWorkDuration] = useState(25);
  const [breakDuration, setBreakDuration] = useState(5);
  
  const [timeLeft, setTimeLeft] = useState(workDuration * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [mode, setMode] = useState<'work' | 'break'>('work');
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    if (isRunning && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isRunning) {
      setIsRunning(false);
      if (mode === 'work') {
        const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
        audio.play().catch(() => {});
        onComplete();
        setMode('break');
        setTimeLeft(breakDuration * 60);
      } else {
        setMode('work');
        setTimeLeft(workDuration * 60);
      }
    }
    return () => clearInterval(interval);
  }, [isRunning, timeLeft, mode, onComplete, workDuration, breakDuration]);

  const toggleTimer = () => setIsRunning(!isRunning);
  const resetTimer = () => {
    setIsRunning(false);
    setTimeLeft(mode === 'work' ? workDuration * 60 : breakDuration * 60);
  };
  
  const handleDurationChange = (type: 'work' | 'break', value: number) => {
    if (type === 'work') {
      setWorkDuration(value);
      if (mode === 'work' && !isRunning) setTimeLeft(value * 60);
    } else {
      setBreakDuration(value);
      if (mode === 'break' && !isRunning) setTimeLeft(value * 60);
    }
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const maxTime = mode === 'work' ? workDuration * 60 : breakDuration * 60;
  const progress = ((maxTime - timeLeft) / maxTime) * 100;

  return (
    <>
      <MatrixRain active={isRunning} />
      <div className="flex flex-col items-center justify-center p-8 bg-gradient-to-b from-[#1a1a1a] to-[#0a0a0a] border border-white/10 rounded-2xl w-full max-w-md mx-auto relative z-10 overflow-hidden shadow-2xl">
        <div className="absolute w-64 h-64 bg-primary/10 blur-[100px] -top-20"></div>
      
      <div className="flex w-full items-center justify-between mb-8 relative z-10">
        <div className="flex items-center gap-2 text-primary font-mono tracking-widest uppercase text-[10px]">
          <Target size={18} />
          {mode === 'work' ? 'Плотный ворк' : 'Восстановление'}
        </div>
        {!isRunning && (
          <button 
            onClick={() => setShowSettings(!showSettings)}
            className="text-white/40 hover:text-white transition-colors"
          >
            <Settings2 size={18} />
          </button>
        )}
      </div>

      <AnimatePresence>
        {showSettings && !isRunning && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="w-full mb-8 relative z-10 overflow-hidden"
          >
            <div className="p-4 bg-[#121212] border border-white/10 rounded-xl space-y-4">
              <div>
                <label className="text-[10px] font-mono tracking-widest uppercase text-white/50 mb-2 block">Время работы (мин)</label>
                <div className="flex gap-2">
                  {[15, 25, 45, 60].map(val => (
                    <button
                      key={val}
                      onClick={() => handleDurationChange('work', val)}
                      className={cn("flex-1 py-1 rounded text-xs font-mono transition-colors border", workDuration === val ? "bg-primary border-primary text-black" : "bg-[#1a1a1a] border-white/5 text-white/50 hover:bg-white/5")}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-[10px] font-mono tracking-widest uppercase text-white/50 mb-2 block">Время отдыха (мин)</label>
                <div className="flex gap-2">
                  {[5, 10, 15, 20].map(val => (
                    <button
                      key={val}
                      onClick={() => handleDurationChange('break', val)}
                      className={cn("flex-1 py-1 rounded text-xs font-mono transition-colors border", breakDuration === val ? "bg-blue-600 border-blue-500 text-white" : "bg-[#1a1a1a] border-white/5 text-white/50 hover:bg-white/5")}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative flex items-center justify-center mb-8 z-10">
        <svg className="w-64 h-64 transform -rotate-90">
          <circle cx="128" cy="128" r="120" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-white/5" />
          <motion.circle
            cx="128"
            cy="128"
            r="120"
            stroke="currentColor"
            strokeWidth="8"
            fill="transparent"
            strokeDasharray={2 * Math.PI * 120}
            strokeDashoffset={2 * Math.PI * 120 - (progress / 100) * 2 * Math.PI * 120}
            className={cn("transition-all duration-1000 linear", mode === 'work' ? "text-primary" : "text-blue-500")}
          />
        </svg>
        <div className="absolute flex flex-col items-center">
          <span className="text-6xl font-light tracking-tighter text-[#e0e0e0]">
            {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-4 relative z-10">
        <button
          onClick={toggleTimer}
          className={cn(
            "w-20 h-20 rounded border transition-colors flex items-center justify-center",
            isRunning ? "bg-[#1a1a1a] border-white/10 text-[#e0e0e0] hover:bg-[#222]" : "bg-primary border-primary text-black hover:bg-primary shadow-[0_0_20px_var(--theme-primary-dim)]"
          )}
        >
          {isRunning ? <Pause size={28} /> : <Play size={28} className="translate-x-0.5" />}
        </button>
        <button
          onClick={resetTimer}
          className="w-16 h-16 rounded border border-white/10 bg-[#121212] text-white/50 hover:bg-[#1a1a1a] hover:text-[#e0e0e0] flex items-center justify-center transition-colors"
        >
          <RotateCcw size={20} />
        </button>
      </div>
      
      <p className="mt-8 text-center text-sm text-white/50 max-w-xs relative z-10">
        {mode === 'work' 
          ? 'Отключи уведомления. Закрой соцсети. Субъектность начинается с управления вниманием.'
          : 'Отойди от экрана. Вытяни спину. Дай мозгу переварить информацию.'}
      </p>

      <div className="mt-8 w-full relative z-10 border border-white/10 rounded overflow-hidden bg-[#050505]">
        <div className="flex items-center gap-2 p-2 bg-[#121212] border-b border-white/5">
          <Music size={14} className="text-white/40" />
          <span className="text-[10px] font-mono tracking-widest text-white/40 uppercase">Lo-Fi Player</span>
        </div>
        <iframe 
          width="100%" 
          height="120" 
          src="https://www.youtube.com/embed/jfKfPfyJRdk?autoplay=0" 
          title="Lo-Fi Radio" 
          style={{ border: 'none' }}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
          allowFullScreen
        ></iframe>
      </div>
    </div>
    </>
  );
}
