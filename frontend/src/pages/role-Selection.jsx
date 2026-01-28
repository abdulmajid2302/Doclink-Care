import React from "react";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Stethoscope, User, ChevronLeft } from "lucide-react";
import ThemeToggle from "../components/common/ThemeToggle";

const RoleSelectionPage = () => {
  const navigate = useNavigate();
  // If doctor already logged in, skip role selection
  useEffect(() => {
    const doctorData = localStorage.getItem("doctorData");
    if (doctorData) {
      navigate("/doctor/home", { replace: true });
    }
  }, [navigate]);
  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 px-4 relative transition-colors duration-300">
      {/* Back Icon */}
      <div className="absolute top-5 left-5">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 transition text-[#0f172a] dark:text-slate-200"
        >
          <ChevronLeft size={26} />
        </button>
      </div>
      {/* Floating Theme Toggle */}
      <div className="absolute top-6 right-6 z-50">
        <ThemeToggle />
      </div>
      {/* Center Content */}
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-full max-w-3xl text-center">
          {/* Heading */}
          <h1 className="text-4xl md:text-5xl font-black text-[#0f172a] dark:text-slate-100 mb-3 tracking-tighter">
            Continue as
          </h1>
          <p className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-12">
            Select your professional role to proceed
          </p>

          {/* Cards */}
          <div className="flex flex-col gap-6">

            {/* Doctor Card — NAVY GROUNDED */}
            <div
              onClick={() => navigate("/doctor/login")}
              className="group cursor-pointer bg-white dark:bg-slate-900 rounded-3xl border-2 border-gray-50 dark:border-slate-800 hover:border-[#7ed957] shadow-sm hover:shadow-2xl hover:shadow-green-100/10 transition-all duration-500 p-8 flex items-center gap-6"
            >
              <div className="w-16 h-16 rounded-2xl bg-[#7ed957]/5 group-hover:bg-[#7ed957] flex items-center justify-center transition-colors duration-500">
                <Stethoscope className="text-[#7ed957] group-hover:text-white transition-colors duration-500" size={32} />
              </div>

              <div className="text-left">
                <h2 className="text-2xl font-black text-[#0f172a] dark:text-slate-200 tracking-tight">
                  Doctor
                </h2>
                <p className="text-gray-400 dark:text-slate-500 font-medium text-sm mt-1">
                  Access your medical dashboard & management portal
                </p>
              </div>
            </div>

            {/* Patient Card — BRAND ACCENTED */}
            <div
              onClick={() => navigate("/patient")}
              className="group cursor-pointer bg-white dark:bg-slate-900 rounded-3xl border-2 border-gray-50 dark:border-slate-800 hover:border-[#38b6ff] shadow-sm hover:shadow-2xl hover:shadow-blue-100/10 transition-all duration-500 p-8 flex items-center gap-6"
            >
              <div className="w-16 h-16 rounded-2xl bg-[#38b6ff]/5 group-hover:bg-[#38b6ff] flex items-center justify-center transition-colors duration-500">
                <User className="text-[#38b6ff] group-hover:text-white transition-colors duration-500" size={32} />
              </div>

              <div className="text-left">
                <h2 className="text-2xl font-black text-[#0f172a] dark:text-slate-200 tracking-tight">
                  Patient
                </h2>
                <p className="text-gray-400 dark:text-slate-500 font-medium text-sm mt-1">
                  Book appointments & connect with specialists
                </p>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

export default RoleSelectionPage;
