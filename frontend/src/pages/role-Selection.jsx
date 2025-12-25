import React from "react";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Stethoscope, User, ChevronLeft } from "lucide-react";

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
    <div className="min-h-screen bg-white px-4 relative">

      {/* Back Icon */}
      <div className="absolute top-5 left-5">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-full hover:bg-gray-100 transition"
        >
          <ChevronLeft size={26} className="text-gray-700" />
        </button>
      </div>

      {/* Center Content */}
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-full max-w-3xl text-center">

          {/* Heading */}
          <h1 className="text-3xl md:text-4xl font-bold text-gray-800 mb-2">
            Continue as
          </h1>
          <p className="text-gray-500 mb-10">
            Choose your role to proceed
          </p>

          {/* Cards */}
          <div className="flex flex-col gap-6">

            {/* Doctor Card — BLUE */}
            <div
              onClick={() => navigate("/doctor/login")}
              className="cursor-pointer bg-white rounded-2xl border-2 border-transparent hover:border-sky-400 shadow-md hover:shadow-lg transition-all p-6 flex items-center gap-5"
            >
              <div className="w-14 h-14 rounded-full bg-sky-100 flex items-center justify-center">
                <Stethoscope className="text-sky-400" size={28} />
              </div>

              <div className="text-left">
                <h2 className="text-xl font-semibold text-gray-800">
                  Doctor
                </h2>
                <p className="text-gray-500 text-sm">
                  Login or register to accept appointments
                </p>
              </div>
            </div>

            {/* Patient Card — GREEN */}
            <div
              onClick={() => navigate("/patient/signup")}
              className="cursor-pointer bg-white rounded-2xl border-2 border-transparent hover:border-green-400 shadow-md hover:shadow-lg transition-all p-6 flex items-center gap-5"
            >
              <div className="w-14 h-14 rounded-full bg-green-100 flex items-center justify-center">
                <User className="text-green-500" size={28} />
              </div>

              <div className="text-left">
                <h2 className="text-xl font-semibold text-gray-800">
                  Patient
                </h2>
                <p className="text-gray-500 text-sm">
                  Find doctors and book visits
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
