"use client";

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { create } from 'zustand';
import ReactFlow, { 
  Background, 
  Controls, 
  BackgroundVariant, 
  addEdge, 
  Connection, 
  Edge, 
  Node, 
  Handle,
  Position,
  useNodesState,
  useEdgesState,
  ReactFlowProvider
} from 'reactflow';

// Standard CSS import for Next.js production builds
import 'reactflow/dist/style.css';

import { 
  Download, Sparkles, TerminalSquare, ArrowRight, 
  PanelLeftClose, PanelLeftOpen, Play, Trash2, Search, 
  Code2, Paintbrush, Plus, ChevronRight, Settings, 
  LayoutDashboard, FolderClock
} from 'lucide-react';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';

// ==========================================
// 1. THE GLOBAL STORE (Zustand)
// ==========================================
interface AxiomState {
  objective: string;
  setObjective: (obj: string) => void;
  hasStarted: boolean;
  setHasStarted: (val: boolean) => void;
  isSidebarOpen: boolean;
  toggleSidebar: () => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isRunning: boolean;
  setIsRunning: (val: boolean) => void;
  logs: string[];
  addLog: (log: string) => void;
  clearLogs: () => void;
}

const useStore = create<AxiomState>((set) => ({
  objective: "",
  setObjective: (obj) => set({ objective: obj }),
  hasStarted: false,
  setHasStarted: (val) => set({ hasStarted: val }),
  isSidebarOpen: true,
  toggleSidebar: () => set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
  activeTab: 'workflow',
  setActiveTab: (tab) => set({ activeTab: tab }),
  isRunning: false,
  setIsRunning: (val) => set({ isRunning: val }),
  logs: ["> Axiom Zero Kernel Initialized.", "> Awaiting mission parameters..."],
  addLog: (log) => set((state) => ({ logs: [...state.logs, `> ${log}`] })),
  clearLogs: () => set({ logs: ["> Axiom Zero Kernel Initialized."] })
}));

// ==========================================
// 2. CUSTOM AGENT NODE
// ==========================================
const AgentNode = ({ data }: any) => {
  const isRunning = data.status === 'running';
  const isCompleted = data.status === 'completed';

  const roleColors: Record<string, string> = {
    Researcher: 'text-purple-400 border-purple-500/50',
    Coder: 'text-blue-400 border-blue-500/50',
    Designer: 'text-pink-400 border-pink-500/50'
  };

  const roleColor = roleColors[data.role] || 'text-white/50 border-white/10';

  return (
    <div className={`px-5 py-4 rounded-xl border bg-black/90 backdrop-blur-xl min-w-[200px] transition-all duration-500 shadow-2xl
      ${isRunning ? `ring-2 ring-blue-500/30 ${roleColor}` : 
        isCompleted ? 'border-emerald-500/40' : 'border-white/10'}
    `}>
      <Handle type="target" position={Position.Left} style={{ background: '#3b82f6' }} />
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <span className={`text-[9px] uppercase font-bold tracking-[0.2em] ${roleColor}`}>{data.role}</span>
          <div className={`w-1.5 h-1.5 rounded-full ${isRunning ? 'bg-blue-500 animate-pulse' : isCompleted ? 'bg-emerald-500' : 'bg-white/20'}`} />
        </div>
        <h3 className="text-sm font-medium text-white/90">{data.label}</h3>
      </div>
      <Handle type="source" position={Position.Right} style={{ background: '#3b82f6' }} />
    </div>
  );
};

const nodeTypes = { agent: AgentNode };

