import React from 'react';

const Skeleton = ({ className = '', variant = 'rect', ...props }) => {
    const baseClasses = "animate-pulse bg-gray-200 dark:bg-slate-800";
    const variantClasses = {
        circle: "rounded-full",
        rect: "rounded-lg",
        text: "rounded h-4 w-full"
    };

    return (
        <div
            className={`${baseClasses} ${variantClasses[variant]} ${className}`}
            {...props}
        />
    );
};

export default Skeleton;
