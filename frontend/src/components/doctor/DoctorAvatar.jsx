import PropTypes from 'prop-types';
import { useState } from 'react';
import { User } from 'lucide-react';
import { getProfileImageUrl } from '../../utils/imageUrl';
import OptimizedImage from '../common/OptimizedImage';

const DoctorAvatar = ({ doctor, size = 'md', className = '', rounded = 'full', hoverScale = false }) => {
    const [imageError, setImageError] = useState(false);
    const [imageLoading, setImageLoading] = useState(true);

    // Size configurations
    const sizeClasses = {
        sm: 'w-8 h-8 text-xs',
        md: 'w-10 h-10 text-sm',
        lg: 'w-16 h-16 text-2xl',
        xl: 'w-32 h-32 text-5xl'
    };

    const sizePixels = { sm: 32, md: 40, lg: 64, xl: 128 };
    const pixelSize = sizePixels[size] || 40;
    const profileImageUrl = getProfileImageUrl(doctor?.profileImage, { width: pixelSize * 2 });

    // Show fallback if no image or image error
    const showFallback = !profileImageUrl || imageError;

    const handleImageLoad = () => {
        setImageLoading(false);
    };

    const handleImageError = () => {
        setImageError(true);
        setImageLoading(false);
    };

    const roundingClass = rounded === 'full' ? 'rounded-full' : (rounded === 'none' ? 'rounded-none' : `rounded-${rounded}`);

    return (
        <div className={`relative ${sizeClasses[size]} ${className} overflow-hidden-fix`}>
            {showFallback ? (
                // Fallback: Professional Minimalist Avatar
                <div className={`w-full h-full ${roundingClass} bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-slate-800 dark:to-slate-900 flex items-center justify-center border border-blue-100 dark:border-slate-700 shadow-sm ${hoverScale ? 'fluent-image-scale' : ''}`}>
                    <User className={`${size === 'sm' ? 'w-4 h-4' : size === 'md' ? 'w-5 h-5' : size === 'lg' ? 'w-8 h-8' : 'w-16 h-16'} text-blue-400 dark:text-blue-500/50`} />
                </div>
            ) : (
                <>
                    {/* Loading skeleton */}
                    {imageLoading && (
                        <div className={`w-full h-full ${roundingClass} bg-gray-200 dark:bg-gray-700 animate-pulse absolute inset-0 z-0`} />
                    )}
                    {/* Profile image */}
                    <OptimizedImage
                        src={profileImageUrl}
                        alt={`Dr. ${doctor?.name || 'Doctor'} — ${doctor?.specialization || 'healthcare specialist'}`}
                        title={`Dr. ${doctor?.name || 'Doctor'}`}
                        width={pixelSize}
                        height={pixelSize}
                        loading="lazy"
                        onLoad={handleImageLoad}
                        onError={handleImageError}
                        className={`w-full h-full ${roundingClass} object-cover shadow-lg ${imageLoading ? 'opacity-0' : 'opacity-100'} ${hoverScale ? 'fluent-image-scale' : ''} z-10`}
                    />
                </>
            )}
        </div>
    );
};

DoctorAvatar.propTypes = {
    doctor: PropTypes.shape({
        name: PropTypes.string,
        profileImage: PropTypes.string,
        specialization: PropTypes.string,
    }),
    size: PropTypes.oneOf(['sm', 'md', 'lg', 'xl']),
    className: PropTypes.string,
    rounded: PropTypes.string,
    hoverScale: PropTypes.bool
};

export default DoctorAvatar;
