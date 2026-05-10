
import { PracticeSetup } from "@/components/student/practice/PracticeSetup";
import { PracticeSetupSkeleton } from "@/components/student/practice/PracticeSetupSkeleton";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { getCompletedBooksAndTopics } from "@/features/student/actions/student.action";
import { Suspense } from "react";

async function PracticeContent({ studentId }: { studentId: number }) {
    const books = await getCompletedBooksAndTopics();
    return <PracticeSetup books={books} studentId={studentId} />;
}

export default async function PracticePage() {
    const session = await auth();
    if (!session?.user) redirect("/login");

    const studentId = session.user.userId;

    return (
        <div className="min-h-0 w-full overflow-x-hidden overflow-y-auto">
            <div className="max-w-4xl mx-auto">
                <Suspense fallback={<PracticeSetupSkeleton />}>
                    <PracticeContent studentId={studentId} />
                </Suspense>
            </div>
        </div>
    );
}