import { useLocation, useNavigate } from 'react-router-dom';
import { XCircle, Mail, Home } from 'lucide-react';

const DoctorRejected = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const rejectionReason = location.state?.rejectionReason || 'No reason provided';
  const message = location.state?.message || 'Your registration has been rejected.';

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-slate-950 px-4 transition-colors duration-300">
      <div className="bg-white dark:bg-slate-900 shadow-lg rounded-xl p-8 max-w-lg w-full text-center border border-red-200 dark:border-red-900/30">
        <div className="flex justify-center mb-4">
          <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center">
            <XCircle className="w-10 h-10 text-red-600" />
          </div>
        </div>

        <h1 className="text-2xl font-bold text-gray-900 dark:text-slate-100 mb-2">
          Registration Rejected
        </h1>

        <p className="text-gray-600 dark:text-slate-400 mb-4">
          {message}
        </p>

        {rejectionReason && (
          <div className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/30 rounded-lg p-4 mb-6 text-left">
            <p className="text-sm font-semibold text-red-800 dark:text-red-400 mb-1">Rejection Reason:</p>
            <p className="text-sm text-red-700 dark:text-red-300">{rejectionReason}</p>
          </div>
        )}

        <div className="space-y-3">
          <p className="text-sm text-gray-600 dark:text-slate-400 mb-4">
            If you believe this is an error or would like to resubmit your application,
            please contact our support team.
          </p>

          <div className="flex flex-col gap-2">
            <button
              onClick={() => navigate('/doctor/signup')}
              className="px-6 py-3 bg-[#38b6ff] text-white rounded-lg font-medium hover:bg-[#2ea3e6] transition"
            >
              Resubmit Application
            </button>

            <button
              onClick={() => navigate('/role-selection')}
              className="px-6 py-2 text-gray-600 dark:text-slate-500 hover:text-gray-800 dark:hover:text-slate-300 underline"
            >
              Back to Home
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DoctorRejected;

