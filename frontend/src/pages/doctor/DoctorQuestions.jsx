import React from 'react';
import DoctorDashboardLayout from '../../components/doctor/DoctorDashboardLayout';
import DoctorQuestionsDesk from '../../components/doctor/DoctorQuestionsDesk';

const DoctorQuestions = () => {
  return (
    <DoctorDashboardLayout activeTab="questions">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <DoctorQuestionsDesk />
      </div>
    </DoctorDashboardLayout>
  );
};

export default DoctorQuestions;
