import PropTypes from 'prop-types';
import { resolveImageUrl, optimizeImageUrl } from '../../utils/imageUrl';

/**
 * SEO- and performance-friendly image wrapper.
 * - lazy loading by default
 * - Cloudinary f_auto,q_auto on profile/CDN URLs
 * - optional WebP source via picture element
 */
const OptimizedImage = ({
  src,
  webpSrc,
  alt,
  title,
  width,
  height,
  loading,
  priority = false,
  optimizeWidth,
  optimizeHeight,
  className = '',
  onLoad,
  onError,
  ...rest
}) => {
  const resolved = typeof src === 'string' ? resolveImageUrl(src) : src;
  const optimized = optimizeImageUrl(resolved, {
    width: optimizeWidth,
    height: optimizeHeight,
  });
  const imgSrc = optimized || resolved;

  if (!imgSrc) return null;

  const imgProps = {
    alt: alt ?? '',
    ...(title ? { title } : {}),
    ...(width ? { width } : {}),
    ...(height ? { height } : {}),
    loading: priority ? 'eager' : (loading ?? 'lazy'),
    ...(priority ? { fetchPriority: 'high' } : {}),
    decoding: 'async',
    className,
    onLoad,
    onError,
    ...rest,
  };

  if (webpSrc) {
    return (
      <picture>
        <source srcSet={webpSrc} type="image/webp" />
        <img src={imgSrc} {...imgProps} />
      </picture>
    );
  }

  return <img src={imgSrc} {...imgProps} />;
};

OptimizedImage.propTypes = {
  src: PropTypes.oneOfType([PropTypes.string, PropTypes.object]),
  webpSrc: PropTypes.string,
  alt: PropTypes.string.isRequired,
  title: PropTypes.string,
  width: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  height: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  loading: PropTypes.oneOf(['lazy', 'eager']),
  priority: PropTypes.bool,
  optimizeWidth: PropTypes.number,
  optimizeHeight: PropTypes.number,
  className: PropTypes.string,
  onLoad: PropTypes.func,
  onError: PropTypes.func,
};

export default OptimizedImage;
