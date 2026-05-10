export interface User {
  id: string;
  userId: number;
  schoolId: number;
  name?: string;
  role: string;
  mustChangePassword: boolean;
  twoFactorPending: boolean;
}


export interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (data: {schoolKeyword: string, username: string, password: string}) => Promise<void>;
  logout: () => Promise<void>;
}

export interface LoginResponse {
  ok: boolean;
  url?: string;
  error?: string;
  user?: User;
  token?: string;
}
