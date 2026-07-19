import { Navigate, useLocation } from 'react-router-dom';
import { resolveSmartUrl } from '../utils/smartUrl';

/**
 * Legacy 404 page — kept only so old imports never break.
 * Always soft-redirects to a valid DocLink route.
 */
const NotFound = () => {
  const location = useLocation();
  const target = resolveSmartUrl(location.pathname, location.search) || '/patient';
  return <Navigate to={target} replace />;
};

export default NotFound;
