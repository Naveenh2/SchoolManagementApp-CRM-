import client from '@core/api/client';

export interface StudentProfile {
  name: string;
  role: string;
  avatarUrl: string | null;
}

export async function getStudentProfile(): Promise<StudentProfile> {
  const response = await client.get<{ ok: boolean; data: StudentProfile }>('/student/profile');
  return response.data.data;
}