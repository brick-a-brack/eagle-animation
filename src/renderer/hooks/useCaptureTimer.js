import { useCallback, useEffect, useRef, useState } from 'react';

const MIN_LOOP_DELAY = 1;
const MAX_DELAY = 3600;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const getEffectiveDelay = (delay, isLooping) => Math.min(MAX_DELAY, Math.max(isLooping ? MIN_LOOP_DELAY : 0, Number(delay) || 0));

// Triggers a capture after a delay, and again after each delay when looping or until count is reached.
// onTrigger receives a function telling if the timer was stopped, and returns false to end the loop.
function useCaptureTimer({ delay = 0, isLooping = false }) {
  const [countdown, setCountdown] = useState(null);
  const sessionRef = useRef(null);
  const optionsRef = useRef({ delay, isLooping });

  // A running loop picks up setting changes on its next cycle
  useEffect(() => {
    optionsRef.current = { delay, isLooping };
  }, [delay, isLooping]);

  // Returns true if a timer was running
  const actionStop = useCallback(() => {
    const wasRunning = sessionRef.current !== null;
    sessionRef.current = null;
    setCountdown(null);
    return wasRunning;
  }, []);

  const actionStart = useCallback(
    async (onTrigger, { count = null } = {}) => {
      const session = {};
      sessionRef.current = session;
      const isStopped = () => sessionRef.current !== session;
      const hasNext = (cycle) => (count === null ? optionsRef.current.isLooping : cycle + 1 < count);

      for (let cycle = 0; ; cycle++) {
        const duration = getEffectiveDelay(optionsRef.current.delay, optionsRef.current.isLooping);
        setCountdown({ id: cycle, duration, isLooping: count === null && optionsRef.current.isLooping });
        await sleep(duration * 1000);
        if (isStopped()) {
          return;
        }

        if (!hasNext(cycle)) {
          actionStop();
          await onTrigger();
          return;
        }

        const canContinue = await onTrigger(isStopped);
        if (isStopped()) {
          return;
        }
        if (!canContinue || !hasNext(cycle)) {
          actionStop();
          return;
        }
      }
    },
    [actionStop]
  );

  useEffect(
    () => () => {
      sessionRef.current = null;
    },
    []
  );

  return {
    countdown,
    isTimed: getEffectiveDelay(delay, isLooping) > 0,
    actions: { start: actionStart, stop: actionStop },
  };
}

export default useCaptureTimer;
