import { NodeViewWrapper, type NodeViewProps } from "@tiptap/react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrash } from "@fortawesome/free-solid-svg-icons";
import React, { useState, useEffect, useRef } from "react";

export const ResizableImageNode = (props: NodeViewProps) => {
  const { node, updateAttributes, deleteNode, selected } = props;
  const { src, alt, title, width, align = "center" } = node.attrs;
  const [isResizing, setIsResizing] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const startResize = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsResizing(true);
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const newWidth = e.clientX - rect.left;
      if (newWidth > 100) {
        updateAttributes({ width: `${newWidth}px` });
      }
    };

    const handleMouseUp = () => {
      setIsResizing(false);
    };

    if (isResizing) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
    }

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isResizing, updateAttributes]);

  return (
    <NodeViewWrapper
      className={`relative group max-w-full transition-all inline-block align-bottom ${
        align === "left"
          ? "float-left mr-6 mb-2"
          : align === "right"
            ? "float-right ml-6 mb-2"
            : "block mx-auto text-center"
      } ${selected ? "ring-2 ring-primary rounded-xl" : ""}`}
      draggable="true"
      data-drag-handle
    >
      <div
        ref={containerRef}
        className="relative inline-block w-full h-full"
        style={{ width: width || "auto" }}
      >
        { }
        <img
          src={src}
          alt={alt}
          title={title}
          className={`h-auto rounded-xl object-contain inline-block ${
            isResizing ? "opacity-80" : "opacity-100"
          }`}
          style={{ width: "100%", maxHeight: "80vh" }}
        />

        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            deleteNode();
          }}
          className="absolute top-3 right-3 bg-red-500 hover:bg-red-600 text-white w-8 h-8 rounded-xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-lg z-20 cursor-pointer pointer-events-none group-hover:pointer-events-auto"
          title="Delete Image"
        >
          <FontAwesomeIcon icon={faTrash} className="w-3.5 h-3.5" />
        </button>

        <div
          onMouseDown={startResize}
          className="absolute bottom-2 right-2 w-6 h-6 bg-white border border-gray-200 shadow-md rounded-lg cursor-nwse-resize opacity-0 group-hover:opacity-100 hover:border-primary hover:bg-purple-50 transition-all z-20 flex items-center justify-center pointer-events-none group-hover:pointer-events-auto"
          title="Drag to resize"
        >
          <div className="w-2 h-2 bg-gray-400 rounded-full pointer-events-none" />
        </div>

        <div className="absolute inset-0 border-2 border-transparent group-hover:border-gray-200 rounded-xl pointer-events-none transition-colors" />
      </div>
    </NodeViewWrapper>
  );
};

