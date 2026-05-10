/**
 * DropdownContext
 * Manages the avatar dropdown state globally so it can be closed from anywhere in the app
 */

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  ReactNode,
} from 'react';

interface DropdownContextType {
  showDropdown: boolean;
  toggleDropdown: () => void;
  closeDropdown: () => void;
  openDropdown: () => void;
}

export const DropdownContext = createContext<DropdownContextType>({
  showDropdown: false,
  toggleDropdown: () => {},
  closeDropdown: () => {},
  openDropdown: () => {},
});

export function DropdownProvider({ children }: { children: ReactNode }) {
  const [showDropdown, setShowDropdown] = useState(false);

  const toggleDropdown = useCallback(() => {
    setShowDropdown(prev => !prev);
  }, []);

  const closeDropdown = useCallback(() => {
    setShowDropdown(false);
  }, []);

  const openDropdown = useCallback(() => {
    setShowDropdown(true);
  }, []);

  return (
    <DropdownContext.Provider value={{ showDropdown, toggleDropdown, closeDropdown, openDropdown }}>
      {children}
    </DropdownContext.Provider>
  );
}

export function useDropdown() {
  return useContext(DropdownContext);
}
