export interface UpdateAccuracyParams {
  studentId: number;
  topicId: number;
  /** Stored accuracy fraction 0–1 (Prisma Decimal-compatible). */
  accuracy: number;
  classSubjectId?: number;
  simulatedDate?: string;
}
