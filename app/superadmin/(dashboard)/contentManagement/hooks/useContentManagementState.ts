"use client";

import { useState, useMemo, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import type { ClassSubjectWithContent } from "@/lib/contentMetadata/data";
import type { SelectedSubjectClass } from "../components/SubjectSidebar";

type Book = ClassSubjectWithContent["books"][number];

interface UseContentManagementStateOptions {
  contentManagementPath?: string;
}

function getInitialStateFromUrl(classSubjects: ClassSubjectWithContent[]) {
  if (typeof window === "undefined") return { bookId: null, subjectClass: null };
  
  const params = new URLSearchParams(window.location.search);
  const bookIdParam = params.get("bookId");
  
  if (!bookIdParam) return { bookId: null, subjectClass: null };
  
  const bookId = parseInt(bookIdParam, 10);
  if (isNaN(bookId)) return { bookId: null, subjectClass: null };
  
  for (const cs of classSubjects) {
    const book = cs.books.find((b) => b.id === bookId);
    if (book) {
      return {
        bookId,
        subjectClass: {
          classId: cs.class.id,
          className: cs.class.name,
          subjectId: cs.subject.id,
          subjectName: cs.subject.name,
        } as SelectedSubjectClass,
      };
    }
  }
  
  return { bookId: null, subjectClass: null };
}

export function useContentManagementState(
  classSubjects: ClassSubjectWithContent[],
  options: UseContentManagementStateOptions = {}
) {
  const { contentManagementPath = "/superadmin/contentManagement" } = options;
  const router = useRouter();
  const searchParams = useSearchParams();

  // Initialize state from URL using lazy initializer to avoid setState in effect
  const initialState = useMemo(() => getInitialStateFromUrl(classSubjects), [classSubjects]);
  
  const [selectedSubjectClass, setSelectedSubjectClass] =
    useState<SelectedSubjectClass | null>(initialState.subjectClass);
  const [subjectSearch, setSubjectSearch] = useState("");
  const [isSubjectOpen, setSubjectOpen] = useState(true);
  const [selectedBookId, setSelectedBookId] = useState<number | null>(initialState.bookId);

  const topicIdParam = searchParams.get("topicId");
  const parsedTopicId = topicIdParam ? parseInt(topicIdParam, 10) : null;

  // Group subjects by class
  const grouped = useMemo(() => {
    const map = new Map<
      number,
      {
        id: number;
        name: string;
        subjects: Map<number, { id: number; name: string }>;
      }
    >();

    classSubjects.forEach((cs) => {
      const classId = cs.class.id;
      const className = cs.class.name;
      const subjectId = cs.subject.id;
      const subjectName = cs.subject.name;

      if (!map.has(classId)) {
        map.set(classId, {
          id: classId,
          name: className,
          subjects: new Map(),
        });
      }
      map.get(classId)!.subjects.set(subjectId, {
        id: subjectId,
        name: subjectName,
      });
    });

    return map;
  }, [classSubjects]);

  // Filter grouped by search
  const filteredGrouped = useMemo(() => {
    if (!subjectSearch) return grouped;

    const filtered = new Map<
      number,
      {
        id: number;
        name: string;
        subjects: Map<number, { id: number; name: string }>;
      }
    >();

    grouped.forEach((classData, classId) => {
      const filteredSubjects = new Map<number, { id: number; name: string }>();
      classData.subjects.forEach((subject, subjectId) => {
        if (
          subject.name.toLowerCase().includes(subjectSearch.toLowerCase()) ||
          classData.name.toLowerCase().includes(subjectSearch.toLowerCase())
        ) {
          filteredSubjects.set(subjectId, subject);
        }
      });
      if (filteredSubjects.size > 0) {
        filtered.set(classId, { ...classData, subjects: filteredSubjects });
      }
    });

    return filtered;
  }, [grouped, subjectSearch]);

  // Get selected class subjects
  const selectedClassSubjects = useMemo(() => {
    if (!selectedSubjectClass) return null;
    return classSubjects.filter(
      (cs) =>
        cs.class.id === selectedSubjectClass.classId &&
        cs.subject.id === selectedSubjectClass.subjectId
    );
  }, [classSubjects, selectedSubjectClass]);

  // Get effective selected book (React Compiler will handle memoization)
  // eslint-disable-next-line react-hooks/preserve-manual-memoization
  const effectiveSelectedBook = useMemo(() => {
    if (!selectedBookId || !selectedClassSubjects) return null;

    for (const cs of selectedClassSubjects) {
      const book = cs.books.find((b) => b.id === selectedBookId);
      if (book) {
        return { book, classSubject: cs };
      }
    }
    return null;
  }, [selectedBookId, selectedClassSubjects]);

  // Handle book selection
  const handleSelectBook = useCallback(
    (book: Book, classSubject: ClassSubjectWithContent) => {
      setSelectedBookId(book.id);
      const params = new URLSearchParams();
      params.set("bookId", String(book.id));
      router.push(`${contentManagementPath}?${params.toString()}`);
    },
    [router, contentManagementPath]
  );

  // Handle back from books (go back to subject view, keep subject selection)
  const handleBackFromBooks = useCallback(() => {
    setSelectedBookId(null);
    router.push(contentManagementPath);
  }, [router, contentManagementPath]);

  // Handle back from book
  const handleBackFromBook = useCallback(() => {
    setSelectedBookId(null);
    router.push(contentManagementPath);
  }, [router, contentManagementPath]);

  // No useEffect needed - state is initialized lazily from URL

  return {
    selectedSubjectClass,
    setSelectedSubjectClass,
    selectedClassSubjects,
    effectiveSelectedBook,
    parsedTopicId,
    subjectSearch,
    setSubjectSearch,
    filteredGrouped,
    isSubjectOpen,
    setSubjectOpen,
    handleSelectBook,
    handleBackFromBooks,
    handleBackFromBook,
  };
}

export type { SelectedSubjectClass };
