import PropTypes from 'prop-types';
import { useState } from 'react';
import { User } from 'lucide-react';

const DoctorAvatar = ({ doctor, size = 'md', className = '' }) => {
    const [imageError, setImageError] = useState(false);
    const [imageLoading, setImageLoading] = useState(true);

    // Size configurations
    const sizeClasses = {
        sm: 'w-8 h-8 text-xs',
        md: 'w-10 h-10 text-sm',
        lg: 'w-16 h-16 text-2xl',
        xl: 'w-32 h-32 text-5xl'
    };

    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
    const profileImageUrl = doctor?.profileImage ? `${API_URL}${doctor.profileImage}` : null;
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

    return (
        <div className={`relative ${sizeClasses[size]} ${className}`}>
            {showFallback ? (
                // Fallback: First letter avatar
                <div className="w-full h-full rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white font-black shadow-lg">
                    {firstLetter}
                </div>
            ) : (
                <>
                    {/* Loading skeleton */}
                    {imageLoading && (
                        <div className="w-full h-full rounded-full bg-gray-200 dark:bg-gray-700 animate-pulse absolute inset-0" />
                    )}
                    {/* Profile image */}
                    <img
                        src={profileImageUrl}
                        alt={`Dr. ${doctor?.name || 'Doctor'}`}
                        onLoad={handleImageLoad}
                        onError={handleImageError}
                        className={`w-full h-full rounded-full object-cover shadow-lg ${imageLoading ? 'opacity-0' : 'opacity-100'} transition-opacity duration-300`}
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
    className: PropTypes.string
};

export default DoctorAvatar;
