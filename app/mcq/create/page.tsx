import { getQuestionsByTopicId } from "@/features/question-cards/actions/question.actions";
import { getAdminFlashcardsByTopicId } from "@/features/flashcard/action/admin.action";
import type { Question } from "@/features/question-cards/components/question-builder/types";
import { type Flashcard } from "@prisma/client";
import { auth } from "@/auth";
import { isPlatformContentAdminRole } from "@/lib/auth/roles";
import { redirect } from "next/navigation";
import { ContentBuilderSwitcher } from "./components/ContentBuilderSwitcher";

interface PageProps {
  searchParams: Promise<{ topicId?: string }>;
}

export default async function CreateQuestionPage({ searchParams }: PageProps) {
  const session = await auth();
  // not logged in
  if(!session) {
    redirect('/login');
  }
  if (!isPlatformContentAdminRole(session.user.role)) {
    redirect("/unauthorized");
  }
  const params = await searchParams;
  const topicId = params.topicId ? parseInt(params.topicId, 10) : null;

  if (!topicId) {
    return (
      <div className="flex items-center justify-center h-screen text-sm text-gray-500">
        No topic selected. Add <code>?topicId=your-id</code> to the URL.
      </div>
    );
  }

  const [questionsRes, flashcardsRes] = await Promise.all([
    getQuestionsByTopicId(topicId as number),
    getAdminFlashcardsByTopicId(topicId as number),
  ]);

  const questions = questionsRes as unknown as Question[];
  const flashcards = flashcardsRes.success ? (flashcardsRes.data as Flashcard[]) : [];

  return (
    <ContentBuilderSwitcher 
      topicId={topicId} 
      initialQuestions={questions} 
      initialFlashcards={flashcards} 
    />
  );
}