// ==========================================
// 3. MAIN WORKSPACE
// ==========================================
const Workspace = () => {
  const { 
    objective, setObjective, hasStarted, setHasStarted,
    isSidebarOpen, toggleSidebar, activeTab, setActiveTab,
    isRunning, setIsRunning, logs, addLog, clearLogs
  } = useStore();

  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const flowEdgesRef = useRef<Edge[]>([]);

  useEffect(() => { flowEdgesRef.current = edges; }, [edges]);

  const clearWorkspace = () => {
    setNodes([]); setEdges([]); setObjective(""); setActiveTab('workflow');
    clearLogs(); addLog("Environment reset.");
  };

  const addAgent = (role: 'Researcher' | 'Coder' | 'Designer') => {
    const id = `agent-${Date.now()}`;
    const newNode: Node = {
      id,
      type: 'agent',
      position: { x: 100 + (nodes.length * 200), y: 150 },
      data: { label: `${role} Agent 0${nodes.length + 1}`, role, status: 'idle', result: '' }
    };
    setNodes(nds => [...nds, newNode]);
    addLog(`Agent [${role}] deployed.`);
  };

  const onConnect = useCallback((params: Connection) => {
    setEdges((eds) => addEdge({ ...params, animated: true, style: { stroke: '#3b82f6', strokeWidth: 2 } }, eds));
  }, [setEdges]);

  // -- SWARM LOGIC --
  const runSwarm = async () => {
    if (isRunning || nodes.length === 0) return;
    setIsRunning(true);
    setActiveTab('workflow');
    addLog(`Pipeline Ignition: ${objective}`);

    const targetIds = flowEdgesRef.current.map(e => e.target);
    const roots = nodes.filter(n => !targetIds.includes(n.id));
    let currentNodesList = roots.length > 0 ? roots : [nodes[0]];
    let processedIds = new Set();

    try {
      while (currentNodesList.length > 0) {
        const nextNodes: Node[] = [];
        for (const node of currentNodesList) {
          if (processedIds.has(node.id)) continue;
          
          setNodes(nds => nds.map(n => n.id === node.id ? { ...n, data: { ...n.data, status: 'running' } } : n));
          setActiveTab(node.id);
          addLog(`${node.data.role} agent analyzing data stream...`);

          await new Promise(r => setTimeout(r, 2000));
          
          const role = node.data.role;
          let res = "";
          if (role === 'Researcher') {
            res = `## Research Report\n\n- **Target**: 2026 Web Frameworks\n- **Leaders**: Next.js 16, SvelteKit 3\n\nDashboards should focus on WebGPU acceleration and local context sync.`;
          } else if (role === 'Coder') {
            res = `## Build Assets\n\n\`\`\`tsx\nexport const SwarmApp = () => (\n  <div className="glass">Axiom Zero Build</div>\n);\n\`\`\``;
          } else {
            res = `## UI Vector Specs\n\n| Prop | Value |\n| :--- | :--- |\n| Blur | 60px |\n| Tint | #3b82f620 |`;
          }

          setNodes(nds => nds.map(n => n.id === node.id ? { ...n, data: { ...n.data, status: 'completed', result: res } } : n));
          processedIds.add(node.id);
          
          const children = flowEdgesRef.current.filter(e => e.source === node.id).map(e => nodes.find(n => n.id === e.target));
          children.forEach(child => { if (child) nextNodes.push(child); });
        }
        currentNodesList = nextNodes;
      }
      addLog("Swarm execution successful.");
    } catch (e) {
      addLog("System Error: Pipeline Stalled.");
    } finally {
      setIsRunning(false);
      setActiveTab('workflow');
    }
  };

  const exportPDF = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    const body = nodes.map(n => `<h2>${n.data.label}</h2><p>${n.data.result}</p>`).join('');
    printWindow.document.write(`<html><body><h1>Axiom Zero Swarm Report</h1>${body}</body></html>`);
    printWindow.document.close();
    printWindow.print();
  };

  if (!hasStarted) {
    return (
      <main className="flex h-screen w-screen bg-black flex-col items-center justify-center relative overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-blue-500/10 blur-[150px] rounded-full pointer-events-none" />
        <div className="z-10 flex flex-col items-center w-full max-w-4xl px-6 animate-in fade-in slide-in-from-bottom-8 duration-1000">
          <div className="flex items-center gap-2 mb-8 px-5 py-2 rounded-full bg-white/[0.03] border border-white/[0.08] text-white/50 text-[10px] font-bold tracking-widest uppercase">
            <Sparkles size={14} className="text-blue-400" /> Autonomous local swarm
          </div>
          <h1 className="text-7xl font-medium tracking-tighter text-white mb-6 text-center leading-[0.9]">Axiom <span className="font-light opacity-40 tracking-widest">Zero</span></h1>
          <form onSubmit={startPipeline} className="w-full max-w-2xl relative flex items-center bg-[#0A0A0A] border border-white/10 rounded-2xl p-2 transition-all focus-within:border-white/30">
            <input value={objective} onChange={e => setObjective(e.target.value)} className="flex-grow bg-transparent px-6 py-4 text-lg text-white outline-none" placeholder="Research Top 5 frameworks and build a dashboard..." autoFocus />
            <button type="submit" className="w-12 h-12 bg-white text-black rounded-xl flex items-center justify-center"><ArrowRight size={20} /></button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <div className="flex h-screen w-screen bg-[#050505] overflow-hidden relative text-white">
      {/* GLOBAL HEADER */}
      <header className="absolute top-0 left-0 w-full h-16 flex justify-between items-center px-6 z-50 border-b border-white/5 bg-[#050505]/80 backdrop-blur-xl">
        <div className="flex items-center gap-4">
          <button onClick={toggleSidebar} className="p-2 text-white/40 hover:text-white rounded-lg transition-colors">
            {isSidebarOpen ? <PanelLeftClose size={20} /> : <PanelLeftOpen size={20} />}
          </button>
          <span className="font-bold tracking-tighter text-lg">Axiom <span className="font-light opacity-50">Zero</span></span>
        </div>
        <div className="text-[10px] font-mono tracking-widest text-emerald-400 bg-emerald-400/10 px-3 py-1.5 rounded-md border border-emerald-400/20 uppercase">
          Local engine online
        </div>
      </header>

      {/* DYNAMIC SIDEBAR */}
      <aside className={`absolute top-16 left-0 h-[calc(100vh-64px)] bg-[#080808]/90 backdrop-blur-3xl border-r border-white/5 z-40 transition-all duration-500 ${isSidebarOpen ? 'w-72 translate-x-0' : 'w-72 -translate-x-full'}`}>
        <div className="p-6 flex flex-col gap-8 h-full">
          <div className="space-y-2">
            <p className="text-[10px] font-bold text-white/20 uppercase tracking-widest px-2">Navigation</p>
            <button className="flex items-center gap-3 w-full px-3 py-2.5 text-white/80 bg-white/5 rounded-xl text-sm"><LayoutDashboard size={16} /> Workspace</button>
            <button onClick={clearWorkspace} className="flex items-center gap-3 w-full px-3 py-2.5 text-red-400/70 hover:bg-red-500/10 rounded-xl text-sm transition-all"><Trash2 size={16} /> Clear Canvas</button>
          </div>
          <div className="space-y-2">
            <p className="text-[10px] font-bold text-white/20 uppercase tracking-widest px-2">Swarm Agents</p>
            <button onClick={() => addAgent('Researcher')} className="flex items-center gap-3 w-full px-3 py-3 text-white/60 hover:bg-white/5 rounded-xl text-sm transition-all border border-transparent hover:border-purple-500/20"><Search size={16} className="text-purple-400" /> Researcher Agent</button>
            <button onClick={() => addAgent('Coder')} className="flex items-center gap-3 w-full px-3 py-3 text-white/60 hover:bg-white/5 rounded-xl text-sm transition-all border border-transparent hover:border-blue-500/20"><Code2 size={16} className="text-blue-400" /> Coder Agent</button>
            <button onClick={() => addAgent('Designer')} className="flex items-center gap-3 w-full px-3 py-3 text-white/60 hover:bg-white/5 rounded-xl text-sm transition-all border border-transparent hover:border-pink-500/20"><Paintbrush size={16} className="text-pink-400" /> Designer Agent</button>
          </div>
        </div>
      </aside>

      {/* RIGHT CONTENT */}
      <div className={`flex-grow h-full flex flex-col transition-all duration-500 ${isSidebarOpen ? 'ml-72' : 'ml-0'}`}>
        {/* CANVAS */}
        <div className="flex-grow h-[55%] relative pt-16 bg-[#030303]">
          <ReactFlow nodes={nodes} edges={edges} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onConnect={onConnect} nodeTypes={nodeTypes} fitView>
            <Background variant={BackgroundVariant.Dots} gap={24} color="#ffffff08" />
            <Controls className="bg-white/5 border-white/10 fill-white !shadow-none" />
          </ReactFlow>
        </div>

        {/* BOTTOM TERMINAL */}
        <div className="h-[45%] bg-[#0A0A0A]/95 backdrop-blur-3xl border-t border-white/10 z-40 flex flex-col shadow-[0_-20px_60px_rgba(0,0,0,0.8)]">
          <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 bg-black/40">
            <div className="flex items-center gap-4 flex-grow max-w-4xl">
              <TerminalSquare size={18} className="text-white/40" />
              <input value={objective} onChange={e => setObjective(e.target.value)} className="bg-transparent border-none py-1 text-sm w-full outline-none text-white font-light" placeholder="Declare swarm objective..." />
            </div>
            <div className="flex items-center gap-3">
              <button onClick={exportPDF} className="flex items-center gap-2 px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-white/40 border border-white/10 rounded-lg hover:text-white transition-all"><Download size={14} /> Export Asset</button>
              <button onClick={runSwarm} disabled={isRunning || nodes.length === 0} className={`flex items-center gap-2 px-8 py-2 text-[11px] font-bold uppercase tracking-widest rounded-lg bg-white text-black hover:bg-gray-200 transition-all ${isRunning ? 'opacity-20' : ''}`}><Play size={14} /> Ignite Swarm</button>
            </div>
          </div>

          <div className="flex items-center px-4 bg-black/20 border-b border-white/5 overflow-x-auto whitespace-nowrap">
            <button onClick={() => setActiveTab('workflow')} className={`px-6 py-3.5 text-[10px] font-bold uppercase border-b-2 transition-all ${activeTab === 'workflow' ? 'border-white text-white' : 'border-transparent text-white/30 hover:text-white/50'}`}>Workflow Logs</button>
            {nodes.map(node => (
              <button key={node.id} onClick={() => setActiveTab(node.id)} className={`px-6 py-3.5 text-[10px] font-bold uppercase border-b-2 transition-all ${activeTab === node.id ? 'border-blue-500 text-blue-400' : 'border-transparent text-white/30 hover:text-white/50'}`}>
                {node.data.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
            <div className="max-w-5xl mx-auto">
              {activeTab === 'workflow' ? (
                <div className="font-mono text-sm space-y-2 opacity-60">
                  {logs.map((log, i) => <div key={i}>{log}</div>)}
                </div>
              ) : (
                <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
                  <ReactMarkdown remarkPlugins={[remarkGfm]} components={{
                    code({inline, className, children, ...props}: any) {
                      const match = /language-(\w+)/.exec(className || '');
                      return !inline && match ? (
                        <div className="rounded-2xl overflow-hidden my-8 border border-white/10 shadow-2xl">
                          <div className="bg-[#111] px-5 py-3 text-[10px] uppercase font-bold text-white/40 border-b border-white/5">{match[1]}</div>
                          <SyntaxHighlighter style={vscDarkPlus as any} language={match[1]} PreTag="div" customStyle={{ margin: 0, background: '#050505', padding: '1.5rem', fontSize: '13px' }} {...props}>{String(children).replace(/\n$/, '')}</SyntaxHighlighter>
                        </div>
                      ) : <code className="bg-white/10 px-2 py-0.5 rounded-md font-mono text-[12px]" {...props}>{children}</code>;
                    }
                  }}>{nodes.find(n => n.id === activeTab)?.data.result}</ReactMarkdown>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 10px; }
      `}</style>
    </div>
  );
};

export default function App() {
  return (
    <ReactFlowProvider>
      <Workspace />
    </ReactFlowProvider>
  );
}
