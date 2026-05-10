import React, { useMemo, useEffect } from "react";
import { NodeViewWrapper, type NodeViewProps } from "@tiptap/react";
import ReactFlow, {
  type Node as FlowNode,
  type Edge as FlowEdge,
  type NodeProps,
  Handle,
  Position,
  useNodesInitialized,
  useReactFlow,
  ReactFlowProvider,
  BaseEdge,
  getBezierPath,
  type EdgeProps,
} from "reactflow";
import "reactflow/dist/style.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrash, faPenNib } from "@fortawesome/free-solid-svg-icons";

const PreviewNode = ({ data }: NodeProps) => {
  return (
    <div
      className={`px-4 py-2 rounded-2xl border-2 shadow-sm transition-all ${
        data.isRoot
          ? "bg-purple-600 border-purple-400 text-white shadow-purple-100"
          : "bg-white border-purple-100 text-gray-800"
      }`}
    >
      <Handle
        type="target"
        position={Position.Top}
        style={{ visibility: "hidden" }}
      />
      <div className="text-[13px] font-black text-center leading-tight whitespace-nowrap px-1 tracking-tight">
        {data.label}
      </div>
      <Handle
        type="source"
        position={Position.Bottom}
        style={{ visibility: "hidden" }}
      />
    </div>
  );
};

const PreviewEdge = ({
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style = {},
  markerEnd,
}: EdgeProps) => {
  const [edgePath] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });
  return (
    <BaseEdge
      path={edgePath}
      markerEnd={markerEnd}
      style={{ ...style, strokeWidth: 2, stroke: "#e9d5ff" }}
    />
  );
};

const PreviewFlow = ({
  nodes,
  edges,
  nodeTypes,
  edgeTypes,
}: {
  nodes: FlowNode[];
  edges: FlowEdge[];
  nodeTypes: any;
  edgeTypes: any;
}) => {
  const { fitView } = useReactFlow();
  const nodesInitialized = useNodesInitialized();

  useEffect(() => {
    if (nodesInitialized) {
      fitView({ padding: 0.3, duration: 200 });
    }
  }, [nodesInitialized, fitView, nodes]);

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      edgeTypes={edgeTypes}
      fitView
      panOnDrag={false}
      zoomOnScroll={false}
      nodesDraggable={false}
      nodesConnectable={false}
      elementsSelectable={false}
      preventScrolling={false}
      className="bg-transparent pointer-events-none"
    />
  );
};

export const MindMapCanvas = ({
  node,
  updateAttributes,
  selected,
  deleteNode,
}: NodeViewProps) => {
  const { nodes, edges } = node.attrs as {
    nodes: FlowNode[];
    edges: FlowEdge[];
  };

  const nodeTypes = useMemo(
    () => ({
      student: PreviewNode,
    }),
    [],
  );

  const edgeTypes = useMemo(
    () => ({
      custom: PreviewEdge,
    }),
    [],
  );

  const onEditRequest = () => {
    const event = new CustomEvent("open-mindmap-editor", {
      detail: {
        nodes,
        edges,
        callback: (data: { nodes: FlowNode[]; edges: FlowEdge[] }) => {
          updateAttributes(data);
        },
      },
    });
    window.dispatchEvent(event);
  };

  return (
    <NodeViewWrapper
      className={`relative w-full my-4 group/mindmap bg-transparent transition-all duration-300 ${
        selected ? "ring-2 ring-purple-50 rounded-2xl bg-purple-50/5" : ""
      }`}
    >
      <div className="absolute top-2 right-2 flex items-center gap-1.5 opacity-0 group-hover/mindmap:opacity-100 transition-all z-50">
        <button
          onClick={onEditRequest}
          className="flex items-center gap-2 px-3 py-1.5 text-[10px] font-black bg-white border border-slate-200 text-slate-600 hover:text-purple-600 hover:border-purple-300 rounded-xl transition-all shadow-xl active:scale-95"
        >
          <FontAwesomeIcon icon={faPenNib} className="w-2.5 h-2.5" />
          EDIT
        </button>

        <button
          onClick={() => deleteNode()}
          className="w-8 h-8 flex items-center justify-center text-rose-400 bg-white hover:bg-rose-50 hover:text-rose-600 rounded-xl transition-all shadow-xl border border-slate-100 hover:border-rose-200"
          title="Delete"
        >
          <FontAwesomeIcon icon={faTrash} className="w-3 h-3" />
        </button>
      </div>

      <div
        style={{ height: "280px" }}
        className="w-full relative bg-transparent cursor-default overflow-hidden"
      >
        <ReactFlowProvider>
          <PreviewFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
          />
        </ReactFlowProvider>

        <style jsx global>{`
          .react-flow__attribution {
            display: none !important;
          }
          .react-flow__pane {
            cursor: default !important;
          }
        `}</style>
      </div>
    </NodeViewWrapper>
  );
};

