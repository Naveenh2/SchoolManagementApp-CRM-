
import { RevisionNoteEditor } from "@/features/notes/RevisionNoteEditor";

interface NotesPanelProps {
  topicId: number;
}

export function NotesPanel({ topicId }: NotesPanelProps) {
  return <RevisionNoteEditor topicId={topicId} />;
}
