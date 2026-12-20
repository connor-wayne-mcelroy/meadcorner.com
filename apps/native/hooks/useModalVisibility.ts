import { useState } from 'react';

interface UseModalVisibilityOptions {
  onOpen?: () => void;
}

export function useModalVisibility(options?: UseModalVisibilityOptions) {
  const [isVisible, setIsVisible] = useState(false);

  const open = () => {
    setIsVisible(true);
    options?.onOpen?.();
  };

  const close = () => {
    setIsVisible(false);
  };

  return { isVisible, open, close };
}

