import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { ArrowLeft, Play, Pause, RotateCcw, Settings2, ChevronLeft, ChevronRight } from 'lucide-react';
import { Script, Preferences } from '../types';
import { SPEED_MAP } from '../constants';
import { motion, AnimatePresence } from 'motion/react';

interface PrompterProps {
  script: Script;
  prefs: Preferences;
  onUpdatePrefs: (prefs: Preferences) => void;
  onExit: () => void;
}

type PrompterState = 'READY' | 'COUNTDOWN' | 'SCROLLING' | 'PAUSED' | 'PAGING';

export default function Prompter({ script, prefs, onUpdatePrefs, onExit }: PrompterProps) {
  const [state, setState] = useState<PrompterState>('READY');
  const [countdown, setCountdown] = useState(3);
  const [scrollPos, setScrollPos] = useState(0);
  const [showSettings, setShowSettings] = useState(false);
  
  // Paging state
  const [currentPage, setCurrentPage] = useState(0);
  const [pages, setPages] = useState<string[]>([]);
  const [pageDirection, setPageDirection] = useState<'left' | 'right' | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef<number>(null);
  const lastTimeRef = useRef<number>(null);
  const scrollPosRef = useRef(0);

  // Measure div for paging
  const measureRef = useRef<HTMLDivElement>(null);

  // Sync scrollPosRef with state for rAF
  useEffect(() => {
    scrollPosRef.current = scrollPos;
  }, [scrollPos]);

  // Reset scroll when script changes or entering ready state
  useEffect(() => {
    if (state === 'READY') {
      setScrollPos(0);
      scrollPosRef.current = 0;
      if (containerRef.current) containerRef.current.scrollTop = 0;
    }
  }, [state]);

  // Apply theme to document
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', prefs.theme);
  }, [prefs.theme]);

  // Paging logic
  const calculatePages = useCallback(() => {
    if (!measureRef.current || !containerRef.current) return;

    const content = script.content;
    const fontSize = prefs.fontSize;
    const lineHeight = fontSize * 1.6;
    const containerHeight = window.innerHeight - 160; // Estimated usable height
    const maxLines = Math.floor(containerHeight / lineHeight);
    
    // 1. Split by forced page breaks
    const sections = content.split(/\n---\n|\n---\r\n|^---\n|^---\r\n/);
    const newPages: string[] = [];

    sections.forEach(section => {
      if (!section.trim()) return;
      
      // 2. Split by sentences
      const sentences = section.match(/[^。！？.!?]+[。！？.!?]?/g) || [section];
      let currentPageContent = '';
      
      sentences.forEach(sentence => {
        const testContent = currentPageContent + (currentPageContent ? '' : '') + sentence;
        measureRef.current!.innerText = testContent;
        const height = measureRef.current!.offsetHeight;
        const lines = Math.ceil(height / lineHeight);

        if (lines > maxLines && currentPageContent) {
          newPages.push(currentPageContent.trim());
          currentPageContent = sentence;
        } else {
          currentPageContent = testContent;
        }
      });

      if (currentPageContent.trim()) {
        newPages.push(currentPageContent.trim());
      }
    });

    // Try to maintain position by finding the first sentence of current page in new pages
    const firstSentence = pages[currentPage]?.split(/[。！？.!?]/)[0];
    let newPageIndex = 0;
    if (firstSentence) {
      const foundIndex = newPages.findIndex(p => p.includes(firstSentence));
      if (foundIndex !== -1) newPageIndex = foundIndex;
    }

    setPages(newPages);
    setCurrentPage(Math.min(newPageIndex, Math.max(0, newPages.length - 1)));
  }, [script.content, prefs.fontSize, pages, currentPage]);

  useEffect(() => {
    if (prefs.mode === 'page') {
      calculatePages();
    }
  }, [prefs.mode, prefs.fontSize, script.content]);

  const animate = useCallback((time: number) => {
    if (lastTimeRef.current !== undefined) {
      const deltaTime = (time - lastTimeRef.current) / 1000;
      const speedPxPerSec = SPEED_MAP[prefs.speed] || 30;
      
      const next = scrollPosRef.current + speedPxPerSec * deltaTime;
      scrollPosRef.current = next;
      setScrollPos(next);

      if (containerRef.current) {
        containerRef.current.scrollTop = next;
        
        // Check if reached end
        const maxScroll = containerRef.current.scrollHeight - containerRef.current.clientHeight;
        if (next >= maxScroll) {
          setState('PAUSED');
        }
      }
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

  const handleScreenClick = (e: React.MouseEvent) => {
    if (prefs.mode === 'scroll') {
      if (state === 'READY') {
        setCountdown(3);
        setState('COUNTDOWN');
      } else if (state === 'COUNTDOWN') {
        setState('READY');
      } else if (state === 'SCROLLING') {
        setState('PAUSED');
      } else if (state === 'PAUSED') {
        // Resume with buffer
        const lineHeight = prefs.fontSize * 1.6;
        const bufferedPos = Math.max(0, scrollPos - lineHeight);
        setScrollPos(bufferedPos);
        scrollPosRef.current = bufferedPos;
        if (containerRef.current) containerRef.current.scrollTop = bufferedPos;
        
        lastTimeRef.current = performance.now();
        setState('SCROLLING');
      }
    } else {
      // Paging mode
      if (state === 'READY') {
        setState('PAGING');
        setShowSettings(false);
      } else if (state === 'PAGING') {
        const x = e.clientX;
        const width = window.innerWidth;
        if (x < width / 2) {
          // Prev page
          if (currentPage > 0) {
            setCurrentPage(prev => prev - 1);
            setPageDirection('left');
          } else {
            setPageDirection('left'); // Show feedback even if no page
          }
        } else {
          // Next page
          if (currentPage < pages.length - 1) {
            setCurrentPage(prev => prev + 1);
            setPageDirection('right');
          } else {
            setPageDirection('right');
          }
        }
        // Reset direction after animation
        setTimeout(() => setPageDirection(null), 500);
      }
    }
  };

  const handleDoubleClick = () => {
    setState('READY');
    setShowSettings(true);
  };

  return (
    <div className="fixed inset-0 bg-[var(--color-bg)] text-[var(--color-text)] overflow-hidden flex flex-col font-sans select-none theme-transition">
      {/* Hidden Measure Div */}
      <div 
        ref={measureRef}
        style={{ 
          fontSize: `${prefs.fontSize}px`, 
          lineHeight: 1.6,
          width: '100%',
          maxWidth: '1024px', // max-w-5xl
          padding: '0 2rem',
          position: 'absolute',
          visibility: 'hidden',
          height: 'auto',
          whiteSpace: 'pre-wrap',
          textAlign: 'center',
          left: '-9999px'
        }}
      />

      {/* Top Bar */}
      <AnimatePresence>
        {(state === 'READY' || state === 'PAUSED' || state === 'PAGING' || showSettings) && (
          <motion.header 
            initial={{ y: -100 }}
            animate={{ y: 0 }}
            exit={{ y: -100 }}
            className="absolute top-0 left-0 right-0 z-50 bg-[var(--color-topbar-bg)] backdrop-blur-md border-b border-white/5 px-4 py-6 theme-transition"
          >
            <div className="max-w-4xl mx-auto flex flex-col gap-6">
              <div className="flex justify-between items-center">
                <button onClick={onExit} className="flex items-center gap-2 opacity-60 hover:opacity-100 transition-opacity">
                  <ArrowLeft size={20} />
                  <span>退出</span>
                </button>
                
                {state === 'PAGING' && (
                  <div className="opacity-60 font-bold tracking-widest">
                    {currentPage + 1} / {pages.length}
                    {currentPage === pages.length - 1 && pages.length > 0 && (
                      <span className="ml-2 text-green-600 dark:text-green-400">已读完 ✓</span>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => setShowSettings(!showSettings)}
                    className={`p-2 rounded-full transition-all ${showSettings ? 'bg-[var(--color-text)] text-[var(--color-bg)]' : 'opacity-60 hover:bg-[var(--color-text)]/10'}`}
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
                        <span>主题</span>
                      </div>
                      <div className="flex gap-3">
                        {[
                          { id: 'classic', name: '经典', bg: '#000000', text: '#FFFFFF' },
                          { id: 'paper', name: '纸感', bg: '#F5EFE0', text: '#1A1A1A' },
                          { id: 'amber', name: '仪表盘', bg: '#0F1923', text: '#FFB84D' },
                        ].map((t) => (
                          <button
                            key={t.id}
                            onClick={() => onUpdatePrefs({ ...prefs, theme: t.id as any })}
                            className={`flex flex-col items-center gap-1.5 group`}
                          >
                            <div 
                              className={`w-8 h-8 rounded-full border-2 transition-all ${
                                prefs.theme === t.id ? 'border-white scale-110' : 'border-white/10 group-hover:border-white/30'
                              }`}
                              style={{ backgroundColor: t.bg }}
                            />
                            <span className={`text-[10px] font-bold ${prefs.theme === t.id ? 'text-white' : 'text-zinc-500'}`}>
                              {t.name}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-3">
                      <div className="flex justify-between text-xs uppercase tracking-widest opacity-50 font-bold">
                        <span>模式</span>
                      </div>
                      <div className="flex bg-[var(--color-text)]/5 p-1 rounded-xl border border-[var(--color-text)]/10">
                        <button 
                          onClick={() => onUpdatePrefs({ ...prefs, mode: 'scroll' })}
                          className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${prefs.mode === 'scroll' ? 'bg-[var(--color-text)] text-[var(--color-bg)] shadow-lg' : 'opacity-40'}`}
                        >
                          滚动模式
                        </button>
                        <button 
                          onClick={() => onUpdatePrefs({ ...prefs, mode: 'page' })}
                          className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${prefs.mode === 'page' ? 'bg-[var(--color-text)] text-[var(--color-bg)] shadow-lg' : 'opacity-40'}`}
                        >
                          翻页模式
                        </button>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <div className="flex justify-between text-xs uppercase tracking-widest opacity-50 font-bold">
                        <span>字号</span>
                        <span>{prefs.fontSize}px</span>
                      </div>
                      <input 
                        type="range" min="24" max="120" step="2"
                        value={prefs.fontSize}
                        onChange={(e) => onUpdatePrefs({ ...prefs, fontSize: parseInt(e.target.value) })}
                        className="w-full h-1.5 bg-[var(--color-text)]/10 rounded-lg appearance-none cursor-pointer accent-[var(--color-text)]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {prefs.mode === 'scroll' && (
                      <div className="space-y-3">
                        <div className="flex justify-between text-xs uppercase tracking-widest opacity-50 font-bold">
                          <span>速度</span>
                          <span>{prefs.speed === 1 ? '慢' : prefs.speed === 2 ? '中' : '快'}</span>
                        </div>
                        <div className="flex gap-2">
                          {[1, 2, 3].map((s) => (
                            <button
                              key={s}
                              onClick={() => onUpdatePrefs({ ...prefs, speed: s })}
                              className={`flex-1 py-2 rounded-lg text-xs font-bold border transition-all ${
                                prefs.speed === s 
                                  ? 'bg-[var(--color-text)] text-[var(--color-bg)] border-[var(--color-text)]' 
                                  : 'bg-[var(--color-text)]/5 opacity-40 border-[var(--color-text)]/10 hover:border-[var(--color-text)]/30'
                              }`}
                            >
                              {s === 1 ? '慢' : s === 2 ? '中' : '快'}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="space-y-3">
                      <div className="text-xs uppercase tracking-widest opacity-50 font-bold">参考线样式</div>
                      <div className="flex gap-2">
                        {(['SOLID', 'GRADIENT', 'DASHED'] as const).map((style) => (
                          <button
                            key={style}
                            onClick={() => onUpdatePrefs({ ...prefs, lineStyle: style })}
                            className={`flex-1 py-2 px-4 rounded-lg text-xs font-bold transition-colors border ${
                              prefs.lineStyle === style 
                                ? 'bg-[var(--color-text)] text-[var(--color-bg)] border-[var(--color-text)]' 
                                : 'bg-[var(--color-text)]/5 opacity-40 border-[var(--color-text)]/10 hover:border-[var(--color-text)]/30'
                            }`}
                          >
                            {style === 'SOLID' && '经典'}
                            {style === 'GRADIENT' && '渐变'}
                            {style === 'DASHED' && '虚线'}
                          </button>
                        ))}
                      </div>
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
        className={`flex-1 no-scrollbar relative ${prefs.mode === 'scroll' ? 'overflow-y-auto pt-[40vh] pb-[60vh]' : 'overflow-hidden flex items-start justify-center pt-32'}`}
      >
        {prefs.mode === 'scroll' ? (
          <div 
            ref={contentRef}
            style={{ fontSize: `${prefs.fontSize}px` }}
            className="max-w-5xl mx-auto font-bold leading-[1.6] whitespace-pre-wrap text-center px-8 md:px-20"
          >
            {script.content}
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={currentPage}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              style={{ fontSize: `${prefs.fontSize}px` }}
              className="max-w-5xl w-full font-bold leading-[1.6] whitespace-pre-wrap text-center px-8 md:px-20"
            >
              {pages[currentPage]}
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      {/* Focus Line */}
      {prefs.mode === 'scroll' && (
        <div className="absolute top-1/3 left-0 right-0 pointer-events-none z-10 flex items-center">
          {prefs.lineStyle === 'SOLID' && (
            <div className="w-full h-0.5 bg-[var(--color-guideline)] shadow-[0_0_10px_var(--color-guideline)]" />
          )}
          {prefs.lineStyle === 'GRADIENT' && (
            <div className="w-full h-1 bg-gradient-to-r from-transparent via-[var(--color-guideline)] to-transparent" />
          )}
          {prefs.lineStyle === 'DASHED' && (
            <div className="w-full h-0.5 border-t-2 border-dashed border-[var(--color-guideline)]" />
          )}
        </div>
      )}

      {/* Overlays */}
      <AnimatePresence>
        {state === 'READY' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex items-center justify-center bg-[var(--color-bg)]/20 pointer-events-none"
          >
            <div className="flex flex-col items-center gap-4 bg-[var(--color-overlay)] backdrop-blur-sm p-12 rounded-full border border-white/10">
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
            <span className="text-[30vw] font-display font-black text-[var(--color-countdown)]">{countdown}</span>
          </motion.div>
        )}

        {state === 'PAUSED' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex items-center justify-center bg-[var(--color-bg)]/40 pointer-events-none z-40"
          >
            <div className="flex flex-col items-center gap-4">
              <Pause size={80} fill="currentColor" />
              <span className="text-sm font-bold uppercase tracking-[0.2em]">已暂停</span>
              <button 
                onClick={(e) => { e.stopPropagation(); handleDoubleClick(); }}
                className="mt-8 flex items-center gap-2 px-6 py-3 bg-[var(--color-overlay)] hover:bg-[var(--color-overlay)]/80 rounded-full transition-colors pointer-events-auto"
              >
                <RotateCcw size={20} />
                <span>重置</span>
              </button>
            </div>
          </motion.div>
        )}

        {pageDirection && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className={`absolute top-1/2 -translate-y-1/2 pointer-events-none z-50 ${pageDirection === 'left' ? 'left-10' : 'right-10'}`}
          >
            <div className="bg-white/10 backdrop-blur-sm p-8 rounded-full border border-white/10 text-white/40">
              {pageDirection === 'left' ? <ChevronLeft size={64} /> : <ChevronRight size={64} />}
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
      {state === 'PAGING' && (
        <div className="absolute bottom-8 left-0 right-0 flex justify-center pointer-events-none">
          <span className="text-[10px] uppercase tracking-[0.3em] text-white/20">左侧上一页 · 右侧下一页</span>
        </div>
      )}
    </div>
  );
}
