import React, {
  useState,
  useCallback,
  useMemo,
  useEffect,
  useRef,
} from "react";
import * as Dialog from "@radix-ui/react-dialog";
import ReactFlow, {
  addEdge,
  Background,
  Controls,
  applyEdgeChanges,
  applyNodeChanges,
  type Connection,
  type Node as FlowNode,
  type Edge as FlowEdge,
  type OnNodesChange,
  type OnEdgesChange,
  type OnConnect,
  Handle,
  Position,
  type NodeProps,
  getBezierPath,
  type EdgeProps,
  BaseEdge,
  EdgeLabelRenderer,
} from "reactflow";
import "reactflow/dist/style.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faPlus,
  faBrain,
  faCheck,
  faTimes,
} from "@fortawesome/free-solid-svg-icons";

const EditorNode = ({ data, id }: NodeProps) => {
  const [isEditing, setIsEditing] = useState(data.isNew || false);
  const [val, setVal] = useState(data.label);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleBlur = () => {
    setIsEditing(false);
    data.onLabelChange(id, val);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleBlur();
    }
  };

  return (
    <div
      onDoubleClick={() => setIsEditing(true)}
      className={`px-5 py-3 shadow-xl rounded-2xl border-2 transition-all group/node relative ${
        data.isRoot
          ? "bg-purple-600 border-purple-400 text-white min-w-[140px]"
          : "bg-white border-purple-100 text-gray-800 min-w-[100px]"
      }`}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!w-2 !h-2 !bg-purple-300 !border-0"
      />

      <div className="flex flex-col items-center justify-center min-h-[24px]">
        {isEditing ? (
          <input
            ref={inputRef}
            value={val}
            onChange={(e) => setVal(e.target.value)}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            className="bg-transparent text-white outline-none border-b-2 border-white w-full text-center text-sm font-black tracking-tight rounded-sm px-1 py-0.5"
            style={{
              color: data.isRoot ? "white" : "#1e293b",
              borderBottomColor: data.isRoot ? "white" : "#7c3aed",
            }}
          />
        ) : (
          <div className="text-sm font-black text-center leading-tight tracking-tight px-1">
            {data.label}
          </div>
        )}
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        className="!w-2 !h-2 !bg-purple-300 !border-0"
      />

      <button
        onClick={(e) => {
          e.stopPropagation();
          data.onAddChild(id);
        }}
        className="absolute -bottom-8 left-1/2 -translate-x-1/2 w-7 h-7 bg-purple-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover/node:opacity-100 hover:bg-purple-600 transition-all shadow-lg z-50 border-4 border-white scale-90 hover:scale-100"
      >
        <FontAwesomeIcon icon={faPlus} className="w-3 h-3" />
      </button>

      {!data.isRoot && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            data.onDeleteNode(id);
          }}
          className="absolute -top-3 -right-3 w-6 h-6 bg-rose-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover/node:opacity-100 hover:bg-rose-600 transition-all shadow-md z-50 border-2 border-white scale-75 hover:scale-100"
        >
          <FontAwesomeIcon icon={faTimes} className="w-2.5 h-2.5" />
        </button>
      )}
    </div>
  );
};

const CustomEdge = ({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style = {},
  markerEnd,
  data,
}: EdgeProps) => {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  return (
    <>
      <BaseEdge
        path={edgePath}
        markerEnd={markerEnd}
        style={{ ...style, strokeWidth: 3 }}
      />
      <EdgeLabelRenderer>
        <div
          style={{
            position: "absolute",
            transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
            fontSize: 12,
            pointerEvents: "all",
          }}
          className="nodrag nopan"
        >
          <button
            className="w-5 h-5 bg-white border border-slate-200 text-rose-500 rounded-full flex items-center justify-center hover:bg-rose-50 hover:border-rose-200 shadow-sm transition-all scale-75 hover:scale-100"
            onClick={(event) => {
              event.stopPropagation();
              data.onDeleteEdge(id);
            }}
          >
            <FontAwesomeIcon icon={faTimes} className="w-2 h-2" />
          </button>
        </div>
      </EdgeLabelRenderer>
    </>
  );
};

interface MindMapEditorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData: { nodes: FlowNode[]; edges: FlowEdge[] };
  onSubmit: (data: { nodes: FlowNode[]; edges: FlowEdge[] }) => void;
}

