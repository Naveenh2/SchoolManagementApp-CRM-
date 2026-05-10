"use client";

import { X, Check, Search } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";

interface FilterItem {
  id: number;
  label: string;
}

interface FilterDialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  items: FilterItem[];
  selectedIds: number[];
  onChange: (ids: number[]) => void;
  singleSelect?: boolean;
}

export function FilterDialog({
  isOpen,
  onClose,
  title,
  items,
  selectedIds,
  onChange,
  singleSelect = false,
}: FilterDialogProps) {
  const [search, setSearch] = useState("");

  if (!isOpen) return null;

  const filteredItems = items.filter((item) =>
    item.label.toLowerCase().includes(search.toLowerCase()),
  );

  const toggleItem = (id: number) => {
    let newSelected: number[];

    if (singleSelect) {
      onChange([id]);
    } else if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((i) => i !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md p-0 overflow-hidden bg-white gap-0 rounded-3xl" showCloseButton={false}>
        {/* Header */}
        <DialogHeader className="px-6 py-4 border-b border-gray-100 flex flex-row items-center justify-between space-y-0">
          <DialogTitle className="text-lg font-bold text-gray-800">{title}</DialogTitle>
          <DialogClose asChild>
            <Button variant="ghost" size="icon" className="text-gray-400 hover:text-gray-600 rounded-xl hover:bg-gray-50 h-8 w-8">
              <X className="w-5 h-5" />
            </Button>
          </DialogClose>
        </DialogHeader>

        {/* Search */}
        <div className="px-6 py-4 border-b border-gray-50 bg-gray-50/30">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input 
              type="text" 
              placeholder="Search options..."
              className="pl-10 pr-4 py-2 bg-white border-gray-200 rounded-xl text-sm focus-visible:ring-purple-300"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* List */}
        <ScrollArea className="h-[300px] w-full p-2">
          {singleSelect && selectedIds.length > 0 && (
             <button
              onClick={() => onChange([])}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl transition-all mb-1 hover:bg-gray-50 text-gray-600`}
            >
              <span className="text-sm font-bold">Clear Selection</span>
            </button>
          )}

          {filteredItems.map((item) => {
            const isSelected = selectedIds.includes(item.id);
              
            return (
              <button
                key={item.id}
                onClick={() => toggleItem(item.id)}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl transition-all ${
                  isSelected ? "bg-purple-50 text-primary" : "hover:bg-gray-50 text-gray-600 font-medium"
                }`}
              >
                <span className="text-sm text-left">{item.label}</span>
                {isSelected && <Check className="w-4 h-4" />}
              </button>
            );
          })}

          {filteredItems.length === 0 && (
            <div className="py-12 text-center text-gray-400 text-sm">
              No matching options found.
            </div>
          )}
        </ScrollArea>

        {/* Footer */}
        <DialogFooter className="p-4 border-t border-gray-100 bg-gray-50/50 flex gap-3 sm:justify-start">
          {!singleSelect && (
            <Button
              variant="outline"
              onClick={() => {
                 if (selectedIds.length === items.length) {
                   onChange([]);
                 } else {
                   onChange(items.map((i) => i.id));
                 }
              }}
              className="w-[120px] rounded-2xl font-bold bg-white text-gray-700 shadow-sm hover:bg-gray-50"
            >
              {selectedIds.length === items.length ? "Deselect All" : "Select All"}
            </Button>
          )}
          <Button
            onClick={onClose}
            className="flex-1 rounded-2xl font-bold bg-primary text-white hover:bg-primary/90 active:scale-[0.98] shadow-sm shadow-purple-200"
          >
            Apply Filters
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
