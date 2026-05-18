import { createContext, useContext } from 'react';
import { Animated, Platform } from 'react-native';

type SwipeMenuContextType = {
  progress: Animated.Value;
  open: () => void;
  close: () => void;
};

export const SwipeMenuContext = createContext<SwipeMenuContextType | null>(null);

export function useSwipeMenu() {
  const ctx = useContext(SwipeMenuContext);
  if (!ctx) throw new Error('useSwipeMenu must be inside SwipeMenuContext.Provider');
  return ctx;
}

const DRIVER = Platform.OS !== 'web';

export function createSwipeMenuController() {
  const progress = new Animated.Value(0);

  function open() {
    Animated.spring(progress, {
      toValue: 1,
      useNativeDriver: DRIVER,
      mass: 0.6,
      stiffness: 200,
      damping: 22,
    }).start();
  }

  function close() {
    Animated.spring(progress, {
      toValue: 0,
      useNativeDriver: DRIVER,
      mass: 0.6,
      stiffness: 260,
      damping: 28,
    }).start();
  }

  return { progress, open, close };
}
