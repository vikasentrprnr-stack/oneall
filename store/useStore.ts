import { create } from 'zustand';
import { CreateWebWorkerMLCEngine } from "@mlc-ai/web-llm";
import { Node } from 'reactflow';

interface OneallState {
  isRunning: boolean;
  engine: any | null;
  nodes: Node[];
  selectedNodeId: string | null; 
  objective: string; 
  hasStarted: boolean; 
  isSidebarOpen: boolean; 
  activeTab: string; // Tracks the active terminal tab
  
  initEngine: () => Promise<void>;
  runWorkflow: () => Promise<void>;
  updateNode: (id: string, updates: any) => void;
  setNodes: (nodes: Node[]) => void;
  addAgent: (type: 'Researcher' | 'Coder' | 'Designer' | 'Orchestrator') => void;
  setSelectedNode: (id: string | null) => void;
  setObjective: (obj: string) => void; 
  setHasStarted: (val: boolean) => void; 
  toggleSidebar: () => void; 
  setActiveTab: (tabId: string) => void;
  clearWorkspace: () => void;
}

export const useStore = create<OneallState>((set, get) => ({
  isRunning: false,
  engine: null,
  nodes: [],
  selectedNodeId: null,
  objective: "", 
  hasStarted: false, 
  isSidebarOpen: true, 
  activeTab: 'workflow',

  setNodes: (nodes: Node[]) => set({ nodes }),
  setSelectedNode: (id: string | null) => set({ selectedNodeId: id, activeTab: id || 'workflow' }),
  setObjective: (obj: string) => set({ objective: obj }),
  setHasStarted: (val: boolean) => set({ hasStarted: val }), 
  toggleSidebar: () => set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
  setActiveTab: (tabId: string) => set({ activeTab: tabId }),
  
  clearWorkspace: () => set({ nodes: [], objective: "", activeTab: 'workflow' }),

  addAgent: (type) => {
    const id = Date.now().toString();
    const colors = {
      Researcher: 'text-purple-400 border-purple-500/50',
      Coder: 'text-blue-400 border-blue-500/50',
      Designer: 'text-pink-400 border-pink-500/50',
      Orchestrator: 'text-emerald-400 border-emerald-500/50'
    };
    
    const newNode: Node = {
      id,
      type: 'agent',
      position: { x: 250 + Math.random() * 100, y: 150 + Math.random() * 100 },
      data: { 
        label: `${type} Agent`, 
        role: type,
        status: 'idle',
        result: '',
        colorClass: colors[type]
      }
    };
    set((state) => ({ nodes: [...state.nodes, newNode], activeTab: 'workflow' }));
  },

  updateNode: (id: string, updates: any) => set((state) => ({
    nodes: state.nodes.map(n => 
      n.id === id ? { ...n, data: { ...n.data, ...updates } } : n
    )
  })),

  initEngine: async () => {
    if (get().engine) return;
    console.log("Initializing WebGPU Engine (Gemma 2 2B)...");
    const engine = await CreateWebWorkerMLCEngine(
      new Worker(new URL("../worker/ai.worker.ts", import.meta.url), { type: "module" }),
      "gemma-2-2b-it-q4f16_1-MLC",
      { initProgressCallback: (report) => console.log(report.text) }
    );
    set({ engine });
  },

  runWorkflow: async () => {
    const { engine, isRunning, updateNode, objective, nodes } = get();
    const edges = (window as any).flowEdges || [];

    if (isRunning || !engine || nodes.length === 0) return;
    set({ isRunning: true, activeTab: 'workflow' });

    const sanitizeOutput = (text: string) => {
      if (!text) return "";
      const codeBlockRegex = new RegExp('```[\\w]*\\n([\\s\\S]*?)```');
      if (text.match(codeBlockRegex)) return text; 
      return text.replace(/^(Sure|Here is|I can help|Let me know).*?\n/gi, "").trim();
    };

    try {
      const targetIds = edges.map((e: any) => e.target);
      const rootNode = nodes.find(n => !targetIds.includes(n.id)) || nodes[0];
      
      let currentNodeId: string | null = rootNode.id;
      let accumulatedContext = `USER OBJECTIVE: ${objective}\n\n`;

      while (currentNodeId) {
        updateNode(currentNodeId, { status: 'running' });
        set({ activeTab: currentNodeId }); // Auto-switch to the running agent's tab

        const currentNode = get().nodes.find(n => n.id === currentNodeId);
        const role = currentNode?.data.role || "Specialist";

        // Axiom Zero Specialized Prompting
        let systemPrompt = `You are an elite, Apple-tier ${role}. You provide highly specific, production-ready outputs. THINK STEP-BY-STEP. Output strictly in Markdown.`;
        
        if (role === 'Researcher') systemPrompt += " Your job is to research deep technical constraints, gather data, and define the exact architecture and tech stack.";
        if (role === 'Coder') systemPrompt += " Your job is to take the architectural research and write complete, bug-free, production-ready React/TypeScript code.";
        if (role === 'Designer') systemPrompt += " Your job is to take the code/structure and apply ultra-premium CSS, Framer Motion animations, and Apple-grade UI/UX principles.";

        const response = await engine.chat.completions.create({
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: `Context Pipeline:\n${accumulatedContext}\n\nExecute your ${role} task based on the pipeline data above.` }
          ],
          temperature: 0.1, 
        });

        const cleanResult = sanitizeOutput(response.choices[0].message.content || ""); 
        updateNode(currentNodeId, { status: 'completed', result: cleanResult });

        accumulatedContext += `--- DATA FROM ${role.toUpperCase()} ---\n${cleanResult}\n\n`;

        const connectingEdge = edges.find((e: any) => e.source === currentNodeId);
        currentNodeId = connectingEdge ? connectingEdge.target : null;

        await new Promise(resolve => setTimeout(resolve, 800));
      }
      set({ activeTab: 'workflow' }); // Return to workflow overview at the end
    } catch (error) {
      console.error("Pipeline Stalled:", error);
    }
    set({ isRunning: false });
  }
}));