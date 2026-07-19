import { useMemo } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { resolveSmartUrl } from '../../utils/smartUrl';

/**
 * Catch-all: never show a 404 page for user URL mistakes.
 * Corrects aliases/typos and sends the user to a valid screen.
 */
const SmartRedirect = () => {
  const location = useLocation();

  const target = useMemo(() => {
    const resolved = resolveSmartUrl(location.pathname, location.search);
    // Always land somewhere valid — default patient home
    return resolved || `/patient${location.search || ''}`;
  }, [location.pathname, location.search]);

  // Avoid a self-redirect loop if somehow still on the same unknown path
  if (target === `${location.pathname}${location.search}`) {
    return <Navigate to="/patient" replace />;
  }

  return <Navigate to={target} replace />;
};

export default SmartRedirect;
