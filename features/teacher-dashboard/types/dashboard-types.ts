export interface AssignedClassSubject {
  id: number;
  class_subject_id: number;
  student_count: number;
  accuracy: number;
  progress: number;
  class: {
    id: number;
    name: string;
  };
  subject: {
    id: number;
    name: string;
  };
}

export interface UniqueClass {
  id: number;
  name: string;
  accuracy: number;
  progress: number;
}

export interface UniqueSubject {
  id: number;
  name: string;
  accuracy: number;
  progress: number;
}

export interface TopStudent {
  id: number;
  name: string;
  totalXp: number;
  subjectName?: string;
  className?: string;
}

export interface UnderperformingStudent {
  id: number;
  name: string;
  totalXp: number;
  subjectName?: string;
  className?: string;
}

export interface WeakTopic {
  id: number;
  title: string;
  accuracy: number;
  className: string;
  subjectName: string;
}

export interface RecentActivity {
  id: string; // unique key
  studentName: string;
  action: string;
  target: string;
  timestamp: string | Date | null;
}

export interface TeacherDashboardData {
  teacherName: string;
  totalEnrolledStudents: number;
  assignedSubjects: AssignedClassSubject[];
  uniqueClasses: UniqueClass[];
  uniqueSubjects: UniqueSubject[];
  activeStudentsToday: number;
  topStudents: TopStudent[];
  underperformingStudents: UnderperformingStudent[];
  weakTopics: WeakTopic[];
  recentActivity: RecentActivity[];
  overallAccuracy: number;
}
