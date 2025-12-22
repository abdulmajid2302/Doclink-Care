import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const AdminDashboard = () => {
  const [doctorRequests, setDoctorRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [adminInfo, setAdminInfo] = useState(null);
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
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/admin/doctor-requests`, {
        credentials: "include"
      });
      
      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("adminData");
        navigate("/admin/login");
        return;
      }
      
      if (!response.ok) throw new Error("Failed to fetch doctor requests");
      
      const data = await response.json();
      setDoctorRequests(data);
    } catch (error) {
      console.error(error);
      alert("Failed to load doctor requests");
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
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/admin/verify-doctor/${id}`, {
        method: "PUT",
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
      
      alert("Doctor verified!");
      fetchDoctorRequests();
    } catch (error) {
      console.error(error);
      alert("Verification failed");
    }
  };

  // Reject doctor
  const handleReject = async (id) => {
    if (!window.confirm("Are you sure you want to reject this doctor?")) {
      return;
    }
    
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/admin/reject-doctor/${id}`, {
        method: "DELETE",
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
      
      alert("Doctor rejected!");
      fetchDoctorRequests();
    } catch (error) {
      console.error(error);
      alert("Rejection failed");
    }
  };

  // Handle logout
  const handleLogout = async () => {
    try {
      await fetch(`${import.meta.env.VITE_API_URL}/api/admin/logout`, {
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
    <div className="min-h-screen p-6 bg-gray-100">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">Admin Dashboard</h1>
          <p className="text-gray-600">Welcome, {adminInfo.name}</p>
        </div>
        <button
          onClick={handleLogout}
          className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded"
        >
          Logout
        </button>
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
                  <th className="border p-3 text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {doctorRequests.map((doc) => (
                  <tr key={doc._id} className="hover:bg-gray-50">
                    <td className="border p-3">{doc.name}</td>
                    <td className="border p-3">{doc.email}</td>
                    <td className="border p-3">
                      <div className="flex gap-2">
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
    </div>
  );
};

export default AdminDashboard;