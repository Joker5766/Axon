'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Plus, CheckCircle2, Circle, HelpCircle, RotateCcw, Move } from 'lucide-react';
import { Node, Relationship } from '@/types';

interface BranchDetailGraphProps {
  nodes: Node[];
  relationships: Relationship[];
  activeNodeId: string | null;
  onSelectNode: (node: Node) => void;
  onCreateNodeClick: () => void;
  branchName: string;
  projectId: string;
  onMergeNodes: (sourceId: string, targetId: string) => void;
}

export default function BranchDetailGraph({
  nodes,
  relationships,
  activeNodeId,
  onSelectNode,
  onCreateNodeClick,
  branchName,
  projectId,
  onMergeNodes,
}: BranchDetailGraphProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Custom positions state
  const [customPositions, setCustomPositions] = useState<Record<string, { x: number; y: number }>>({});
  
  // ID of the node currently being dragged
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  
  // Starting cursor client coordinates
  const [dragStartPos, setDragStartPos] = useState({ x: 0, y: 0 });
  
  // Starting node coordinates
  const [nodeStartPos, setNodeStartPos] = useState({ x: 0, y: 0 });
  
  // ID of the node currently hovered over during a drag (target for merge)
  const [dragOverNodeId, setDragOverNodeId] = useState<string | null>(null);
  
  // Track if drag movement actually occurred
  const [hasMoved, setHasMoved] = useState(false);

  // Load custom positions from localStorage on mount or branch change
  useEffect(() => {
    if (projectId && branchName) {
      const saved = localStorage.getItem(`axcen_node_pos_${projectId}_${branchName}`);
      if (saved) {
        try {
          setCustomPositions(JSON.parse(saved));
        } catch (e) {
          setCustomPositions({});
        }
      } else {
        setCustomPositions({});
      }
    }
  }, [projectId, branchName]);

  // Layout default positions
  const computeLayout = () => {
    if (nodes.length === 0) return { positionedNodes: [], svgWidth: 800, svgHeight: 250 };

    const nodeIds = new Set(nodes.map(n => n.id));
    const columns: Record<string, number> = {};
    
    nodes.forEach(n => {
      columns[n.id] = 0;
    });

    for (let run = 0; run < nodes.length; run++) {
      let changed = false;
      relationships.forEach(rel => {
        if (nodeIds.has(rel.fromNodeId) && nodeIds.has(rel.toNodeId)) {
          const fromCol = columns[rel.fromNodeId];
          const toCol = columns[rel.toNodeId];
          if (toCol <= fromCol) {
            columns[rel.toNodeId] = fromCol + 1;
            changed = true;
          }
        }
      });
      if (!changed) break;
    }

    const colGroups: Record<number, string[]> = {};
    nodes.forEach(n => {
      const col = columns[n.id];
      if (!colGroups[col]) colGroups[col] = [];
      colGroups[col].push(n.id);
    });

    // Node dimension and spacing bounds
    const nodeWidth = 220;
    const nodeHeight = 100;
    const colWidth = 300;
    const rowHeight = 140;
    const paddingX = 40;
    const paddingY = 40;

    let maxCol = 0;
    let maxRowSize = 0;
    const defaultPositions: Record<string, { x: number; y: number }> = {};
    
    Object.keys(colGroups).forEach(colStr => {
      const col = parseInt(colStr);
      if (col > maxCol) maxCol = col;
      
      const ids = colGroups[col];
      if (ids.length > maxRowSize) maxRowSize = ids.length;

      ids.forEach((id, row) => {
        defaultPositions[id] = {
          x: paddingX + col * colWidth,
          y: paddingY + row * rowHeight,
        };
      });
    });

    // Merge default and custom positions
    const positionedNodes = nodes.map(n => {
      const customPos = customPositions[n.id];
      const x = customPos ? customPos.x : (defaultPositions[n.id]?.x || paddingX);
      const y = customPos ? customPos.y : (defaultPositions[n.id]?.y || paddingY);
      return {
        ...n,
        x,
        y,
        width: nodeWidth,
        height: nodeHeight,
      };
    });

    // Compute wrapper boundaries, expanding for custom position overflows
    let maxXPos = paddingX * 2 + (maxCol + 1) * colWidth;
    let maxYPos = paddingY * 2 + maxRowSize * rowHeight;

    positionedNodes.forEach(node => {
      if (node.x + nodeWidth + paddingX > maxXPos) {
        maxXPos = node.x + nodeWidth + paddingX;
      }
      if (node.y + nodeHeight + paddingY > maxYPos) {
        maxYPos = node.y + nodeHeight + paddingY;
      }
    });

    return { 
      positionedNodes, 
      svgWidth: Math.max(900, maxXPos), 
      svgHeight: Math.max(250, maxYPos) 
    };
  };

  const { positionedNodes, svgWidth, svgHeight } = computeLayout();

  // Find relationships to draw
  const activeNodeIds = new Set(nodes.map(n => n.id));
  const connections = relationships
    .filter(rel => activeNodeIds.has(rel.fromNodeId) && activeNodeIds.has(rel.toNodeId))
    .map(rel => {
      const from = positionedNodes.find(n => n.id === rel.fromNodeId)!;
      const to = positionedNodes.find(n => n.id === rel.toNodeId)!;
      return {
        fromId: rel.fromNodeId,
        toId: rel.toNodeId,
        fromX: from.x + from.width,
        fromY: from.y + from.height / 2,
        toX: to.x,
        toY: to.y + to.height / 2,
      };
    });

  const getStatusStyle = (status: Node['status']) => {
    switch (status) {
      case 'COMPLETED':
        return {
          bg: 'bg-green-50 text-green-700 border-green-200',
          dot: 'bg-green-500',
          icon: <CheckCircle2 className="h-4 w-4 text-green-600" />
        };
      case 'IN_PROGRESS':
        return {
          bg: 'bg-blue-50 text-blue-700 border-blue-200',
          dot: 'bg-blue-500',
          icon: <Circle className="h-4 w-4 text-blue-500 animate-pulse" />
        };
      case 'NOT_STARTED':
      default:
        return {
          bg: 'bg-slate-100 text-slate-600 border-slate-200',
          dot: 'bg-slate-400',
          icon: <HelpCircle className="h-4 w-4 text-slate-400" />
        };
    }
  };

  // Drag and drop event handlers using PointerEvents for smooth dragging
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>, node: Node) => {
    // Only drag with left mouse button or primary touch
    if (e.button !== 0) return;
    
    // Select the node immediately
    onSelectNode(node);
    
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraggingNodeId(node.id);
    setDragStartPos({ x: e.clientX, y: e.clientY });
    setHasMoved(false);
    
    // Find initial position (custom or computed default)
    const activeNode = positionedNodes.find(n => n.id === node.id);
    const startX = activeNode ? activeNode.x : 10;
    const startY = activeNode ? activeNode.y : 10;
    
    setNodeStartPos({ x: startX, y: startY });
    
    e.stopPropagation();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>, nodeId: string) => {
    if (draggingNodeId !== nodeId) return;
    
    const deltaX = e.clientX - dragStartPos.x;
    const deltaY = e.clientY - dragStartPos.y;
    
    if (Math.abs(deltaX) > 2 || Math.abs(deltaY) > 2) {
      setHasMoved(true);
    }
    
    // Calculate new position
    const newX = Math.max(10, nodeStartPos.x + deltaX);
    const newY = Math.max(10, nodeStartPos.y + deltaY);
    
    // Update state to render immediately
    const nextPositions = {
      ...customPositions,
      [nodeId]: { x: newX, y: newY }
    };
    setCustomPositions(nextPositions);
    
    // Check if dragging over another node for merging
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const cursorCanvasX = e.clientX - rect.left + containerRef.current.scrollLeft;
      const cursorCanvasY = e.clientY - rect.top + containerRef.current.scrollTop;
      
      let hoveredNodeId: string | null = null;
      for (const node of positionedNodes) {
        if (node.id === nodeId) continue; // skip self
        
        // Bounding box of the target node
        const isOver = 
          cursorCanvasX >= node.x && 
          cursorCanvasX <= node.x + node.width && 
          cursorCanvasY >= node.y && 
          cursorCanvasY <= node.y + node.height;
          
        if (isOver) {
          hoveredNodeId = node.id;
          break;
        }
      }
      
      if (dragOverNodeId !== hoveredNodeId) {
        setDragOverNodeId(hoveredNodeId);
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>, nodeId: string) => {
    if (draggingNodeId !== nodeId) return;
    
    e.currentTarget.releasePointerCapture(e.pointerId);
    setDraggingNodeId(null);
    
    const targetMergeId = dragOverNodeId;
    setDragOverNodeId(null);
    
    if (targetMergeId && targetMergeId !== nodeId) {
      onMergeNodes(nodeId, targetMergeId);
    } else if (hasMoved) {
      // Save position only if dragging actually happened and not merging
      localStorage.setItem(`axcen_node_pos_${projectId}_${branchName}`, JSON.stringify(customPositions));
    }
  };

  const resetLayout = () => {
    setCustomPositions({});
    localStorage.removeItem(`axcen_node_pos_${projectId}_${branchName}`);
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden flex flex-col flex-1">
      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-md font-mono">{branchName}</span>
          <h2 className="text-sm font-bold text-slate-800 tracking-wide uppercase">Development Nodes</h2>
        </div>
        
        <div className="flex items-center gap-2">
          {Object.keys(customPositions).length > 0 && (
            <button
              onClick={resetLayout}
              className="flex items-center gap-1.5 px-3 py-1 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
              title="Reset nodes to auto layout"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Layout</span>
            </button>
          )}

          <button
            onClick={onCreateNodeClick}
            className="flex items-center gap-1.5 px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold shadow transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Create Node
          </button>
        </div>
      </div>

      <div 
        ref={containerRef}
        className="flex-1 overflow-auto p-4 min-h-[350px] bg-slate-50/40 relative select-none"
      >
        {nodes.length === 0 ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400 gap-2 font-medium">
            <p className="text-sm">No development nodes on this branch yet.</p>
            <button
              onClick={onCreateNodeClick}
              className="mt-1 flex items-center gap-1.5 px-3 py-1.5 border border-dashed border-slate-300 hover:border-slate-400 hover:bg-white text-slate-600 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add first node
            </button>
          </div>
        ) : (
          <div style={{ width: svgWidth, height: svgHeight }} className="relative">
            {/* SVG Connecting Tracks */}
            <svg
              style={{ width: svgWidth, height: svgHeight }}
              className="absolute inset-0 pointer-events-none"
            >
              <defs>
                <marker
                  id="arrow-node"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#94a3b8" />
                </marker>
              </defs>
              {connections.map((conn, idx) => {
                const midX = (conn.fromX + conn.toX) / 2;
                const pathData = `M ${conn.fromX} ${conn.fromY} C ${midX} ${conn.fromY}, ${midX} ${conn.toY}, ${conn.toX} ${conn.toY}`;
                return (
                  <path
                    key={idx}
                    d={pathData}
                    fill="none"
                    stroke="#cbd5e1"
                    strokeWidth="1.75"
                    markerEnd="url(#arrow-node)"
                    className="transition-colors duration-200"
                  />
                );
              })}
            </svg>

            {/* Render positioned nodes */}
            {positionedNodes.map(node => {
              const statusStyle = getStatusStyle(node.status);
              const totalTasks = node.completedWork.length + node.pendingWork.length;
              const isSelected = node.id === activeNodeId;
              const isDragOver = node.id === dragOverNodeId;

              return (
                <div
                  key={node.id}
                  onPointerDown={(e) => handlePointerDown(e, node)}
                  onPointerMove={(e) => handlePointerMove(e, node.id)}
                  onPointerUp={(e) => handlePointerUp(e, node.id)}
                  style={{
                    position: 'absolute',
                    left: node.x,
                    top: node.y,
                    width: node.width,
                    height: node.height,
                    zIndex: node.id === draggingNodeId ? 20 : 1,
                    touchAction: 'none',
                  }}
                  className={`group flex flex-col justify-between p-4 rounded-xl border bg-white shadow-xs hover:shadow-md select-none relative ${
                    node.id === draggingNodeId 
                      ? 'cursor-grabbing border-indigo-300 ring-2 ring-indigo-200/55 scale-105 shadow-lg' 
                      : 'cursor-grab border-slate-200 transition-all duration-150'
                  } ${
                    isDragOver
                      ? 'border-indigo-500 ring-2 ring-indigo-400 scale-105 shadow-lg bg-indigo-50/50'
                      : isSelected 
                        ? 'ring-2 ring-slate-800 border-transparent shadow-sm' 
                        : ''
                  }`}
                >
                  {/* Draggable handle indicator (Move icon in top left background) */}
                  <div className="absolute top-2.5 left-2.5 text-slate-300 opacity-0 group-hover:opacity-100 hover:text-slate-500 transition-opacity">
                    <Move className="h-3 w-3" />
                  </div>

                  {/* Top row: Status & Author */}
                  <div className="flex items-center justify-between">
                    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold border uppercase tracking-wider ${statusStyle.bg}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`}></span>
                      {node.status.replace('_', ' ')}
                    </span>
                    
                    <img 
                      src={node.author.avatarUrl} 
                      alt={node.author.name} 
                      title={`Created by ${node.author.name}`}
                      className="h-5 w-5 rounded-full border border-slate-100 object-cover flex-shrink-0"
                    />
                  </div>

                  {/* Node Title */}
                  <h3 className="font-bold text-xs text-slate-800 line-clamp-1 mt-1">
                    {node.title}
                  </h3>

                  {/* Drag-over Merge Indicator */}
                  {isDragOver && (
                    <div className="absolute inset-0 bg-indigo-950/80 rounded-xl flex items-center justify-center text-[10px] font-extrabold uppercase tracking-widest text-white animate-fade-in pointer-events-none">
                      🤝 Drop to Merge
                    </div>
                  )}

                  {/* Task counts & Date */}
                  <div className="flex items-center justify-between text-[10px] text-slate-400 font-semibold border-t border-slate-50 pt-2">
                    <span>
                      {totalTasks > 0 
                        ? `${node.completedWork.length}/${totalTasks} tasks`
                        : 'No tasks'
                      }
                    </span>
                    <span>
                      {new Date(node.createdAt).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
