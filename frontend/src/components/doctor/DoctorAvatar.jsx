import PropTypes from 'prop-types';
import { useState } from 'react';
import { User } from 'lucide-react';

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

    const formattedApiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, "");
    const profileImageUrl = doctor?.profileImage
        ? (doctor.profileImage.startsWith('http')
            ? doctor.profileImage
            : `${formattedApiUrl}/${doctor.profileImage.replace(/\\/g, '/').replace(/^\//, '')}`)
        : null;
    const firstLetter = doctor?.name?.charAt(0)?.toUpperCase() || 'D';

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
                // Fallback: First letter avatar
                <div className={`w-full h-full ${roundingClass} bg-[#38b6ff] flex items-center justify-center text-white font-black shadow-lg shadow-[#38b6ff]/20 ${hoverScale ? 'fluent-image-scale' : ''}`}>
                    {firstLetter}
                </div>
            ) : (
                <>
                    {/* Loading skeleton */}
                    {imageLoading && (
                        <div className={`w-full h-full ${roundingClass} bg-gray-200 dark:bg-gray-700 animate-pulse absolute inset-0 z-0`} />
                    )}
                    {/* Profile image */}
                    <img
                        src={profileImageUrl}
                        alt={`Dr. ${doctor?.name || 'Doctor'}`}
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
        profileImage: PropTypes.string
    }),
    size: PropTypes.oneOf(['sm', 'md', 'lg', 'xl']),
    className: PropTypes.string,
    rounded: PropTypes.string,
    hoverScale: PropTypes.bool
};

export default DoctorAvatar;
