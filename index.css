import React, { useState, useRef, useEffect } from 'react';
import { AppState, MindNode } from '../lib/store';
import { Plus, Trash2, Edit2, Play, GitBranch, X, MousePointer2, Settings, Target } from 'lucide-react';
import { cn } from '../lib/utils';
import { v4 as uuidv4 } from 'uuid';

const DEFAULT_COLORS = ['#f97316', '#3b82f6', '#ec4899', '#8b5cf6', '#10b981', '#1f2937'];

export function Mindmap({ state, setState }: { state: AppState, setState: React.Dispatch<React.SetStateAction<AppState>> }) {
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [draggedNode, setDraggedNode] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [editingId, setEditingId] = useState<string | null>(null);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const nodes = state.mindmaps || [];

  const updateNode = (id: string, updater: (n: MindNode) => MindNode) => {
    setState(prev => ({
      ...prev,
      mindmaps: (prev.mindmaps || []).map(n => n.id === id ? updater(n) : n)
    }));
  };

  const deleteNode = (id: string) => {
    setState(prev => ({ ...prev, mindmaps: (prev.mindmaps || []).filter(n => n.id !== id) }));
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    setIsPanning(false);
    if (draggedNode) {
      // Snap to grid
      const GRID_X = 320; // Width of block ~ 288px + gap
      const SNAP_Y = 40;  // Vertical step
      updateNode(draggedNode, n => ({
        ...n,
        x: Math.round((n.x || 0) / GRID_X) * GRID_X,
        y: Math.round((n.y || 0) / SNAP_Y) * SNAP_Y
      }));
    }
    setDraggedNode(null);
    if ((e.target as HTMLElement).hasPointerCapture && (e.target as HTMLElement).hasPointerCapture(e.pointerId)) {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    }
  };

  const centerNodes = () => {
    if (!state.mindmaps || state.mindmaps.length === 0) {
      setPan({ x: 0, y: 0 });
      return;
    }
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    state.mindmaps.forEach(n => {
      if ((n.x || 0) < minX) minX = n.x || 0;
      if ((n.x || 0) > maxX) maxX = n.x || 0;
      if ((n.y || 0) < minY) minY = n.y || 0;
      if ((n.y || 0) > maxY) maxY = n.y || 0;
    });
    const centerX = minX + (maxX - minX + 288) / 2;
    const centerY = minY + (maxY - minY + 240) / 2;
    
    let cWidth = 1000;
    let cHeight = 800;
    if (containerRef.current) {
       cWidth = containerRef.current.clientWidth;
       cHeight = containerRef.current.clientHeight;
    }
    
    setPan({
      x: cWidth / 2 - centerX,
      y: cHeight / 2 - centerY
    });
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.target === containerRef.current || (e.target as HTMLElement).closest('.canvas-bg')) {
      setIsPanning(true);
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (isPanning) {
      setPan(p => ({ x: p.x + e.movementX, y: p.y + e.movementY }));
    } else if (draggedNode) {
      if (!containerRef.current) return;
      const GRID_X = 320;
      const SNAP_Y = 40;
      const rect = containerRef.current.getBoundingClientRect();
      const pointerX = e.clientX - rect.left - pan.x;
      const pointerY = e.clientY - rect.top - pan.y;
      const rawX = pointerX - dragOffset.x;
      const rawY = pointerY - dragOffset.y;

      updateNode(draggedNode, n => ({
        ...n,
        x: Math.round(rawX / GRID_X) * GRID_X,
        y: Math.round(rawY / SNAP_Y) * SNAP_Y
      }));
    }
  };

  const addNode = () => {
    const GRID_X = 320;
    const GRID_Y = 240;

    const existingNodes = state.mindmaps || [];
    let positionFound = false;
    let targetX = 0;
    let targetY = 0;
    let index = 0;

    while (!positionFound) {
      targetX = (index % 3) * GRID_X;
      targetY = Math.floor(index / 3) * GRID_Y;
      
      const isCollision = existingNodes.some(n => Math.abs((n.x || 0) - targetX) < 100 && Math.abs((n.y || 0) - targetY) < 100);
      if (!isCollision) {
        positionFound = true;
      }
      index++;
    }

    const newNode: MindNode = {
      id: uuidv4(),
      text: 'Новая задача',
      children: [],
      x: targetX,
      y: targetY,
      color: DEFAULT_COLORS[0]
    };
    setState(prev => ({ ...prev, mindmaps: [...(prev.mindmaps || []), newNode] }));
    setEditingId(newNode.id);
  };

  const addChild = (parentId: string) => {
    updateNode(parentId, n => ({
      ...n,
      children: [...(n.children || []), { id: uuidv4(), text: 'Новый пункт', children: [], isCompleted: false }]
    }));
  };

  const updateChild = (parentId: string, childId: string, updates: Partial<MindNode>) => {
    updateNode(parentId, n => ({
      ...n,
      children: (n.children || []).map(c => c.id === childId ? { ...c, ...updates } : c)
    }));
  };

  const removeChild = (parentId: string, childId: string) => {
    updateNode(parentId, n => ({
      ...n,
      children: (n.children || []).filter(c => c.id !== childId)
    }));
  };

  return (
    <div className="relative w-full h-[calc(100vh-6rem)] rounded-2xl overflow-hidden border border-white/10 bg-[#050505]">
      {/* UI Overlay */}
      <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-center z-50 pointer-events-none">
        <div className="pointer-events-auto">
           <h2 className="text-2xl font-black uppercase tracking-tighter text-white">Приоритеты</h2>
           <p className="text-xs font-mono text-white/50 tracking-widest">Пространство визуализации</p>
        </div>
        <div className="flex gap-2 pointer-events-auto">
          <button onClick={centerNodes} className="px-3 py-1.5 bg-[#1a1a1a] border border-white/10 rounded flex items-center gap-2 text-xs font-mono text-white/70 hover:text-white hover:border-white/30 transition-colors">
            <Target size={14} /> В центр
          </button>
          <button onClick={addNode} className="px-3 py-1.5 bg-primary text-black font-bold uppercase rounded flex items-center gap-2 text-xs shadow-neon transition-all hover:scale-105">
            <Plus size={14} /> Добавить
          </button>
        </div>
      </div>

      {/* Canvas */}
      <div 
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="canvas-bg absolute inset-0 touch-none"
        style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.05) 1px, transparent 0)',
          backgroundSize: '40px 40px',
          backgroundPosition: `${pan.x}px ${pan.y}px`,
          cursor: isPanning ? 'grabbing' : 'grab'
        }}
      >
        <div 
          className="absolute inset-0 preserve-3d"
          style={{ transform: `translate(${pan.x}px, ${pan.y}px)` }}
        >
          {nodes.map(node => (
            <div
              key={node.id}
              className="absolute w-72 bg-[#121212]/90 backdrop-blur-xl border border-white/10 rounded-xl shadow-2xl flex flex-col pointer-events-auto transition-shadow"
              style={{
                left: node.x || 0,
                top: node.y || 0,
                boxShadow: `0 10px 40px -10px ${node.color || '#f97316'}30`,
                borderColor: `${node.color || '#f97316'}50`
              }}
            >
              {/* Card Header (Draggable) */}
              <div 
                className="p-3 border-b border-white/5 cursor-move flex items-center gap-2 group"
                onPointerDown={(e) => { 
                  e.stopPropagation(); 
                  setDraggedNode(node.id); 
                  if (containerRef.current) {
                    const rect = containerRef.current.getBoundingClientRect();
                    const pointerX = e.clientX - rect.left - pan.x;
                    const pointerY = e.clientY - rect.top - pan.y;
                    setDragOffset({ x: pointerX - (node.x || 0), y: pointerY - (node.y || 0) });
                  }
                  (e.target as HTMLElement).setPointerCapture(e.pointerId); 
                }}
                onPointerUp={(e) => { 
                  e.stopPropagation(); 
                  setDraggedNode(null); 
                  if ((e.target as HTMLElement).hasPointerCapture(e.pointerId)) (e.target as HTMLElement).releasePointerCapture(e.pointerId); 
                }}
              >
                <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: node.color || '#f97316' }} />
                <div className="flex-1 min-w-0">
                  {editingId === node.id ? (
                    <input 
                      autoFocus
                      value={node.text}
                      onChange={e => updateNode(node.id, n => ({ ...n, text: e.target.value }))}
                      onBlur={() => setEditingId(null)}
                      onKeyDown={e => { if (e.key === 'Enter') setEditingId(null); }}
                      className="w-full bg-transparent text-sm font-bold text-white outline-none"
                    />
                  ) : (
                    <h3 
                      onDoubleClick={(e) => { e.stopPropagation(); setEditingId(node.id); }}
                      className="text-sm font-bold text-white truncate pointer-events-auto"
                    >
                      {node.text}
                    </h3>
                  )}
                </div>
                <button onClick={() => deleteNode(node.id)} className="opacity-0 group-hover:opacity-100 p-1 text-white/30 hover:text-red-400 transition-colors pointer-events-auto">
                  <X size={14} />
                </button>
              </div>

              {/* Subtasks */}
              <div className="p-3 space-y-2 max-h-[300px] overflow-y-auto pointer-events-auto">
                {(node.children || []).map(child => (
                   <div key={child.id} className="flex items-start gap-2 group/child">
                     <button
                       onClick={() => updateChild(node.id, child.id, { isCompleted: !child.isCompleted })}
                       className={cn("w-4 h-4 rounded mt-0.5 border flex items-center justify-center shrink-0 transition-colors", child.isCompleted ? "bg-primary border-primary text-black" : "border-white/20 hover:border-primary")}
                     >
                       {child.isCompleted && <div className="w-2 h-2 bg-black rounded-sm" />}
                     </button>
                     <div className="flex-1 min-w-0">
                        {editingId === child.id ? (
                           <input 
                             autoFocus
                             value={child.text}
                             onChange={e => updateChild(node.id, child.id, { text: e.target.value })}
                             onBlur={() => setEditingId(null)}
                             onKeyDown={e => { if (e.key === 'Enter') setEditingId(null); }}
                             className="w-full bg-transparent text-xs text-white outline-none border-b border-primary/30"
                           />
                        ) : (
                           <p 
                             onDoubleClick={() => setEditingId(child.id)}
                             className={cn("text-xs leading-relaxed transition-colors", child.isCompleted ? "line-through text-white/30" : "text-white/80")}
                           >
                             {child.text}
                           </p>
                        )}
                     </div>
                     <button onClick={() => removeChild(node.id, child.id)} className="opacity-0 group-hover/child:opacity-100 p-1 text-white/20 hover:text-red-400 transition-colors">
                        <X size={12} />
                     </button>
                   </div>
                ))}
                
                <button 
                  onClick={() => addChild(node.id)}
                  className="w-full py-1.5 flex items-center justify-center gap-1 text-[10px] font-mono uppercase tracking-widest text-white/30 hover:text-white hover:bg-white/5 rounded transition-colors mt-2"
                >
                  <Plus size={10} /> Подзадача
                </button>
              </div>

              {/* Color Picker Footer */}
              <div className="p-2 border-t border-white/5 flex gap-1 justify-center pointer-events-auto">
                {DEFAULT_COLORS.map(c => (
                  <button 
                    key={c}
                    onClick={() => updateNode(node.id, n => ({ ...n, color: c }))}
                    className={cn(
                      "w-4 h-4 rounded-full transition-all",
                      node.color === c ? "scale-125 border border-white" : "opacity-30 hover:opacity-100"
                    )}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      
      {/* Minimap */}
      <div className="absolute bottom-4 right-4 w-48 h-32 bg-[#121212]/80 backdrop-blur-xl border border-white/10 rounded-xl overflow-hidden pointer-events-none z-50 shadow-2xl flex items-center justify-center">
        <div className="relative w-full h-full flex items-center justify-center">
          <div className="absolute" style={{ transform: 'scale(0.04)' }}>
            {nodes.map(node => (
              <div
                key={`minimap-${node.id}`}
                className="absolute w-72 h-48 rounded-xl opacity-80"
                style={{
                  left: node.x || 0,
                  top: node.y || 0,
                  backgroundColor: node.color || '#f97316'
                }}
              />
            ))}
            <div 
              className="absolute border-8 border-white/50 rounded-2xl shadow-[0_0_0_9999px_rgba(0,0,0,0.5)] transition-all"
              style={{
                left: -pan.x,
                top: -pan.y,
                width: typeof window !== 'undefined' ? window.innerWidth : 1000,
                height: typeof window !== 'undefined' ? window.innerHeight : 800,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
