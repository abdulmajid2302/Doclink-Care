import { useEffect, useRef, useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../utils/toastMessages';
import api from '../../utils/api';

const GoogleSignInButton = ({ onSuccess, label = 'Continue with Google', endpoint = '/api/patient/google-login', role = 'Patient' }) => {
    const containerRef = useRef(null);
    const [buttonWidth, setButtonWidth] = useState(320);

    useEffect(() => {
        const updateWidth = () => {
            if (containerRef.current) {
                const width = Math.min(Math.floor(containerRef.current.offsetWidth), 400);
                setButtonWidth(Math.max(width, 240));
            }
        };

        updateWidth();
        window.addEventListener('resize', updateWidth);
        return () => window.removeEventListener('resize', updateWidth);
    }, []);

    const handleSuccess = async (credentialResponse) => {
        const loadingToast = toast.loading('Signing in with Google...');
        try {
            const data = await api(endpoint, {
                method: 'POST',
                body: JSON.stringify({ credential: credentialResponse.credential })
            });

            toast.success(`Welcome, ${data.data?.name || role}!`, { id: loadingToast });
            onSuccess?.(data);
        } catch (error) {
            toast.error(getErrorMessage(error, 'Google sign-in failed. Please try again.'), { id: loadingToast });
        }
    };

    const handleError = () => {
        toast.error('Google sign-in was cancelled. Please try again.');
    };

    return (
        <div ref={containerRef} className="w-full flex flex-col items-center gap-2 [&>div]:w-full [&>div]:flex [&>div]:justify-center">
            <GoogleLogin
                onSuccess={handleSuccess}
                onError={handleError}
                theme="outline"
                size="large"
                shape="pill"
                text="continue_with"
                width={buttonWidth}
            />
            {label && (
                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">{label}</p>
            )}
        </div>
    );
};

export default GoogleSignInButton;
