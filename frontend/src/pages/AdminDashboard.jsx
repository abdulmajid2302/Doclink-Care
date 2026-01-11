import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminNavbar from "../components/AdminNavbar";
import { CheckCircle, XCircle, Eye, FileDown, Users, Stethoscope, Clock, CheckCircle2 } from "lucide-react";

const AdminDashboard = () => {
  const [doctorRequests, setDoctorRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [adminInfo, setAdminInfo] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const navigate = useNavigate();

  // Check if user is authenticated as admin
  useEffect(() => {
    const adminData = localStorage.getItem("adminData");
    if (!adminData) {
      navigate("/admin/login");
      return;
    }
    
    const parsedData = JSON.parse(adminData);
    if (parsedData.role !== "admin") {
      localStorage.removeItem("adminData");
      navigate("/admin/login");
      return;
    }
    
    setAdminInfo(parsedData);
  }, [navigate]);

  // Fetch doctor verification requests
  const fetchDoctorRequests = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/admin/doctors/pending`, {
        credentials: "include"
      });
      
      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("adminData");
        navigate("/admin/login");
        return;
      }
      
      if (!response.ok) throw new Error("Failed to fetch doctor requests");
      
      const data = await response.json();
      setDoctorRequests(data.data || []);
    } catch (error) {
      console.error(error);
      setMessage({ type: 'error', text: 'Failed to load doctor requests' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (adminInfo) {
      fetchDoctorRequests();
    }
  }, [adminInfo]);

  // Approve doctor
  const handleVerify = async (id) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/admin/doctors/verify/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({}),
        credentials: "include"
      });
      
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          localStorage.removeItem("adminData");
          navigate("/admin/login");
          return;
        }
        throw new Error("Failed to verify doctor");
      }
      
      setMessage({ type: 'success', text: 'Doctor verified successfully!' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
      fetchDoctorRequests();
    } catch (error) {
      console.error(error);
      setMessage({ type: 'error', text: 'Verification failed' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    }
  };

  // View doctor details
  const handleViewDetails = async (id) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/admin/doctors/${id}`, {
        credentials: "include"
      });
      
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          localStorage.removeItem("adminData");
          navigate("/admin/login");
          return;
        }
        throw new Error("Failed to fetch doctor details");
      }
      
      const data = await response.json();
      setSelectedDoctor(data.data);
      setShowDetailsModal(true);
    } catch (error) {
      console.error(error);
      setMessage({ type: 'error', text: 'Failed to load doctor details' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    }
  };

  // Reject doctor
  const handleReject = async (id) => {
    const rejectionReason = window.prompt("Please provide a reason for rejection (optional):");
    if (rejectionReason === null) {
      return; // User cancelled
    }
    
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/admin/doctors/reject/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ rejectionReason: rejectionReason || "Rejected by admin" }),
        credentials: "include"
      });
      
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          localStorage.removeItem("adminData");
          navigate("/admin/login");
          return;
        }
        throw new Error("Failed to reject doctor");
      }
      
      setMessage({ type: 'success', text: 'Doctor rejected! Email notification sent.' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
      fetchDoctorRequests();
    } catch (error) {
      console.error(error);
      setMessage({ type: 'error', text: 'Rejection failed' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    }
  };

  // Download license
  const handleDownloadLicense = async (id) => {
    try {
      setDownloadingId(id);
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/admin/doctors/license/${id}`, {
        method: "GET",
        credentials: "include"
      });

      if (!response.ok) {
        throw new Error("Failed to download license");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "license";
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error(error);
      setMessage({ type: 'error', text: 'Unable to download license' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    } finally {
      setDownloadingId(null);
    }
  };

  // Handle logout
  const handleLogout = async () => {
    try {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      await fetch(`${API_URL}/api/admin/logout`, {
        method: "POST",
        credentials: "include"
      });
    } catch (error) {
      console.error("Logout error:", error);
    }
    
    localStorage.removeItem("adminData");
    navigate("/admin/login");
  };

  if (!adminInfo) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <AdminNavbar 
        adminName={adminInfo.name}
        onLogout={handleLogout}
        currentPage="dashboard"
      />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Message Display */}
        {message.text && (
          <div className={`mb-4 p-4 rounded-lg flex items-center space-x-2 ${
            message.type === 'success' 
              ? 'bg-green-50 text-green-800 border border-green-200' 
              : 'bg-red-50 text-red-800 border border-red-200'
          }`}>
            {message.type === 'success' ? (
              <CheckCircle className="h-5 w-5" />
            ) : (
              <XCircle className="h-5 w-5" />
            )}
            <span>{message.text}</span>
          </div>
        )}
        
        {/* Dashboard Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-600 mt-1">Manage doctors and patients</p>
        </div>

      {/* Doctor Requests Section */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-2xl font-bold mb-4">Doctor Verification Requests</h2>
        
        {loading ? (
          <p className="text-center py-8">Loading requests...</p>
        ) : doctorRequests.length === 0 ? (
          <p className="text-center py-8 text-gray-500">No pending doctor verification requests</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gray-50">
                  <th className="border p-3 text-left">Name</th>
                  <th className="border p-3 text-left">Email</th>
                  <th className="border p-3 text-left">PMDC #</th>
                  <th className="border p-3 text-left">License</th>
                  <th className="border p-3 text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {doctorRequests.map((doc) => (
                  <tr key={doc._id} className="hover:bg-gray-50">
                    <td className="border p-3">{doc.name}</td>
                    <td className="border p-3">{doc.email}</td>
                    <td className="border p-3">{doc.pmdcNumber || '—'}</td>
                    <td className="border p-3">
                      {doc.verificationDocument ? (
                        <button
                          className="text-[#38b6ff] underline text-sm"
                          onClick={() => handleDownloadLicense(doc._id)}
                          disabled={downloadingId === doc._id}
                        >
                          {downloadingId === doc._id ? "Downloading..." : (doc.verificationDocument.filename || "License")}
                        </button>
                      ) : (
                        <span className="text-gray-400 text-sm">No file</span>
                      )}
                    </td>
                    <td className="border p-3">
                      <div className="flex gap-2">
                        <button
                          className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-sm"
                          onClick={() => handleViewDetails(doc._id)}
                        >
                          View Details
                        </button>
                        <button
                          className="bg-green-500 hover:bg-green-600 text-white px-4 py-1 rounded"
                          onClick={() => handleVerify(doc._id)}
                        >
                          Verify
                        </button>
                        <button
                          className="bg-red-500 hover:bg-red-600 text-white px-4 py-1 rounded"
                          onClick={() => handleReject(doc._id)}
                        >
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Doctor Details Modal */}
      {showDetailsModal && selectedDoctor && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold">Doctor Details</h2>
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="text-gray-500 hover:text-gray-700 text-2xl"
                >
                  ×
                </button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h3 className="font-semibold text-gray-700 mb-2">Personal Information</h3>
                  <div className="space-y-2 text-sm">
                    <p><span className="font-medium">Name:</span> {selectedDoctor.name}</p>
                    <p><span className="font-medium">Email:</span> {selectedDoctor.email}</p>
                    <p><span className="font-medium">Phone:</span> {selectedDoctor.phone || '—'}</p>
                  </div>
                </div>
                
                <div>
                  <h3 className="font-semibold text-gray-700 mb-2">Professional Details</h3>
                  <div className="space-y-2 text-sm">
                    <p><span className="font-medium">Specialization:</span> {selectedDoctor.specialization}</p>
                    <p><span className="font-medium">Experience:</span> {selectedDoctor.experience} years</p>
                    <p><span className="font-medium">PMDC Number:</span> {selectedDoctor.pmdcNumber || '—'}</p>
                  </div>
                </div>
                
                <div>
                  <h3 className="font-semibold text-gray-700 mb-2">Clinic Information</h3>
                  <div className="space-y-2 text-sm">
                    <p><span className="font-medium">Clinic Name:</span> {selectedDoctor.clinicName || '—'}</p>
                    <p><span className="font-medium">City:</span> {selectedDoctor.city}</p>
                    <p><span className="font-medium">Address:</span> {selectedDoctor.address || '—'}</p>
                    <p><span className="font-medium">Consultation Fee:</span> PKR {selectedDoctor.consultationFee}</p>
                  </div>
                </div>
                
                <div>
                  <h3 className="font-semibold text-gray-700 mb-2">Verification</h3>
                  <div className="space-y-2 text-sm">
                    <p><span className="font-medium">Status:</span> 
                      <span className={`ml-2 px-2 py-1 rounded ${
                        selectedDoctor.verificationStatus === 'approved' ? 'bg-green-100 text-green-800' :
                        selectedDoctor.verificationStatus === 'rejected' ? 'bg-red-100 text-red-800' :
                        'bg-yellow-100 text-yellow-800'
                      }`}>
                        {selectedDoctor.verificationStatus}
                      </span>
                    </p>
                    {selectedDoctor.verificationDocument && (
                      <p>
                        <span className="font-medium">License:</span>{' '}
                        <button
                          onClick={() => handleDownloadLicense(selectedDoctor._id)}
                          className="text-[#38b6ff] underline"
                        >
                          {selectedDoctor.verificationDocument.filename}
                        </button>
                      </p>
                    )}
                    {selectedDoctor.bio && (
                      <div>
                        <span className="font-medium">Bio:</span>
                        <p className="mt-1 text-gray-600">{selectedDoctor.bio}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              
              <div className="mt-6 flex justify-end gap-2">
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded"
                >
                  Close
                </button>
                <button
                  onClick={() => {
                    handleVerify(selectedDoctor._id);
                    setShowDetailsModal(false);
                  }}
                  className="px-4 py-2 bg-green-500 text-white rounded"
                >
                  Approve
                </button>
                <button
                  onClick={() => {
                    handleReject(selectedDoctor._id);
                    setShowDetailsModal(false);
                  }}
                  className="px-4 py-2 bg-red-500 text-white rounded"
                >
                  Reject
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
};

export default AdminDashboard;