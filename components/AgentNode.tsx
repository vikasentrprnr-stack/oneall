import React from 'react';
import { Handle, Position } from 'reactflow';

export default function AgentNode({ data }: any) {
  const statusColors = {
    idle: 'border-white/10 bg-white/5',
    running: 'border-blue-500/50 bg-blue-500/10 shadow-[0_0_15px_rgba(59,130,246,0.3)]',
    completed: 'border-emerald-500/50 bg-emerald-500/10'
  };

  return (
    <div className={`px-4 py-3 rounded-xl border backdrop-blur-xl transition-all duration-500 ${statusColors[data.status as keyof typeof statusColors] || statusColors.idle}`}>
      <Handle type="target" position={Position.Top} className="w-2 h-2 bg-white/20 border-none" />
      
      <div className="flex flex-col items-start gap-1">
        <span className="text-[10px] uppercase tracking-widest text-white/40 font-bold">
          {data.status || 'IDLE'}
        </span>
        <h3 className="text-sm font-semibold text-white/90">{data.label}</h3>
      </div>

      <Handle type="source" position={Position.Bottom} className="w-2 h-2 bg-white/20 border-none" />
    </div>
  );
}