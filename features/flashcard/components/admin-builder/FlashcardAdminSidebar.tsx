"use client";

import { useState, useRef, useEffect } from "react";
import { Plus, Pencil, Trash2, MoreVertical, Layers } from "lucide-react";
import { Flashcard } from "@prisma/client";
import { JSONContent } from "@tiptap/core";

interface FlashcardAdminSidebarProps {
  flashcards: Flashcard[];
  selectedId: number | null;
  onStartCreate: () => void;
  onEditFlashcard: (flashcard: Flashcard) => void;
  onDeleteFlashcard: (id: number) => void;
}

function extractPlainText(json: JSONContent): string {
  if (!json || !json.content) return "Untitled Flashcard";
  const texts: string[] = [];
  function walk(node: JSONContent) {
    if (node.type === "text") texts.push(node.text ?? "");
    if (node.content) node.content.forEach(walk);
  }
  walk(json);
  return texts.join("").trim().slice(0, 60) || "Untitled Flashcard";
}

export function FlashcardAdminSidebar({
  flashcards,
  selectedId,
  onStartCreate,
  onEditFlashcard,
  onDeleteFlashcard,
}: FlashcardAdminSidebarProps) {
  return (
    <div className="flex flex-col gap-1 p-2">
      <div className="border rounded-md">
        {/* Section Header */}
        <div className="flex items-center justify-between px-3 py-2 bg-muted/40 cursor-default select-none border-b">
          <div className="flex items-center gap-1.5 text-sm font-medium flex-1 text-left">
            <Layers className="h-4 w-4 text-blue-500" />
            Flashcards
            <span className="ml-1 text-sm text-gray-400">
              ({flashcards.length})
            </span>
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation();
              onStartCreate();
            }}
            className="p-1 rounded hover:bg-muted text-gray-500 hover:text-gray-900"
            title="Create new Flashcard"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Question List */}
        <div className="flex flex-col -overflow-y-auto max-h-[calc(100vh-140px)]">
          {flashcards.length === 0 && (
            <p className="px-3 py-4 text-sm text-gray-400 text-center">
              No flashcards yet. Click + to create one.
            </p>
          )}
          {flashcards.map((f) => (
            <FlashcardRow
              key={f.id}
              flashcard={f}
              isSelected={f.id === selectedId}
              onEdit={onEditFlashcard}
              onDelete={onDeleteFlashcard}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

interface FlashcardRowProps {
  flashcard: Flashcard;
  isSelected: boolean;
  onEdit: (f: Flashcard) => void;
  onDelete: (id: number) => void;
}

function FlashcardRow({
  flashcard,
  isSelected,
  onEdit,
  onDelete,
}: FlashcardRowProps) {
  const preview = extractPlainText(flashcard.question as JSONContent);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    if (menuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () =>
        document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [menuOpen]);

  // Click row to edit immediately
  const handleRowClick = () => {
    onEdit(flashcard);
  };

  const handleMenuClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setMenuOpen(!menuOpen);
  };

  const handleEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    onEdit(flashcard);
    setMenuOpen(false);
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete(flashcard.id);
    setMenuOpen(false);
  };

  return (
    <div
      className={`flex items-center gap-2 px-3 py-2 text-sm border-b last:border-b-0 group cursor-pointer transition-colors
        ${isSelected ? "bg-blue-50 border-l-2 border-l-blue-500" : "hover:bg-muted/50 border-l-2 border-l-transparent"}`}
      onClick={handleRowClick}
    >
      <span
        className="flex-1 truncate"
        title={preview}
      >
        {preview}
      </span>

      {/* Menu Container */}
      <div ref={menuRef} className="relative shrink-0">
        {/* Kebab Menu Icon */}
        <button
          onClick={handleMenuClick}
          className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-muted text-gray-400 hover:text-gray-700 transition-opacity duration-150"
          title="Actions"
        >
          <MoreVertical className="h-3.5 w-3.5" />
        </button>

        {/* Dropdown Menu */}
        {menuOpen && (
          <div className="absolute right-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg z-100 min-w-max">
            <button
              onClick={handleEdit}
              className="flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors duration-100 border-b border-gray-100 cursor-pointer"
            >
              <Pencil className="h-3 w-3 text-gray-400" />
              Edit
            </button>
            <button
              onClick={handleDelete}
              className="flex items-center gap-2 w-full px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors duration-100 cursor-pointer"
            >
              <Trash2 className="h-3 w-3 text-red-400" />
              Delete
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
