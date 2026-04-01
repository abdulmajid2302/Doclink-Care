import React from 'react';

const CurrencyIcon = ({ className = "w-5 h-5", ...props }) => {
    return (
        <div
            className={`${className} flex items-center justify-center font-black text-[10px] leading-none select-none tracking-tighter`}
            {...props}
        >
            Rs
        </div>
    );
};

export default CurrencyIcon;