const getNextId = () => `node_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

export function MindMapEditorDialog({
  open,
  onOpenChange,
  initialData,
  onSubmit,
}: MindMapEditorDialogProps) {
  const [nodes, setNodes] = useState<FlowNode[]>(initialData.nodes || []);
  const [edges, setEdges] = useState<FlowEdge[]>(initialData.edges || []);

  const onLabelChange = useCallback((id: string, newLabel: string) => {
    setNodes((nds) =>
      nds.map((n) =>
        n.id === id
          ? { ...n, data: { ...n.data, label: newLabel, isNew: false } }
          : n,
      ),
    );
  }, []);

  const onDeleteNode = useCallback((id: string) => {
    setNodes((nds) => nds.filter((n) => n.id !== id));
    setEdges((eds) => eds.filter((e) => e.source !== id && e.target !== id));
  }, []);

  const onDeleteEdge = useCallback((id: string) => {
    setEdges((eds) => eds.filter((e) => e.id !== id));
  }, []);

  const addChildToNode = useCallback(
    (parentId: string) => {
      setNodes((nds) => {
        const parentNode = nds.find((n) => n.id === parentId);
        if (!parentNode) return nds;

        const newNodeId = getNextId();
        const newNode: FlowNode = {
          id: newNodeId,
          type: "student",
          data: {
            label: "New Idea",
            onDeleteNode,
            onLabelChange,
            isNew: true,
          },
          position: {
            x: parentNode.position.x + (Math.random() * 240 - 120),
            y: parentNode.position.y + 140,
          },
        };

        setEdges((eds) => [
          ...eds,
          {
            id: `e-${parentId}-${newNodeId}`,
            source: parentId,
            target: newNodeId,
            type: "custom",
            data: { onDeleteEdge },
            animated: true,
            style: { stroke: "#A855F7" },
          },
        ]);

        return [...nds, newNode];
      });
    },
    [onLabelChange, onDeleteNode, onDeleteEdge],
  );

  // State is initialised fresh on every mount; parent resets by changing the `key` prop.

  const nodeTypes = useMemo(
    () => ({
      student: EditorNode,
    }),
    [],
  );

  const edgeTypes = useMemo(
    () => ({
      custom: CustomEdge,
    }),
    [],
  );

  const onNodesChange: OnNodesChange = useCallback(
    (changes) => setNodes((nds) => applyNodeChanges(changes, nds)),
    [],
  );

  const onEdgesChange: OnEdgesChange = useCallback(
    (changes) => setEdges((eds) => applyEdgeChanges(changes, eds)),
    [],
  );

  const onConnect: OnConnect = useCallback(
    (connection: Connection) =>
      setEdges((eds) =>
        addEdge(
          {
            ...connection,
            type: "custom",
            data: { onDeleteEdge },
            animated: true,
            style: { stroke: "#A855F7" },
          },
          eds,
        ),
      ),
    [onDeleteEdge],
  );

  const processedNodes = useMemo(
    () =>
      nodes.map((n) => ({
        ...n,
        type: "student",
        data: {
          ...n.data,
          onAddChild: (id: string) => addChildToNode(id),
          onDeleteNode,
          onLabelChange,
        },
      })),
    [nodes, addChildToNode, onDeleteNode, onLabelChange],
  );

  const processedEdges = useMemo(
    () =>
      edges.map((e) => ({
        ...e,
        type: "custom",
        data: { onDeleteEdge },
      })),
    [edges, onDeleteEdge],
  );

  const addNewRoot = () => {
    const id = getNextId();
    setNodes((nds) => [
      ...nds,
      {
        id,
        type: "student",
        data: {
          label: "Topic",
          onAddChild: (pid: string) => addChildToNode(pid),
          onDeleteNode,
          onLabelChange,
          isNew: true,
        },
        position: { x: 400, y: 300 },
      },
    ]);
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[100]" />
        <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[95vw] h-[90vh] bg-white rounded-3xl shadow-2xl z-[101] overflow-hidden flex flex-col border border-slate-200">
          <div className="flex items-center justify-between px-8 py-5 border-b border-slate-100">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-purple-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-purple-200">
                <FontAwesomeIcon icon={faBrain} className="w-6 h-6" />
              </div>
              <div>
                <Dialog.Title className="text-xl font-black text-slate-800 tracking-tight">
                  Mind Map Designer
                </Dialog.Title>
                <p className="text-sm text-slate-400 font-bold uppercase tracking-widest leading-none mt-1">
                  Idea Generation Tool
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={addNewRoot}
                className="px-6 h-12 rounded-2xl bg-slate-50 border border-slate-200 text-slate-600 font-black text-sm hover:bg-white hover:border-purple-200 transition-all active:scale-95 flex items-center gap-2"
              >
                <FontAwesomeIcon icon={faPlus} />
                ADD STARTING POINT
              </button>

              <div className="w-px h-8 bg-slate-100 mx-2" />

              <button
                onClick={() => onSubmit({ nodes, edges: processedEdges })}
                className="px-8 h-12 rounded-2xl bg-emerald-500 text-white font-black text-sm hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-100 active:scale-95 flex items-center gap-2"
              >
                <FontAwesomeIcon icon={faCheck} />
                INSERT TO NOTE
              </button>

              <button
                onClick={() => onOpenChange(false)}
                className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-500 hover:bg-rose-100 transition-all flex items-center justify-center shadow-sm border border-rose-100"
              >
                <FontAwesomeIcon icon={faTimes} className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="flex-1 relative bg-slate-50/50">
            <ReactFlow
              nodes={processedNodes}
              edges={processedEdges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              nodeTypes={nodeTypes}
              edgeTypes={edgeTypes}
              fitView
              className="bg-transparent"
            >
              <Background color="var(--border)" gap={30} size={1} />
              <Controls className="!left-4 !bottom-4 bg-card border-border rounded-2xl overflow-hidden shadow-2xl" />
            </ReactFlow>

            <div className="absolute top-6 left-1/2 -translate-x-1/2 px-5 py-2.5 bg-white/70 backdrop-blur-xl border border-white/50 rounded-full shadow-2xl flex items-center gap-4 z-10 pointer-events-none text-slate-800">
              <div className="flex items-center gap-2">
                <kbd className="px-2 py-0.5 bg-white text-slate-600 rounded-md border border-slate-200 text-[10px] font-black uppercase">
                  Plus (+)
                </kbd>
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                  Add Child
                </span>
              </div>
              <div className="w-1 h-1 rounded-full bg-slate-300" />
              <div className="flex items-center gap-2">
                <kbd className="px-2 py-0.5 bg-white text-slate-600 rounded-md border border-slate-200 text-[10px] font-black uppercase">
                  X
                </kbd>
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                  Delete Link/Node
                </span>
              </div>
              <div className="w-1 h-1 rounded-full bg-slate-300" />
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                  Double Click to Edit
                </span>
              </div>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

