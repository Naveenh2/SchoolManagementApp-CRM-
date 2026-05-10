/**
 * AvatarContext
 * Auto-fetches the selected avatar URL on login so the TopNavBar
 * shows the correct avatar immediately — no need to visit ShopScreen first.
 */

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  ReactNode,
} from 'react';
import { useAuth } from '@core/hooks/useAuth';
import { shopApi } from '@features/shop/api/shop.api';

interface AvatarContextType {
  avatarUrl: string | null;
  isLoading: boolean;
  setAvatarUrl: (url: string | null) => void;
}

export const AvatarContext = createContext<AvatarContextType>({
  avatarUrl: null,
  isLoading: false,
  setAvatarUrl: () => {},
});

export function AvatarProvider({ children }: { children: ReactNode }) {
  const [avatarUrl, setAvatarUrlState] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { user } = useAuth();

  const setAvatarUrl = useCallback((url: string | null) => {
    setAvatarUrlState(url);
  }, []);

  useEffect(() => {
    const userId = user?.userId;
    const schoolId = user?.schoolId ?? 1;

    let cancelled = false;

    // Handle logout
    if (!userId) {
      setAvatarUrlState(null);
      setIsLoading(false);
      return;
    }

    const fetchAvatar = async () => {
      try {
        setIsLoading(true);

        const res = await shopApi.getSelectedAvatar(userId, schoolId);

        if (!cancelled) {
          setAvatarUrlState(res.imageUrl ?? null);
        }
      } catch (err) {
        console.error('Avatar fetch failed:', err);
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    fetchAvatar();

    return () => {
      cancelled = true;
    };
  }, [user?.userId, user?.schoolId]);

  return (
    <AvatarContext.Provider value={{ avatarUrl, isLoading, setAvatarUrl }}>
      {children}
    </AvatarContext.Provider>
  );
}

export function useAvatar() {
  return useContext(AvatarContext);
}