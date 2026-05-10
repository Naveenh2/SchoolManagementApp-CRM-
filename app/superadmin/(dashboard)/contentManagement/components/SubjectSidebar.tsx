"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

export type SelectedSubjectClass = {
  classId: number;
  className: string;
  subjectId: number;
  subjectName: string;
};

type GroupedSubjects = Map<
  number,
  {
    id: number;
    name: string;
    subjects: Map<number, { id: number; name: string }>;
  }
>;

interface SubjectSidebarProps {
  grouped: GroupedSubjects;
  subjectSearch: string;
  onSubjectSearchChange: (value: string) => void;
  selectedSubjectClass: SelectedSubjectClass | null;
  onSelectSubjectClass: (selection: SelectedSubjectClass) => void;
  isSubjectOpen: boolean;
  onSubjectOpenChange: (open: boolean) => void;
  readOnly?: boolean;
  className?: string;
}

export function SubjectSidebar({
  grouped,
  subjectSearch,
  onSubjectSearchChange,
  selectedSubjectClass,
  onSelectSubjectClass,
  isSubjectOpen,
  onSubjectOpenChange,
  className = "",
}: SubjectSidebarProps) {
  const [openClasses, setOpenClasses] = useState<Set<number>>(new Set());

  const toggleClass = (classId: number) => {
    const newOpen = new Set(openClasses);
    if (newOpen.has(classId)) {
      newOpen.delete(classId);
    } else {
      newOpen.add(classId);
    }
    setOpenClasses(newOpen);
    onSubjectOpenChange(newOpen.size > 0);
  };

  const filteredGrouped = new Map<number, {
    id: number;
    name: string;
    subjects: Map<number, { id: number; name: string }>;
  }>();
  
  grouped.forEach((classData, classId) => {
    const filteredSubjects = new Map<number, { id: number; name: string }>();
    classData.subjects.forEach((subject, subjectId) => {
      const searchLower = subjectSearch.toLowerCase();
      if (
        !searchLower ||
        subject.name.toLowerCase().includes(searchLower) ||
        classData.name.toLowerCase().includes(searchLower)
      ) {
        filteredSubjects.set(subjectId, subject);
      }
    });
    if (filteredSubjects.size > 0) {
      filteredGrouped.set(classId, {
        ...classData,
        subjects: filteredSubjects,
      });
    }
  });

  return (
    <div className={`flex flex-col h-full ${className}`}>
      <div className="p-3 border-b border-border">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search subjects..."
            value={subjectSearch}
            onChange={(e) => onSubjectSearchChange(e.target.value)}
            className="pl-8"
          />
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-2">
        {Array.from(filteredGrouped.values()).map((classData) => (
          <Collapsible
            key={classData.id}
            open={openClasses.has(classData.id) || isSubjectOpen}
            onOpenChange={() => toggleClass(classData.id)}
          >
            <CollapsibleTrigger className="flex items-center w-full px-2 py-1.5 text-sm font-medium hover:bg-accent rounded-md">
              {openClasses.has(classData.id) ? (
                <ChevronDown className="h-4 w-4 mr-1 shrink-0" />
              ) : (
                <ChevronRight className="h-4 w-4 mr-1 shrink-0" />
              )}
              <span className="truncate">{classData.name}</span>
            </CollapsibleTrigger>
            <CollapsibleContent className="pl-5">
              {Array.from(classData.subjects.values()).map((subject) => (
                <button
                  key={subject.id}
                  type="button"
                  onClick={() =>
                    onSelectSubjectClass({
                      classId: classData.id,
                      className: classData.name,
                      subjectId: subject.id,
                      subjectName: subject.name,
                    })
                  }
                  className={`flex items-center w-full px-2 py-1.5 text-sm rounded-md hover:bg-accent ${
                    selectedSubjectClass?.subjectId === subject.id
                      ? "bg-accent text-accent-foreground"
                      : ""
                  }`}
                >
                  <span className="truncate">{subject.name}</span>
                </button>
              ))}
            </CollapsibleContent>
          </Collapsible>
        ))}
        {filteredGrouped.size === 0 && (
          <p className="text-sm text-muted-foreground text-center py-4">
            No subjects found
          </p>
        )}
      </div>
    </div>
  );
}
