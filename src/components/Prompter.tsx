import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ArrowLeft, Play, Pause, RotateCcw, Settings2 } from 'lucide-react';
import { Script, Preferences } from '../types';
import { SPEED_MAP } from '../constants';
import { motion, AnimatePresence } from 'motion/react';

interface PrompterProps {
  script: Script;
  prefs: Preferences;
  onUpdatePrefs: (prefs: Preferences) => void;
  onExit: () => void;
}

type PrompterState = 'READY' | 'COUNTDOWN' | 'SCROLLING' | 'PAUSED';

export default function Prompter({ script, prefs, onUpdatePrefs, onExit }: PrompterProps) {
  const [state, setState] = useState<PrompterState>('READY');
  const [countdown, setCountdown] = useState(3);
  const [scrollPos, setScrollPos] = useState(0);
  const [showSettings, setShowSettings] = useState(true);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef<number>(null);
  const lastTimeRef = useRef<number>(null);

  // Reset scroll when script changes or entering ready state
  useEffect(() => {
    if (state === 'READY') {
      setScrollPos(0);
      if (containerRef.current) containerRef.current.scrollTop = 0;
    }
  }, [state]);

  const animate = useCallback((time: number) => {
    if (lastTimeRef.current !== undefined) {
      const deltaTime = (time - lastTimeRef.current) / 1000;
      const speedPxPerSec = SPEED_MAP[prefs.speed];
      
      setScrollPos(prev => {
        const next = prev + speedPxPerSec * deltaTime;
        if (containerRef.current) {
          containerRef.current.scrollTop = next;
          
          // Check if reached end
          const maxScroll = containerRef.current.scrollHeight - containerRef.current.clientHeight;
          if (next >= maxScroll) {
            setState('PAUSED');
            return maxScroll;
          }
        }
        return next;
      });
    }
    lastTimeRef.current = time;
    requestRef.current = requestAnimationFrame(animate);
  }, [prefs.speed]);

  useEffect(() => {
    if (state === 'SCROLLING') {
      lastTimeRef.current = performance.now();
      requestRef.current = requestAnimationFrame(animate);
    } else {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    }
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [state, animate]);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (state === 'COUNTDOWN') {
      if (countdown > 0) {
        timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      } else {
        setState('SCROLLING');
        setShowSettings(false);
      }
    }
    return () => clearTimeout(timer);
  }, [state, countdown]);

  const handleScreenClick = () => {
    if (state === 'READY') {
      setCountdown(3);
      setState('COUNTDOWN');
    } else if (state === 'COUNTDOWN') {
      setState('READY');
    } else if (state === 'SCROLLING') {
      setState('PAUSED');
    } else if (state === 'PAUSED') {
      setState('SCROLLING');
    }
  };

  const handleDoubleClick = () => {
    setState('READY');
    setShowSettings(true);
  };

  return (
    <div className="fixed inset-0 bg-black text-white overflow-hidden flex flex-col font-sans select-none">
      {/* Top Bar */}
      <AnimatePresence>
        {(state === 'READY' || state === 'PAUSED' || showSettings) && (
          <motion.header 
            initial={{ y: -100 }}
            animate={{ y: 0 }}
            exit={{ y: -100 }}
            className="absolute top-0 left-0 right-0 z-50 bg-black/80 backdrop-blur-md border-b border-white/5 px-4 py-6"
          >
            <div className="max-w-4xl mx-auto flex flex-col gap-6">
              <div className="flex justify-between items-center">
                <button onClick={onExit} className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors">
                  <ArrowLeft size={20} />
                  <span>退出</span>
                </button>
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => setShowSettings(!showSettings)}
                    className={`p-2 rounded-full transition-colors ${showSettings ? 'bg-white text-black' : 'text-zinc-400 hover:bg-white/10'}`}
                  >
                    <Settings2 size={20} />
                  </button>
                </div>
              </div>

              {showSettings && (
                <div className="flex flex-col gap-8 py-2">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-3">
                      <div className="flex justify-between text-xs uppercase tracking-widest text-zinc-500 font-bold">
                        <span>字号</span>
                        <span>{prefs.fontSize}px</span>
                      </div>
                      <input 
                        type="range" min="24" max="120" step="2"
                        value={prefs.fontSize}
                        onChange={(e) => onUpdatePrefs({ ...prefs, fontSize: parseInt(e.target.value) })}
                        className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-white"
                      />
                    </div>
                    <div className="space-y-3">
                      <div className="flex justify-between text-xs uppercase tracking-widest text-zinc-500 font-bold">
                        <span>速度</span>
                        <span>{prefs.speed} 档</span>
                      </div>
                      <input 
                        type="range" min="1" max="10" step="1"
                        value={prefs.speed}
                        onChange={(e) => onUpdatePrefs({ ...prefs, speed: parseInt(e.target.value) })}
                        className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-white"
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="text-xs uppercase tracking-widest text-zinc-500 font-bold">参考线样式</div>
                    <div className="flex gap-2">
                      {(['SOLID', 'GRADIENT', 'DASHED'] as const).map((style) => (
                        <button
                          key={style}
                          onClick={() => onUpdatePrefs({ ...prefs, lineStyle: style })}
                          className={`flex-1 py-2 px-4 rounded-lg text-xs font-bold transition-colors border ${
                            prefs.lineStyle === style 
                              ? 'bg-white text-black border-white' 
                              : 'bg-zinc-900 text-zinc-400 border-white/10 hover:border-white/30'
                          }`}
                        >
                          {style === 'SOLID' && '经典实线'}
                          {style === 'GRADIENT' && '现代渐变'}
                          {style === 'DASHED' && '科技虚线'}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.header>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div 
        ref={containerRef}
        onClick={handleScreenClick}
        onDoubleClick={handleDoubleClick}
        className="flex-1 overflow-y-auto no-scrollbar relative pt-[40vh] pb-[60vh] px-8 md:px-20"
      >
        <div 
          ref={contentRef}
          style={{ fontSize: `${prefs.fontSize}px` }}
          className="max-w-5xl mx-auto font-bold leading-[1.4] whitespace-pre-wrap text-center"
        >
          {script.content}
        </div>
      </div>

      {/* Focus Line */}
      <div className="absolute top-1/3 left-0 right-0 pointer-events-none z-10 flex items-center">
        {prefs.lineStyle === 'SOLID' && (
          <div className="w-full h-0.5 bg-white shadow-[0_0_10px_rgba(255,255,255,0.5)]" />
        )}
        {prefs.lineStyle === 'GRADIENT' && (
          <div className="w-full h-1 bg-gradient-to-r from-transparent via-white to-transparent" />
        )}
        {prefs.lineStyle === 'DASHED' && (
          <div className="w-full h-0.5 border-t-2 border-dashed border-white" />
        )}
      </div>

      {/* Overlays */}
      <AnimatePresence>
        {state === 'READY' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex items-center justify-center bg-black/20 pointer-events-none"
          >
            <div className="flex flex-col items-center gap-4 bg-black/40 backdrop-blur-sm p-12 rounded-full border border-white/10">
              <Play size={64} fill="currentColor" />
              <span className="text-sm font-bold uppercase tracking-[0.2em]">点击开始</span>
            </div>
          </motion.div>
        )}

        {state === 'COUNTDOWN' && (
          <motion.div 
            key={countdown}
            initial={{ scale: 2, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.5, opacity: 0 }}
            className="absolute inset-0 flex items-center justify-center pointer-events-none z-50"
          >
            <span className="text-[30vw] font-display font-black text-white/80">{countdown}</span>
          </motion.div>
        )}

        {state === 'PAUSED' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex items-center justify-center bg-black/40 pointer-events-none z-40"
          >
            <div className="flex flex-col items-center gap-4">
              <Pause size={80} fill="currentColor" />
              <span className="text-sm font-bold uppercase tracking-[0.2em]">已暂停</span>
              <button 
                onClick={(e) => { e.stopPropagation(); handleDoubleClick(); }}
                className="mt-8 flex items-center gap-2 px-6 py-3 bg-white/10 hover:bg-white/20 rounded-full transition-colors pointer-events-auto"
              >
                <RotateCcw size={20} />
                <span>重置</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer Hint */}
      {state === 'SCROLLING' && (
        <div className="absolute bottom-8 left-0 right-0 flex justify-center pointer-events-none">
          <span className="text-[10px] uppercase tracking-[0.3em] text-white/20">点击暂停 · 双击重置</span>
        </div>
      )}
    </div>
  );
}
