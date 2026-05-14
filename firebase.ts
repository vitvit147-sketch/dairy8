import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Shield } from 'lucide-react';
import { auth } from '../lib/firebase';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';

export function Onboarding({ onComplete }: { onComplete: (name: string, user?: any) => void }) {
  const [name, setName] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      onComplete(name.trim());
    }
  };

  const handleGoogleLogin = async () => {
    try {
      setIsLoggingIn(true);
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      onComplete(result.user.displayName || 'Архитектор', result.user);
    } catch (error) {
      console.error(error);
      alert('Ошибка авторизации');
      setIsLoggingIn(false);
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-[#050505] z-50 text-[#e0e0e0] p-6 selection:bg-primary/30">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute w-[800px] h-[800px] bg-primary/5 blur-[120px] rounded-full top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"></div>
      </div>
      
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-[#121212] border border-white/10 p-8 rounded-2xl shadow-2xl relative z-10"
      >
        <div className="flex justify-center mb-8">
          <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center text-black shadow-[0_0_30px_var(--theme-primary-dim)]">
            <Shield size={32} />
          </div>
        </div>
        
        <h1 className="text-2xl font-light tracking-tight text-center mb-2">Добро пожаловать в Систему</h1>
        <p className="text-sm text-center text-white/50 mb-8 max-w-sm mx-auto">
          Процесс восстановления субъектности начинается с идентификации. Можешь войти через Google, чтобы сохранения автоматически переносились на другие устройства.
        </p>

        <form onSubmit={handleSubmit} className="space-y-6">
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={isLoggingIn}
            className="w-full py-3 border border-white/20 bg-[#1a1a1a] hover:bg-white hover:text-black font-bold text-xs uppercase tracking-tighter text-[#e0e0e0] transition-colors rounded flex items-center justify-center gap-2"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/><path d="M1 1h22v22H1z" fill="none"/></svg>
            {isLoggingIn ? "ВХОД..." : "Войти через Google"}
          </button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-white/10"></div>
            </div>
            <div className="relative flex justify-center text-[10px] uppercase font-mono tracking-widest">
              <span className="bg-[#121212] px-2 text-white/30">ИЛИ ЛОКАЛЬНО</span>
            </div>
          </div>

          <div>
            <label className="text-[10px] font-mono uppercase tracking-widest text-white/40 block mb-2">Имя / Позывной</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Архитектор"
              className="w-full bg-[#0a0a0a] border border-white/10 rounded-lg px-4 py-3 text-[#e0e0e0] placeholder:text-white/20 focus:outline-none focus:border-primary/50 transition-colors font-mono"
            />
          </div>
          
          <button
            type="submit"
            disabled={!name.trim()}
            className="w-full py-3 bg-white text-black font-bold uppercase tracking-tighter text-xs rounded hover:bg-primary transition-colors disabled:opacity-50 disabled:hover:bg-white flex items-center justify-center"
          >
            Продолжить без синхронизации
          </button>
        </form>
      </motion.div>
    </div>
  );
}
