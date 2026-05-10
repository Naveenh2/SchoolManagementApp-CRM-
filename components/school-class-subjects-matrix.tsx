"use client";

import { useState, useTransition } from "react";
import { updateSchoolClassSubjects } from "@/features/schoolManagement/actions/actions";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type ClassType = {
  id: number;
  name: string;
};

type SubjectType = {
  id: number;
  name: string;
  board_id: number;
};

type BoardType = {
  id: number;
  name: string;
};

type ClassSubjectType = {
  id: number;
  class_id: number;
  subject_id: number;
};

type SchoolClassSubjectType = {
  schoolId: number;
  classSubjectId: number;
};

type PropsType = {
  schoolId: number;
  classes: ClassType[];
  subjects: SubjectType[];
  classSubjects: ClassSubjectType[];
  boards: BoardType[];
  initialSchoolClassSubjects: SchoolClassSubjectType[];
};

export default function SchoolClassSubjectsMatrix({
  schoolId,
  classes,
  subjects,
  classSubjects,
  boards,
  initialSchoolClassSubjects,
}: PropsType) {
  const [selectedBoardId, setSelectedBoardId] = useState<number | null>(
    boards.length > 0 ? boards[0].id : null
  );
  const initialSelectedPairs = initialSchoolClassSubjects
    .map((scs) => {
      // Find matching class_subject from the join array
      const cs = classSubjects.find((c) => c.id === scs.classSubjectId);
      return {
        class_id: cs?.class_id || 0,
        subject_id: cs?.subject_id || 0,
      };
    })
    .filter((pair) => pair.class_id !== 0);

  const [selectedPairs, setSelectedPairs] =
    useState<{ class_id: number; subject_id: number }[]>(initialSelectedPairs);
  const [isPending, startTransition] = useTransition();
  const [statusMessage, setStatusMessage] = useState<"idle" | "success" | "error">("idle");

  const isPairSelected = (classId: number, subjectId: number) => {
    return selectedPairs.some((p) => p.class_id === classId && p.subject_id === subjectId);
  };

  const isClassSubjectValid = (classId: number, subjectId: number) => {
    return classSubjects.some((cs) => cs.class_id === classId && cs.subject_id === subjectId);
  };

  const filteredSubjects = selectedBoardId 
    ? subjects.filter(s => s.board_id === selectedBoardId) 
    : [];

  const handleCheckbox = (classId: number, subjectId: number, checked: boolean) => {
    if (checked) {
      setSelectedPairs((prev) => [...prev, { class_id: classId, subject_id: subjectId }]);
    } else {
      setSelectedPairs((prev) =>
        prev.filter((p) => !(p.class_id === classId && p.subject_id === subjectId)),
      );
    }
  };

  const handleColumnToggle = (classId: number, checked: boolean) => {
    if (checked) {
      const newPairs = filteredSubjects
        .filter((s) => isClassSubjectValid(classId, s.id))
        .map((s) => ({ class_id: classId, subject_id: s.id }));
      setSelectedPairs((prev) => {
        const combined = [...prev, ...newPairs];
        // remove duplicates
        const unique: { class_id: number; subject_id: number }[] = [];
        const seen = new Set<string>();
        for (const p of combined) {
          const key = `${p.class_id}-${p.subject_id}`;
          if (!seen.has(key)) {
            seen.add(key);
            unique.push(p);
          }
        }
        return unique;
      });
    } else {
      const filteredSubjectIds = new Set(filteredSubjects.map(s => s.id));
      setSelectedPairs((prev) => prev.filter((p) => !(p.class_id === classId && filteredSubjectIds.has(p.subject_id))));
    }
  };

  const handleSubmit = () => {
    startTransition(async () => {
      setStatusMessage("idle");
      const result = await updateSchoolClassSubjects(schoolId, selectedPairs);
      if (result.success) {
        setStatusMessage("success");
      } else {
        setStatusMessage("error");
      }
      setTimeout(() => setStatusMessage("idle"), 3000);
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4 bg-muted/30 p-4 rounded-lg border border-dashed">
        <label htmlFor="board-select" className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
          Select Board
        </label>
        <select
          id="board-select"
          className="bg-background border border-input h-10 px-3 py-2 rounded-md focus:outline-none focus:ring-2 focus:ring-ring text-sm min-w-[200px]"
          value={selectedBoardId || ""}
          onChange={(e) => setSelectedBoardId(Number(e.target.value))}
        >
          {boards.map((board) => (
            <option key={board.id} value={board.id}>
              {board.name}
            </option>
          ))}
        </select>
      </div>

      <div className="rounded-md border shadow-sm overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead className="w-50 border-r font-bold">Subject</TableHead>
              {classes.map((cls) => (
                <TableHead key={cls.id} className="border-r last:border-r-0 text-center font-bold">
                  <label className="flex items-center justify-center gap-2 cursor-pointer hover:text-primary transition-colors">
                    <Checkbox
                      checked={
                        filteredSubjects.length > 0 && 
                        filteredSubjects
                          .filter(s => isClassSubjectValid(cls.id, s.id))
                          .every((s) => isPairSelected(cls.id, s.id))
                      }
                      onCheckedChange={(checked) => handleColumnToggle(cls.id, checked === true)}
                    />
                    {cls.name.toUpperCase()}
                  </label>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredSubjects.length > 0 ? (
              filteredSubjects.map((subject) => (
                <TableRow key={subject.id} className="hover:bg-muted/30 transition-colors">
                  <TableCell className="font-medium border-r bg-muted/20">{subject.name}</TableCell>
                  {classes.map((cls) => (
                    <TableCell
                      key={`${cls.id}-${subject.id}`}
                      className="text-center border-r last:border-r-0"
                    >
                      {isClassSubjectValid(cls.id, subject.id) ? (
                        <Checkbox
                          checked={isPairSelected(cls.id, subject.id)}
                          onCheckedChange={(checked) =>
                            handleCheckbox(cls.id, subject.id, checked === true)
                          }
                        />
                      ) : (
                        <div className="text-muted-foreground/30 text-xs">-</div>
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={classes.length + 1} className="h-24 text-center text-muted-foreground">
                  No subjects found for the selected board.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex justify-end items-center gap-4">
        {statusMessage === "success" && (
          <div className="text-green-600 text-sm font-medium bg-green-50 px-3 py-1.5 rounded-md border border-green-200 transition-opacity">
            Subjects Assigned Successfully
          </div>
        )}
        {statusMessage === "error" && (
          <div className="text-red-600 text-sm font-medium bg-red-50 px-3 py-1.5 rounded-md border border-red-200 transition-opacity">
            Failed to assign subjects
          </div>
        )}
        <Button onClick={handleSubmit} disabled={isPending} variant="default">
          {isPending ? "Saving..." : "Save Changes"}
        </Button>
      </div>
    </div>
  );
}
