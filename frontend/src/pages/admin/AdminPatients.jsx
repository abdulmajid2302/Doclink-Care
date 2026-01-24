import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminNavbar from "../../components/admin/AdminNavbar";
import { CheckCircle, XCircle, Eye, Trash2, Search, Users } from "lucide-react";
import toast from 'react-hot-toast';

const AdminPatients = () => {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [adminInfo, setAdminInfo] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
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

  // Fetch all patients
  const fetchPatients = async () => {
    setLoading(true);
    try {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      const url = searchTerm
        ? `${API_URL}/api/admin/patients/all?search=${encodeURIComponent(searchTerm)}`
        : `${API_URL}/api/admin/patients/all`;

      const response = await fetch(url, {
        credentials: "include"
      });

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("adminData");
        navigate("/admin/login");
        return;
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `Failed to fetch patients: ${response.status}`);
      }

      const data = await response.json();

      if (data.success && data.data) {
        setPatients(data.data || []);
      } else {
        throw new Error(data.message || 'Failed to load patients');
      }
    } catch (error) {
      console.error('Error fetching patients:', error);
      setMessage({ type: 'error', text: error.message || 'Failed to load patients' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
      setPatients([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch patients when adminInfo changes or searchTerm changes (with debounce)
  useEffect(() => {
    if (!adminInfo) return;

    const timeoutId = setTimeout(() => {
      fetchPatients();
    }, searchTerm ? 300 : 0); // Debounce only for search, instant for initial load

    return () => clearTimeout(timeoutId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminInfo, searchTerm]);

  // Delete patient
  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to remove ${name} from the system? This action cannot be undone.`)) {
      return;
    }

    try {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      const response = await fetch(`${API_URL}/api/admin/patients/delete/${id}`, {
        method: "DELETE",
        credentials: "include"
      });

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          localStorage.removeItem("adminData");
          navigate("/admin/login");
          return;
        }
        throw new Error("Failed to delete patient");
      }

      setMessage({ type: 'success', text: 'Patient removed successfully!' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
      fetchPatients();
    } catch (error) {
      console.error(error);
      setMessage({ type: 'error', text: 'Failed to remove patient' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    }
  };

  // Handle logout
  // Handle logout
  const handleLogout = () => {
    toast((t) => (
      <div className="flex flex-col gap-3 p-1">
        <p className="font-semibold text-gray-800">
          Do you really want to logout, <span className="text-blue-600">{adminInfo?.name || 'Admin'}</span>?
        </p>
        <div className="flex gap-2 justify-end">
          <button
            onClick={() => toast.dismiss(t.id)}
            className="px-3 py-1.5 text-xs font-bold text-gray-500 hover:bg-gray-100 rounded-lg transition-colors capitalize"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              toast.dismiss(t.id);
              performLogout();
            }}
            className="px-3 py-1.5 text-xs font-bold bg-red-500 text-white hover:bg-red-600 rounded-lg transition-colors shadow-sm shadow-red-200 capitalize"
          >
            Logout
          </button>
        </div>
      </div>
    ), {
      duration: 5000,
      position: 'top-center',
      style: {
        borderRadius: '1.2rem',
        background: '#fff',
        color: '#333',
        boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
        border: '1px solid #f1f5f9',
        padding: '12px'
      }
    });
  };

  const performLogout = async () => {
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
    toast.success('Admin logged out');
    navigate("/admin/login");
  };

  if (!adminInfo) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  const filteredPatients = patients.filter(patient => {
    const matchesSearch =
      patient.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      patient.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      patient.phone?.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesSearch;
  });

  return (
    <div className="min-h-screen bg-gray-100">
      <AdminNavbar
        adminName={adminInfo.name}
        onLogout={handleLogout}
        currentPage="patients"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Message Display */}
        {message.text && (
          <div className={`mb-4 p-4 rounded-lg flex items-center space-x-2 ${message.type === 'success'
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

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-black text-[#0f172a] tracking-tight">Patient Registry</h1>
          <p className="text-gray-400 font-bold uppercase tracking-widest text-[10px] mt-1">Management Portal for Registered Patients</p>
        </div>

        {/* Search */}
        <div className="bg-white p-4 rounded-lg shadow mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
            <input
              type="text"
              placeholder="Search by name, email, or phone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-[#0f172a] font-medium placeholder:text-gray-400"
            />
          </div>
        </div>

        {/* Patients List */}
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <p className="mt-2 text-gray-600">Loading patients...</p>
          </div>
        ) : filteredPatients.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-12 text-center">
            <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">No patients found</p>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    <th className="px-6 py-4 text-left text-[10px] font-black text-[#0f172a]/60 uppercase tracking-widest">
                      Patient Identity
                    </th>
                    <th className="px-6 py-4 text-left text-[10px] font-black text-[#0f172a]/60 uppercase tracking-widest">
                      Email Address
                    </th>
                    <th className="px-6 py-4 text-left text-[10px] font-black text-[#0f172a]/60 uppercase tracking-widest">
                      Phone Contact
                    </th>
                    <th className="px-6 py-4 text-left text-[10px] font-black text-[#0f172a]/60 uppercase tracking-widest">
                      Gender
                    </th>
                    <th className="px-6 py-4 text-left text-[10px] font-black text-[#0f172a]/60 uppercase tracking-widest">
                      Date of Birth
                    </th>
                    <th className="px-6 py-4 text-left text-[10px] font-black text-[#0f172a]/60 uppercase tracking-widest">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredPatients.map((patient) => (
                    <tr key={patient._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-10 w-10">
                            <img
                              className="h-10 w-10 rounded-full object-cover border border-gray-200"
                              src={patient.profileImage
                                ? (patient.profileImage.startsWith('http') ? patient.profileImage : `http://localhost:5000${patient.profileImage}`)
                                : `https://api.dicebear.com/7.x/avataaars/svg?seed=${patient.name || 'Patient'}`}
                              alt=""
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.src = `https://api.dicebear.com/7.x/avataaars/svg?seed=${patient.name || 'Patient'}`;
                              }}
                            />
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">{patient.name}</div>
                            {patient.profileImage && <div className="text-[10px] text-green-600 font-bold">Has photo</div>}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {patient.email}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {patient.phone || 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {patient.gender ? patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1) : 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {patient.dateOfBirth ? new Date(patient.dateOfBirth).toLocaleDateString() : 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex flex-row items-center gap-3">
                          <button
                            onClick={() => {
                              setSelectedPatient(patient);
                              setShowDetailsModal(true);
                            }}
                            className="bg-[#38b6ff] text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-[#2a9bdb] transition-all flex items-center shadow-lg shadow-blue-100"
                          >
                            <Eye className="h-3 w-3 mr-1.5" />
                            Review
                          </button>
                          <button
                            onClick={() => handleDelete(patient._id, patient.name)}
                            className="text-red-600 hover:text-red-900 inline-flex items-center px-3 py-2 rounded-xl hover:bg-red-50 transition-colors text-[10px] font-bold uppercase tracking-widest"
                          >
                            <Trash2 className="h-4 w-4 mr-1" />
                            Remove
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Details Modal */}
        {showDetailsModal && selectedPatient && (
          <div className="fixed inset-0 bg-slate-900/30 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all duration-300">
            <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl animate-in fade-in zoom-in duration-200">
              <div className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <h2 className="text-2xl font-bold text-gray-900">Patient Details</h2>
                  <button
                    onClick={() => setShowDetailsModal(false)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <XCircle className="h-6 w-6" />
                  </button>
                </div>

                <div className="flex flex-col items-center mb-6">
                  <div className="h-24 w-24 rounded-full border-4 border-blue-50 overflow-hidden shadow-sm mb-3">
                    <img
                      className="h-full w-full object-cover"
                      src={selectedPatient.profileImage
                        ? (selectedPatient.profileImage.startsWith('http') ? selectedPatient.profileImage : `http://localhost:5000${selectedPatient.profileImage}`)
                        : `https://api.dicebear.com/7.x/avataaars/svg?seed=${selectedPatient.name || 'Patient'}`}
                      alt={selectedPatient.name}
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = `https://api.dicebear.com/7.x/avataaars/svg?seed=${selectedPatient.name || 'Patient'}`;
                      }}
                    />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">{selectedPatient.name}</h3>
                  <p className="text-sm text-gray-500">{selectedPatient.email}</p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-gray-500">Name</label>
                    <p className="text-gray-900">{selectedPatient.name}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Email</label>
                    <p className="text-gray-900">{selectedPatient.email}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Phone</label>
                    <p className="text-gray-900">{selectedPatient.phone || 'N/A'}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Gender</label>
                    <p className="text-gray-900">
                      {selectedPatient.gender ? selectedPatient.gender.charAt(0).toUpperCase() + selectedPatient.gender.slice(1) : 'N/A'}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Date of Birth</label>
                    <p className="text-gray-900">
                      {selectedPatient.dateOfBirth ? new Date(selectedPatient.dateOfBirth).toLocaleDateString() : 'N/A'}
                    </p>
                  </div>
                  {selectedPatient.bloodGroup && (
                    <div>
                      <label className="text-sm font-medium text-gray-500">Blood Group</label>
                      <p className="text-gray-900">{selectedPatient.bloodGroup}</p>
                    </div>
                  )}
                  <div>
                    <label className="text-sm font-medium text-gray-500">Registered On</label>
                    <p className="text-gray-900">
                      {selectedPatient.createdAt ? new Date(selectedPatient.createdAt).toLocaleString() : 'N/A'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminPatients;

