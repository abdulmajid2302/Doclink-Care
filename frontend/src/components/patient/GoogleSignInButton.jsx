import { GoogleLogin } from '@react-oauth/google';
import toast from 'react-hot-toast';
import api from '../../utils/api';

const GoogleSignInButton = ({ onSuccess, label = 'Continue with Google', endpoint = '/api/patient/google-login', role = 'Patient' }) => {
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
            toast.error(error.message || 'Google sign-in failed', { id: loadingToast });
        }
    };

    const handleError = () => {
        toast.error('Google sign-in was cancelled or failed');
    };

    return (
        <div className="w-full flex flex-col items-center gap-2 [&>div]:w-full [&>div]:flex [&>div]:justify-center">
            <GoogleLogin
                onSuccess={handleSuccess}
                onError={handleError}
                theme="outline"
                size="large"
                shape="pill"
                text="continue_with"
                width="400"
            />
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">{label}</p>
        </div>
    );
};

export default GoogleSignInButton;
