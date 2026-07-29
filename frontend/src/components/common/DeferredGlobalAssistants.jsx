import React, { Suspense, lazy, useEffect, useState } from 'react';

const HelpAIModal = lazy(() => import('./HelpAIModal'));
const NarratorController = lazy(() => import('./NarratorController'));

/** Load help AI + voice narrator after interaction to keep initial bundle smaller. */
const DeferredGlobalAssistants = () => {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const activate = () => setReady(true);

    window.addEventListener('openHelpAI', activate);
    const opts = { once: true, passive: true };
    window.addEventListener('pointerdown', activate, opts);
    window.addEventListener('keydown', activate, opts);
    window.addEventListener('scroll', activate, opts);

    const idleTimer = window.setTimeout(activate, 12000);

    return () => {
      window.removeEventListener('openHelpAI', activate);
      window.clearTimeout(idleTimer);
    };
  }, []);

  if (!ready) return null;

  return (
    <Suspense fallback={null}>
      <HelpAIModal />
      <NarratorController />
    </Suspense>
  );
};

export default DeferredGlobalAssistants;
