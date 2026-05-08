"use client";

import React, { useState, useEffect, useCallback, useRef } from 'react';
import ReactFlow, {
  Background,
  Controls,
  BackgroundVariant,
  addEdge,
  Connection,
  Edge,
  Node,
  NodeProps,
  useNodesState,
  useEdgesState,
  Handle,
  Position,
  ReactFlowProvider,
} from 'reactflow';
import 'reactflow/dist/style.css';
import {
  Download,
  Sparkles,
  TerminalSquare,
  ArrowRight,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Play,
  Trash2,
  Search,
  Code2,
  Paintbrush,
  Plus,
  ChevronRight,
} from 'lucide-react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';

// --- STYLES INJECTION ---
// React Flow requires specific CSS. We inject it manually since we are in a single-file environment.
const injectStyles = () => {
  if (typeof document === 'undefined') return;
  const id = 'react-flow-styles';
  if (document.getElementById(id)) return;
  const link = document.createElement('link');
  link.id = id;
  link.rel = 'stylesheet';
  link.href = 'https://cdn.jsdelivr.net/npm/reactflow@11.10.1/dist/style.css';
  document.head.appendChild(link);

  const style = document.createElement('style');
  style.innerHTML = `
    .scrollbar-hide::-webkit-scrollbar { display: none; }
    .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
    .custom-scrollbar::-webkit-scrollbar { width: 4px; }
    .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
    .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.05); border-radius: 10px; }
    .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.1); }
    .react-flow__node { cursor: default; }
  `;
  document.head.appendChild(style);
};

// --- CUSTOM AGENT NODE COMPONENT ---
const AgentNode = ({ data }: any) => {
  const isRunning = data.status === 'running';
  const isCompleted = data.status === 'completed';

  return (
    <div className={`px-4 py-3 rounded-xl border bg-black/80 backdrop-blur-md min-w-[180px] transition-all duration-500 shadow-2xl
      ${isRunning ? 'border-blue-500 ring-2 ring-blue-500/20 shadow-blue-500/10' : 
        isCompleted ? 'border-emerald-500/50 shadow-emerald-500/5' : 'border-white/10'}
    `}>
      <Handle type="target" position={Position.Left} className="w-2 h-2 !bg-blue-500 border-none" />
      
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <span className="text-[9px] uppercase font-bold tracking-widest text-white/30">{data.role}</span>
          <div className={`w-1.5 h-1.5 rounded-full ${isRunning ? 'bg-blue-500 animate-pulse' : isCompleted ? 'bg-emerald-500' : 'bg-white/10'}`} />
        </div>
        <h3 className="text-sm font-medium text-white/90">{data.label}</h3>
        {isRunning && <p className="text-[10px] text-blue-400/80 font-mono animate-pulse">Processing context...</p>}
      </div>

      <Handle type="source" position={Position.Right} className="w-2 h-2 !bg-blue-500 border-none" />
    </div>
  );
};

const nodeTypes = { agent: AgentNode };

