import { createContext, useContext, useCallback, useRef } from 'react';
import { Animated } from 'react-native';

type SwipeMenuContextType = {
  progress: Animated.Value;
  open: () => void;
  close: () => void;
};

export const SwipeMenuContext = createContext<SwipeMenuContextType | null>(null);

export function useSwipeMenu() {
  const ctx = useContext(SwipeMenuContext);
  if (!ctx) throw new Error('useSwipeMenu must be inside SwipeMenuProvider');
  return ctx;
}

export function useSwipeMenuProgress() {
  const ctx = useContext(SwipeMenuContext);
  if (!ctx) return new Animated.Value(0);
  return ctx.progress;
}

export function createSwipeMenuController() {
  const progress = new Animated.Value(0);

  function open() {
    Animated.spring(progress, {
      toValue: 1,
      useNativeDriver: true,
      mass: 0.6,
      stiffness: 200,
      damping: 22,
    }).start();
  }

  function close() {
    Animated.spring(progress, {
      toValue: 0,
      useNativeDriver: true,
      mass: 0.6,
      stiffness: 260,
      damping: 28,
    }).start();
  }

  return { progress, open, close };
}
