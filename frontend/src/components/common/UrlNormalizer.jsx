import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getNormalizedLocation } from '../../utils/smartUrl';

/**
 * Silently fixes trailing slashes and wrong casing on known routes
 * so users never land on a dead URL from a small typing mistake.
 */
const UrlNormalizer = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const next = getNormalizedLocation(location.pathname, location.search);
    if (next && next !== `${location.pathname}${location.search}`) {
      navigate(next, { replace: true });
    }
  }, [location.pathname, location.search, navigate]);

  return null;
};

export default UrlNormalizer;