// --- WORKSPACE COMPONENT ---
const Workspace = () => {
  const [hasStarted, setHasStarted] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const [objective, setObjective] = useState("");
  const [activeTab, setActiveTab] = useState('workflow');
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [logs, setLogs] = useState<string[]>(["System Initialized.", "Awaiting objective..."]);

  const flowEdgesRef = useRef<Edge[]>([]);

  useEffect(() => {
    injectStyles();
  }, []);

  useEffect(() => {
    flowEdgesRef.current = edges;
  }, [edges]);

  const addLog = (msg: string) => setLogs(prev => [...prev, `> ${msg}`]);

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

  const clearWorkspace = () => {
    setNodes([]);
    setEdges([]);
    setObjective("");
    setActiveTab('workflow');
    addLog("Workspace cleared.");
  };

  const addAgent = (role: 'Researcher' | 'Coder' | 'Designer') => {
    const id = `agent-${Date.now()}`;
    const newNode: Node = {
      id,
      type: 'agent',
      position: { x: 100 + Math.random() * 200, y: 100 + Math.random() * 200 },
      data: { 
        label: `${role} Agent 0${nodes.length + 1}`, 
        role, 
        status: 'idle', 
        result: '' 
      }
    };
    setNodes(nds => [...nds, newNode]);
    addLog(`Deployed ${role} Agent.`);
  };

  const onConnect = useCallback((params: Connection) => {
    setEdges((eds) => addEdge({ ...params, animated: true, style: { stroke: '#3b82f6', strokeWidth: 2 } }, eds));
  }, [setEdges]);

  const runWorkflow = async () => {
    if (isRunning || nodes.length === 0) return;
    setIsRunning(true);
    setActiveTab('workflow');
    addLog(`Swarm ignited. Objective: ${objective}`);

    const currentEdges = flowEdgesRef.current;
    const targetIds = currentEdges.map(e => e.target);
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
          addLog(`${node.data.label} (${node.data.role}) is analyzing context...`);

          await new Promise(r => setTimeout(r, 2000));
          
          const role = node.data.role;
          let mockResult = "";
          if (role === 'Researcher') {
            mockResult = `## Research Findings: ${objective}\n\n### Tech Stack Requirements\n- **Frontend**: Next.js 14, Tailwind CSS\n- **State**: Zustand\n- **Animations**: Framer Motion\n\n### Architecture Plan\n1. Component-driven development.\n2. Service layer for local data fetching.\n3. Responsive grid layout.`;
          } else if (role === 'Coder') {
            mockResult = `## Implementation Code\n\n\`\`\`tsx\nimport React from 'react';\n\nexport const Dashboard = () => {\n  return (\n    <div className="p-8 bg-black text-white">\n       <h1>Axiom Zero Generated UI</h1>\n       <p>Automated deployment successful.</p>\n    </div>\n  );\n}\n\`\`\`\n\n### Key Modules\n- \`DataFetcher.ts\`: Handles local context sync.\n- \`UIEngine.tsx\`: Renders glassmorphic components.`;
          } else {
            mockResult = `## Visual Design Strategy\n\n| Element | Aesthetic | Value |\n| :--- | :--- | :--- |\n| Background | True Black | #000000 |\n| Glass | Frosted Blur | 24px |\n| Accents | Azure | #3b82f6 |\n\n### Design Tokens Applied\n- Rounded-3xl for all containers.\n- High-contrast typography (Inter/SF Pro).\n- Subtle hover scales (1.02x).`;
          }

          setNodes(nds => nds.map(n => n.id === node.id ? { ...n, data: { ...n.data, status: 'completed', result: mockResult } } : n));
          processedIds.add(node.id);

          const children = currentEdges.filter(e => e.source === node.id).map(e => nodes.find(n => n.id === e.target));
          children.forEach(child => { if (child) nextNodes.push(child); });
        }
        currentNodesList = nextNodes;
      }
      addLog("Swarm workflow completed successfully.");
    } catch (e) {
      addLog("Pipeline stalled due to unexpected error.");
    } finally {
      setIsRunning(false);
      setActiveTab('workflow');
    }
  };

  const exportToPDF = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    const content = nodes.map(n => `
      <div style="margin-bottom: 30px; font-family: sans-serif;">
        <h2 style="color: #3b82f6; border-bottom: 1px solid #eee; padding-bottom: 5px;">${n.data.label} (${n.data.role})</h2>
        <div style="font-size: 14px; white-space: pre-wrap;">${n.data.result || "No data processed."}</div>
      </div>
    `).join('');

    printWindow.document.write(`
      <html><head><title>Axiom Zero Report</title></head>
      <body style="padding: 40px;">
        <h1 style="border-bottom: 2px solid #000; padding-bottom: 10px;">Axiom Zero Intelligence Export</h1>
        <p><strong>Goal:</strong> ${objective}</p>
        ${content}
      </body></html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  const startPipeline = (e: React.FormEvent) => {
    e.preventDefault();
    if (!objective.trim()) return;
    setHasStarted(true);
  };

  if (!hasStarted) {
    return (
      <main className="flex h-screen w-screen bg-black flex-col items-center justify-center relative overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-blue-500/10 blur-[150px] rounded-full pointer-events-none" />
        <div className="z-10 flex flex-col items-center w-full max-w-4xl px-6">
          <div className="flex items-center gap-2 mb-8 px-5 py-2 rounded-full bg-white/[0.03] border border-white/[0.08] backdrop-blur-md text-white/50 text-[10px] font-bold tracking-[0.3em] uppercase">
            <Sparkles size={14} /> Autonomous local swarm
          </div>
          <h1 className="text-6xl md:text-8xl font-medium tracking-tighter text-white mb-6 text-center leading-[0.9]">
            Axiom <span className="text-transparent bg-clip-text bg-gradient-to-b from-white to-white/40 font-light tracking-widest">Zero</span>
          </h1>
          <p className="text-white/30 mb-12 text-xl text-center max-w-xl font-light tracking-wide leading-relaxed">
            Local-first intelligence orchestration. Build production-grade architectures entirely on-device.
          </p>
          <form onSubmit={startPipeline} className="w-full max-w-2xl relative flex items-center bg-[#0A0A0A] border border-white/10 rounded-2xl p-2 transition-all focus-within:border-white/30">
            <input 
              value={objective} 
              onChange={e => setObjective(e.target.value)} 
              className="flex-grow bg-transparent px-6 py-4 text-lg text-white placeholder:text-white/10 focus:outline-none" 
              placeholder="e.g. Design a high-performance analytics dashboard..." 
            />
            <button type="submit" className="w-12 h-12 bg-white text-black hover:bg-white/90 rounded-xl flex items-center justify-center transition-all">
              <ArrowRight size={20} />
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <div className="flex h-screen w-screen bg-[#050505] overflow-hidden relative text-white">
      <header className="absolute top-0 left-0 w-full h-16 flex justify-between items-center px-6 z-50 border-b border-white/5 bg-[#050505]/80 backdrop-blur-xl">
        <div className="flex items-center gap-4">
          <button onClick={toggleSidebar} className="p-2 text-white/40 hover:text-white rounded-lg">
            {isSidebarOpen ? <PanelLeftClose size={20} /> : <PanelLeftOpen size={20} />}
          </button>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-white flex items-center justify-center shadow-[0_0_20px_rgba(255,255,255,0.2)]">
              <div className="w-1.5 h-1.5 bg-black rounded-full" />
            </div>
            <span className="font-bold tracking-tighter text-lg">Axiom <span className="font-light opacity-50">Zero</span></span>
          </div>
        </div>
        <div className="flex items-center gap-3 text-[10px] font-mono tracking-widest text-blue-400 bg-blue-500/10 px-3 py-1.5 rounded-md border border-blue-500/20 uppercase">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" /> Local-GPU Ready
        </div>
      </header>

      <aside className={`absolute top-16 left-0 h-[calc(100vh-64px)] bg-[#080808]/90 backdrop-blur-2xl border-r border-white/5 z-40 transition-all duration-500 ${isSidebarOpen ? 'w-64 translate-x-0' : 'w-64 -translate-x-full'}`}>
        <div className="p-4 flex flex-col gap-1 h-full">
          <div className="text-[10px] font-bold text-white/20 uppercase tracking-[0.2em] px-2 mb-2 mt-4">Workspace</div>
          <button onClick={clearWorkspace} className="flex items-center gap-3 px-3 py-2 text-white/60 hover:text-white hover:bg-white/5 rounded-lg text-sm transition-all">
            <Trash2 size={16} /> Clear Environment
          </button>
          
          <div className="text-[10px] font-bold text-white/20 uppercase tracking-[0.2em] px-2 mb-2 mt-8">Agent Swarm</div>
          <button onClick={() => addAgent('Researcher')} className="flex items-center justify-between px-3 py-2 text-white/60 hover:text-white hover:bg-white/5 rounded-lg text-sm group border border-transparent hover:border-purple-500/20">
            <div className="flex items-center gap-3"><Search size={16} className="text-purple-400" /> Researcher</div>
            <Plus size={14} className="opacity-0 group-hover:opacity-100" />
          </button>
          <button onClick={() => addAgent('Coder')} className="flex items-center justify-between px-3 py-2 text-white/60 hover:text-white hover:bg-white/5 rounded-lg text-sm group border border-transparent hover:border-blue-500/20">
            <div className="flex items-center gap-3"><Code2 size={16} className="text-blue-400" /> Coder Agent</div>
            <Plus size={14} className="opacity-0 group-hover:opacity-100" />
          </button>
          <button onClick={() => addAgent('Designer')} className="flex items-center justify-between px-3 py-2 text-white/60 hover:text-white hover:bg-white/5 rounded-lg text-sm group border border-transparent hover:border-pink-500/20">
            <div className="flex items-center gap-3"><Paintbrush size={16} className="text-pink-400" /> Designer UI</div>
            <Plus size={14} className="opacity-0 group-hover:opacity-100" />
          </button>
          
          <div className="mt-auto p-2">
            <button className="flex items-center gap-3 px-3 py-2 text-white/30 hover:text-white rounded-lg text-xs">
              <Settings size={14} /> System Preferences
            </button>
          </div>
        </div>
      </aside>

      <div className={`flex-grow h-full flex flex-col transition-all duration-500 ${isSidebarOpen ? 'ml-64 w-[calc(100vw-256px)]' : 'ml-0 w-screen'}`}>
        <div className="flex-grow h-[55%] relative pt-16">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            nodeTypes={nodeTypes}
            fitView
          >
            <Background variant={BackgroundVariant.Dots} gap={20} color="#ffffff05" />
            <Controls className="bg-white/5 border-white/10 fill-white !shadow-none" />
          </ReactFlow>
        </div>

        <div className="h-[45%] bg-[#0A0A0A]/95 backdrop-blur-3xl border-t border-white/10 z-40 flex flex-col shadow-[0_-30px_60px_rgba(0,0,0,0.8)] relative">
          <div className="flex items-center justify-between px-6 py-3 border-b border-white/5 bg-black/40 shrink-0">
            <div className="flex items-center gap-4 flex-grow max-w-4xl">
              <TerminalSquare size={16} className="text-white/20" />
              <input 
                value={objective} 
                onChange={e => setObjective(e.target.value)}
                className="bg-transparent border-none py-1 text-sm w-full focus:outline-none text-white font-light placeholder:text-white/10"
                placeholder="Adjust mission parameters..."
              />
            </div>
            <div className="flex items-center gap-3">
              <button onClick={exportToPDF} className="flex items-center gap-2 px-4 py-1.5 text-[10px] font-bold uppercase tracking-widest text-white/40 hover:text-white border border-white/10 rounded-md transition-all">
                <Download size={14} /> Export Asset
              </button>
              <button 
                onClick={runWorkflow} 
                disabled={isRunning}
                className={`flex items-center gap-2 px-6 py-2 text-[10px] font-bold uppercase tracking-widest rounded-md transition-all 
                  ${isRunning ? 'bg-white/5 text-white/20' : 'bg-white text-black hover:bg-white/90 shadow-[0_0_30px_rgba(255,255,255,0.2)]'}
                `}
              >
                <Play size={14} className={isRunning ? 'animate-pulse' : ''} /> {isRunning ? 'In Progress' : 'Execute Swarm'}
              </button>
            </div>
          </div>

          <div className="flex items-center px-4 bg-black/20 border-b border-white/5 overflow-x-auto shrink-0 scrollbar-hide">
            <button 
              onClick={() => setActiveTab('workflow')}
              className={`px-5 py-3 text-[10px] font-bold tracking-widest uppercase border-b-2 transition-all whitespace-nowrap
                ${activeTab === 'workflow' ? 'border-white text-white' : 'border-transparent text-white/20 hover:text-white/40'}
              `}
            >
              System Logs
            </button>
            {nodes.map(node => (
              <button 
                key={node.id} 
                onClick={() => setActiveTab(node.id)}
                className={`px-5 py-3 text-[10px] font-bold tracking-widest uppercase border-b-2 transition-all whitespace-nowrap flex items-center gap-2
                  ${activeTab === node.id ? 'border-blue-500 text-blue-400' : 'border-transparent text-white/20 hover:text-white/40'}
                `}
              >
                <ChevronRight size={10} className={activeTab === node.id ? 'text-blue-500' : 'text-transparent'} />
                {node.data.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-8 custom-scrollbar relative">
            <div className="max-w-5xl mx-auto">
              {activeTab === 'workflow' ? (
                <div className="font-mono text-sm space-y-2">
                  {logs.map((log, i) => (
                    <div key={i} className={log.includes('completed') ? 'text-emerald-400/80' : log.includes('Awaiting') ? 'text-white/20' : 'text-white/60'}>
                      {log}
                    </div>
                  ))}
                  {isRunning && <div className="text-blue-500 animate-pulse mt-4 font-bold tracking-tighter uppercase text-xs">&gt; [Swarm Active] Context synchronization in progress...</div>}
                </div>
              ) : !nodes.find(n => n.id === activeTab)?.data.result ? (
                <div className="h-full flex items-center justify-center flex-col gap-4 py-20 text-white/10 select-none">
                  <TerminalSquare size={40} strokeWidth={1} />
                  <p className="font-mono text-xs uppercase tracking-[0.4em]">No payload extracted yet</p>
                </div>
              ) : (
                <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 prose prose-invert max-w-none">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      code({node, inline, className, children, ...props}: any) {
                        const match = /language-(\w+)/.exec(className || '');
                        return !inline && match ? (
                          <div className="rounded-2xl overflow-hidden my-8 border border-white/10 shadow-2xl">
                            <div className="bg-[#111] px-5 py-3 text-[10px] uppercase font-bold text-white/30 border-b border-white/5 flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <div className="w-2.5 h-2.5 rounded-full bg-red-500/20" />
                                <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/20" />
                                <div className="w-2.5 h-2.5 rounded-full bg-green-500/20" />
                                <span className="ml-2 tracking-widest">{match[1]}</span>
                              </div>
                            </div>
                            <SyntaxHighlighter
                              style={vscDarkPlus as any}
                              language={match[1]}
                              PreTag="div"
                              customStyle={{ margin: 0, background: '#050505', padding: '1.5rem', fontSize: '13px', lineHeight: '1.6' }}
                              {...props}
                            >
                              {String(children).replace(/\n$/, '')}
                            </SyntaxHighlighter>
                          </div>
                        ) : (
                          <code className="bg-white/10 text-white/80 px-1.5 py-0.5 rounded font-mono text-[12px] border border-white/5" {...props}>
                            {children}
                          </code>
                        );
                      },
                      h1: (p) => <h1 className="text-3xl font-medium text-white mb-8 border-b border-white/5 pb-4 tracking-tighter" {...p}/>,
                      h2: (p) => <h2 className="text-xl font-medium text-white/90 mt-12 mb-6" {...p}/>,
                      h3: (p) => <h3 className="text-sm font-bold text-blue-400 mt-8 mb-4 uppercase tracking-[0.2em]" {...p}/>,
                      p: (p) => <p className="text-white/60 mb-6 leading-relaxed text-[15px] font-light" {...p}/>,
                      li: (p) => <li className="text-white/50 mb-3 list-disc ml-6 leading-relaxed font-light" {...p}/>,
                      table: (p) => <div className="overflow-x-auto my-8 border border-white/10 rounded-2xl"><table className="w-full text-left" {...p} /></div>,
                      th: (p) => <th className="bg-white/5 px-6 py-4 font-semibold text-white/80 text-xs uppercase tracking-wider border-b border-white/10" {...p} />,
                      td: (p) => <td className="px-6 py-4 text-white/40 text-sm border-b border-white/5" {...p} />
                    }}
                  >
                    {nodes.find(n => n.id === activeTab)?.data.result}
                  </ReactMarkdown>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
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