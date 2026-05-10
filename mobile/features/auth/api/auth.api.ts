import client from '@core/api/client';
import { LoginResponse } from '@features/auth/types/auth.types';

export async function login(data: {schoolKeyword: string, username: string, password: string}): Promise<LoginResponse> {
  const {schoolKeyword, username, password} = data;
  
  const response = await client.post<LoginResponse>('/auth/login', {
    schoolKeyword,
    loginId: username,
    password,
  });

  if (!response.data.ok) {
    throw new Error(response.data.error || 'Login failed - check credentials');
  }

  return response.data;
}
