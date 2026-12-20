import { EnjoymentPromptModal } from '@/components/EnjoymentPromptModal';
import { REVIEW_CONFIG, reviewStorage } from '@/utils/reviewStorage';
import { router } from 'expo-router';
import * as StoreReview from 'expo-store-review';
import React, { useCallback, useContext, useEffect, useRef, useState } from 'react';

type InAppReviewContextValue = {
  recordLaunch: () => void;
  recordMeaningfulAction: () => void;
  maybePromptForReview: () => Promise<void>;
};

const InAppReviewContext = React.createContext<InAppReviewContextValue | null>(null);

export function useInAppReview(): InAppReviewContextValue {
  const ctx = useContext(InAppReviewContext);
  if (!ctx) {
    return {
      recordLaunch: () => {},
      recordMeaningfulAction: () => {},
      maybePromptForReview: async () => {},
    };
  }
  return ctx;
}

function isWithinCooldown(lastPromptAt: string | null): boolean {
  if (!lastPromptAt) return false;
  const then = new Date(lastPromptAt).getTime();
  const now = Date.now();
  const days = (now - then) / (1000 * 60 * 60 * 24);
  return days < REVIEW_CONFIG.cooldownDays;
}

export function InAppReviewProvider({ children }: { children: React.ReactNode }) {
  const [showEnjoymentPrompt, setShowEnjoymentPrompt] = useState(false);
  const hasRecordedLaunchThisSession = useRef(false);

  const recordLaunch = useCallback(async () => {
    if (hasRecordedLaunchThisSession.current) return;
    hasRecordedLaunchThisSession.current = true;
    try {
      const count = await reviewStorage.getLaunchCount();
      await reviewStorage.setLaunchCount(count + 1);
    } catch {
      // ignore
    }
  }, []);

  const recordMeaningfulAction = useCallback(async () => {
    try {
      const count = await reviewStorage.getMeaningfulActionCount();
      await reviewStorage.setMeaningfulActionCount(count + 1);
    } catch {
      // ignore
    }
  }, []);

  const maybePromptForReview = useCallback(async () => {
    try {
      const available = await StoreReview.isAvailableAsync();
      if (!available) return;

      const [launchCount, meaningfulCount, lastPromptAt] = await Promise.all([
        reviewStorage.getLaunchCount(),
        reviewStorage.getMeaningfulActionCount(),
        reviewStorage.getLastPromptAt(),
      ]);

      if (launchCount < REVIEW_CONFIG.minLaunches) return;
      if (meaningfulCount < REVIEW_CONFIG.minMeaningfulActions) return;
      if (isWithinCooldown(lastPromptAt)) return;

      setShowEnjoymentPrompt(true);
    } catch {
      // ignore
    }
  }, []);

  const handleYes = useCallback(async () => {
    setShowEnjoymentPrompt(false);
    try {
      await StoreReview.requestReview();
      await reviewStorage.setLastPromptAt(new Date().toISOString());
    } catch {
      // ignore
    }
  }, []);

  const handleNotReally = useCallback(async () => {
    setShowEnjoymentPrompt(false);
    try {
      await reviewStorage.setLastPromptAt(new Date().toISOString());
    } catch {
      // ignore
    }
    router.push('/(app)/feedback');
  }, []);

  useEffect(() => {
    recordLaunch();
  }, [recordLaunch]);

  return (
    <InAppReviewContext.Provider
      value={{ recordLaunch, recordMeaningfulAction, maybePromptForReview }}
    >
      {children}
      <EnjoymentPromptModal
        visible={showEnjoymentPrompt}
        onYes={handleYes}
        onNotReally={handleNotReally}
      />
    </InAppReviewContext.Provider>
  );
}
