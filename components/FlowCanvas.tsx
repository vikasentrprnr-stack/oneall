"use client";

import React, { useEffect, useCallback } from 'react';
import ReactFlow, { 
  Background, 
  Controls, 
  BackgroundVariant, 
  addEdge, 
  Connection, 
  Edge, 
  Node, // Import Node here
  useEdgesState 
} from 'reactflow';
import 'reactflow/dist/style.css';
import { useStore } from '../store/useStore';
import AgentNode from './AgentNode';

const nodeTypes = { agent: AgentNode };

// Explicitly type this array as Node[]
const initialNodes: Node[] = [
  { id: '1', type: 'agent', position: { x: 50, y: 150 }, data: { label: 'Ideate Agent', status: 'idle' } },
  { id: '2', type: 'agent', position: { x: 350, y: 150 }, data: { label: 'Integrate Agent', status: 'idle' } },
  { id: '3', type: 'agent', position: { x: 650, y: 150 }, data: { label: 'Instantiate Agent', status: 'idle' } },
];

export default function FlowCanvas() {
  const { nodes, setNodes, setSelectedNode } = useStore();
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);

  // Sync initial nodes to store on mount
  useEffect(() => {
    setNodes(initialNodes);
  }, [setNodes]);

  // Expose edges to the global window object for the store's execution logic
  useEffect(() => {
    (window as any).flowEdges = edges;
  }, [edges]);

  // Handle drawing lines
  const onConnect = useCallback(
    (params: Connection) => setEdges((eds) => 
      addEdge({ 
        ...params, 
        animated: true, 
        style: { stroke: '#3b82f6', strokeWidth: 2 } 
      }, eds)
    ),
    [setEdges]
  );

  // Handle clicking a node to view its intelligence in the sidebar
  const onNodeClick = useCallback((event: React.MouseEvent, node: any) => {
    setSelectedNode(node.id);
  }, [setSelectedNode]);

  // Handle clicking the background to deselect
  const onPaneClick = useCallback(() => {
    setSelectedNode(null);
  }, [setSelectedNode]);

  return (
    <div className="w-full h-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={(changes) => setNodes(nodes)} // Keep store in sync during drag
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={onNodeClick}
        onPaneClick={onPaneClick}
        fitView
      >
        <Background 
          variant={BackgroundVariant.Dots} 
          gap={20} 
          color="rgba(255,255,255,0.05)" 
        />
        <Controls className="bg-white/5 border-white/10 fill-white !shadow-none" />
      </ReactFlow>
    </div>
  );
}