import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Global Scroll To Top component.
 * Ensures the screen resets to (0,0) whenever the route (pathname) changes.
 */
const ScrollToTop = () => {
    const { pathname } = useLocation();

    useEffect(() => {
        window.scrollTo(0, 0);
    }, [pathname]);

    return null;
};

export default ScrollToTop;
