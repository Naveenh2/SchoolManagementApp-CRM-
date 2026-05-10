import client from '@core/api/client';
import { AvatarData, UserAvatarSelection } from '@features/shop/types/shop-types';
import { ENV } from '@core/config/env';

const transformImageUrl = (url: string) => {
  if (!url || url.startsWith('http')) return url;
  // Strip '/api' from BASE_URL to get the root server URL
  const serverRoot = ENV.BASE_URL.replace('/api', '');
  return `${serverRoot}${url.startsWith('/') ? '' : '/'}${url}`;
};

export const shopApi = {
  getAvatars: async (): Promise<AvatarData[]> => {
    const response = await client.get('/shop/avatars');
    return (response.data as AvatarData[]).map(a => ({
      ...a,
      imageUrl: transformImageUrl(a.imageUrl)
    }));
  },

  getUserAvatars: async (userId: number, schoolId: number): Promise<{ avatar_id: string }[]> => {
    const response = await client.get('/shop/user-purchases', {
      params: { userId, schoolId: schoolId || 1 }
    });
    return response.data;
  },

  buyAvatar: async (userId: number, schoolId: number, avatarId: string): Promise<{ success: boolean; message?: string }> => {
    try {
      const response = await client.post('/shop/buy', {
        userId,
        schoolId,
        avatarId
      });
      return response.data;
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } }; message?: string };
      throw new Error(error.response?.data?.error || error.message || 'Purchase failed');
    }
  },

  selectAvatar: async (userId: number, schoolId: number, avatarId: string | null): Promise<{ success: boolean; message?: string }> => {
    try {
      const response = await client.post('/shop/select', {
        userId,
        schoolId,
        avatarId
      });
      return response.data;
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } }; message?: string };
      throw new Error(error.response?.data?.error || error.message || 'Selection failed');
    }
  },

  getStudentXp: async (userId: number, schoolId: number): Promise<number> => {
    const response = await client.get('/shop/student-xp', {
      params: { userId, schoolId }
    });
    return response.data;
  },

  getStreakFreezes: async (userId: number): Promise<number> => {
    const response = await client.get('/shop/streak-freeze', {
      params: { userId }
    });
    return response.data;
  },

  buyStreakFreeze: async (userId: number, quantity: number): Promise<{ success: boolean; message?: string; newFreezeCount: number }> => {
    try {
      const response = await client.post('/shop/streak-freeze', {
        userId,
        quantity
      });
      return response.data;
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } }; message?: string };
      throw new Error(error.response?.data?.error || error.message || 'Purchase failed');
    }
  },

  getSelectedAvatar: async (userId: number, schoolId: number): Promise<UserAvatarSelection> => {
    const response = await client.get('/shop/selected-avatar', {
      params: { userId, schoolId }
    });
    const data = response.data as UserAvatarSelection;
    return {
      ...data,
      imageUrl: data.imageUrl ? transformImageUrl(data.imageUrl) : undefined
    };
  }
};