'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { PanelRightOpen, X } from 'lucide-react';

interface ResizableSidebarProps {
  children: React.ReactNode;
  defaultWidth?: number;
  minWidth?: number;
  maxWidth?: number;
}

export default function ResizableSidebar({
  children,
  defaultWidth = 350,
  minWidth = 280,
  maxWidth = 500,
}: ResizableSidebarProps) {
  const [width, setWidth] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('sidebarWidth');
      if (saved) {
        const w = parseInt(saved, 10);
        if (w >= minWidth && w <= maxWidth) return w;
      }
    }
    return defaultWidth;
  });
  const [isOpen, setIsOpen] = useState(() => {
    if (typeof window !== 'undefined') {
      if (window.innerWidth < 1024) return false;
      const saved = localStorage.getItem('sidebarIsOpen');
      if (saved !== null) return saved === 'true';
    }
    return true;
  });
  const [isDragging, setIsDragging] = useState(false);
  
  const sidebarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Auto-collapse on small screens
    const handleResize = () => {
      if (window.innerWidth < 1024) {
        setIsOpen(false);
      } else {
        const storedState = localStorage.getItem('sidebarIsOpen');
        if (storedState !== 'false') setIsOpen(true);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Save to localStorage when state changes and drag is over
  useEffect(() => {
    if (!isDragging) {
      localStorage.setItem('sidebarWidth', width.toString());
      localStorage.setItem('sidebarIsOpen', isOpen.toString());
    }
  }, [width, isOpen, isDragging]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault(); // Prevents text selection during drag
    setIsDragging(true);
  }, []);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging) return;
    
    // Calculate new width: viewport width - cursor X position
    // (Since sidebar is pinned to the right)
    const newWidth = document.body.clientWidth - e.clientX;
    
    if (newWidth >= minWidth && newWidth <= maxWidth) {
      setWidth(newWidth);
    } else if (newWidth < minWidth) {
      setWidth(minWidth);
    } else if (newWidth > maxWidth) {
      setWidth(maxWidth);
    }
  }, [isDragging, minWidth, maxWidth]);

  const handleMouseUp = useCallback(() => {
    if (isDragging) {
      setIsDragging(false);
    }
  }, [isDragging]);

  // Bind global mouse events for smooth dragging
  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none'; // Prevent highlighting text accidentally
    } else {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isDragging, handleMouseMove, handleMouseUp]);

  return (
    <>
      <div
        ref={sidebarRef}
        className={`relative flex-shrink-0 h-full transition-all duration-300 ease-in-out ${
          isOpen ? 'translate-x-0 opacity-100' : 'translate-x-[10px] opacity-0 absolute right-0 pointer-events-none'
        } ${isDragging ? '!transition-none' : ''}`}
        style={{ width: isOpen ? `${width}px` : '0px' }}
      >
        {/* Drag Handle Edge */}
        <div
          className="absolute left-0 top-0 bottom-0 w-2 cursor-col-resize hover:bg-purple-500/20 active:bg-purple-500/40 transition-colors z-50 flex items-center justify-center -translate-x-1/2 group"
          onMouseDown={handleMouseDown}
        >
          {/* Visual indicator (small pill) */}
          <div className="h-12 w-1 bg-gray-300 rounded-full group-hover:bg-purple-400 group-active:bg-purple-600 transition-colors opacity-0 group-hover:opacity-100" />
        </div>

        {/* Inner Content Wrapper */}
        <div className="h-full w-full relative">
          {/* Close Button */}
          <button
            onClick={() => setIsOpen(false)}
            className="absolute top-4 right-4 z-[60] p-1.5 bg-white border border-gray-200 rounded-full shadow-sm text-gray-400 hover:text-gray-800 hover:bg-gray-50 transition-all opacity-0 group-hover:opacity-100 hover:opacity-100 peer"
            title="Close badges panel"
          >
            <X size={16} />
          </button>
          
          {/* Hack to always show close button when hovering anywhere near top-right */}
          <div className="absolute top-0 right-0 w-16 h-16 z-50 group hover:[&>button]:opacity-100">
            <button
              onClick={() => setIsOpen(false)}
              className="absolute top-4 right-4 p-1.5 bg-white/90 backdrop-blur border border-gray-200 rounded-full shadow-sm text-gray-500 hover:text-gray-900 transition-all"
            >
              <X size={16} />
            </button>
          </div>
          
          <div className="h-full w-full overflow-hidden">
            {children}
          </div>
        </div>
      </div>

      {/* Re-open Toggle Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="absolute right-0 top-1/2 -translate-y-1/2 z-40 p-2 py-4 bg-white border border-r-0 border-gray-200 rounded-l-xl shadow-md text-gray-400 hover:text-purple-600 hover:bg-purple-50 transition-colors group"
          title="Open badges panel"
        >
          <PanelRightOpen size={20} className="group-hover:-translate-x-0.5 transition-transform" />
        </button>
      )}
    </>
  );
}
