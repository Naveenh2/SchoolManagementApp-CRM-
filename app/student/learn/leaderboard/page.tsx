import { StudentLeaderboardClient } from "@/components/student/leaderboard/StudentLeaderboardClient";

export default function Page() {
  return <StudentLeaderboardClient requireClassSubjectIdInUrl scope="subject" />;
}
