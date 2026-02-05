import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminNavbar from "../../components/admin/AdminNavbar";
import { CheckCircle, XCircle, Eye, Trash2, Search, Filter, UserCheck, UserX, Clock, FileDown } from "lucide-react";
import DoctorAvatar from "../../components/doctor/DoctorAvatar";
import toast from 'react-hot-toast';
import Footer from "../../components/common/Footer";

const AdminDoctors = () => {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [adminInfo, setAdminInfo] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showLicenseViewer, setShowLicenseViewer] = useState(false);
  const [licenseViewerUrl, setLicenseViewerUrl] = useState(null);
  const [licenseFileName, setLicenseFileName] = useState(null);
  const [viewingDoctorId, setViewingDoctorId] = useState(null);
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

  // Fetch all doctors
  const fetchDoctors = async () => {
    setLoading(true);
    try {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      const response = await fetch(`${API_URL}/api/admin/doctors/all?status=${statusFilter === 'all' ? '' : statusFilter}&search=${searchTerm}`, {
        headers: { "Authorization": `Bearer ${localStorage.getItem("token")}` },
        credentials: "include"
      });

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("adminData");
        navigate("/admin/login");
        return;
      }

      if (!response.ok) throw new Error("Failed to fetch doctors");

      const data = await response.json();
      setDoctors(data.data || []);
    } catch (error) {
      console.error(error);
      setMessage({ type: 'error', text: 'Failed to load doctors' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (adminInfo) {
      fetchDoctors();
    }
  }, [adminInfo, statusFilter, searchTerm]);

  // Delete doctor
  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to remove ${name} from the system? This action cannot be undone.`)) {
      return;
    }

    try {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      const response = await fetch(`${API_URL}/api/admin/doctors/delete/${id}`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${localStorage.getItem("token")}` },
        credentials: "include"
      });

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          localStorage.removeItem("adminData");
          navigate("/admin/login");
          return;
        }
        throw new Error("Failed to delete doctor");
      }

      setMessage({ type: 'success', text: 'Doctor removed successfully!' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
      fetchDoctors();
    } catch (error) {
      console.error(error);
      setMessage({ type: 'error', text: 'Failed to remove doctor' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    }
  };

  // View license (opens in modal)
  const handleViewLicense = async (doctor) => {
    if (!doctor.verificationDocument) {
      setMessage({ type: 'error', text: 'No license file available' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
      return;
    }

    try {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      const viewUrl = `${API_URL}/api/admin/doctors/license/${doctor._id}/view`;

      // Fetch the file with credentials to get the blob
      const response = await fetch(viewUrl, {
        method: 'GET',
        headers: { "Authorization": `Bearer ${localStorage.getItem("token")}` },
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error('Failed to load license file');
      }

      // Create blob URL for viewing
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);

      setLicenseViewerUrl(blobUrl);
      setLicenseFileName(doctor.verificationDocument.filename || 'License Document');
      setViewingDoctorId(doctor._id);
      setShowLicenseViewer(true);
    } catch (error) {
      console.error('Error loading license:', error);
      setMessage({ type: 'error', text: 'Failed to load license file' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    }
  };

  // Download license
  const handleDownloadLicense = async (id, filename = 'license') => {
    try {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      const response = await fetch(`${API_URL}/api/admin/doctors/license/${id}`, {
        method: "GET",
        headers: { "Authorization": `Bearer ${localStorage.getItem("token")}` },
        credentials: "include"
      });

      if (!response.ok) {
        throw new Error("Failed to download license");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error(error);
      setMessage({ type: 'error', text: 'Unable to download license' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    }
  };

  // View doctor details
  const handleViewDetails = async (id) => {
    try {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      const response = await fetch(`${API_URL}/api/admin/doctors/${id}`, {
        headers: { "Authorization": `Bearer ${localStorage.getItem("token")}` },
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
        headers: { "Authorization": `Bearer ${localStorage.getItem("token")}` },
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

  const filteredDoctors = doctors.filter(doctor => {
    const matchesSearch =
      doctor.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doctor.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doctor.pmdcNumber?.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesSearch;
  });

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-slate-950 transition-colors duration-300 flex flex-col">
      <div className="flex-1 flex flex-col">
        <AdminNavbar
          adminName={adminInfo.name}
          onLogout={handleLogout}
          currentPage="doctors"
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Message Display */}
          {message.text && (
            <div className={`mb-4 p-4 rounded-lg flex items-center space-x-2 ${message.type === 'success'
              ? 'bg-green-50 text-green-800 border border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-900/30'
              : 'bg-red-50 text-red-800 border border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-900/30'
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
            <h1 className="text-4xl font-black text-[#0f172a] dark:text-white tracking-tight transition-colors">Professional Network</h1>
            <p className="text-gray-400 font-bold uppercase tracking-widest text-[10px] mt-1">Management Portal for Verified Doctors</p>
          </div>

          {/* Filters */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-lg shadow mb-6 flex flex-col md:flex-row gap-4 transition-colors">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
              <input
                type="text"
                placeholder="Search by name, email, or PMDC number..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-[#0f172a] dark:text-white font-medium placeholder:text-gray-400 dark:bg-slate-800 transition-colors"
              />
            </div>
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="pl-10 pr-8 py-2 border border-gray-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-[#0f172a] dark:text-white font-medium dark:bg-slate-800 transition-colors"
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>

          {/* Doctors List */}
          {loading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <p className="mt-2 text-gray-600 dark:text-gray-400">Loading doctors...</p>
            </div>
          ) : filteredDoctors.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-lg shadow p-12 text-center transition-colors">
              <UserX className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 dark:text-gray-400">No doctors found</p>
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 rounded-lg shadow overflow-hidden transition-colors">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-800">
                  <thead className="bg-gray-50 dark:bg-slate-800/50 border-b border-gray-100 dark:border-slate-800 transition-colors">
                    <tr>
                      <th className="px-6 py-4 text-left text-[10px] font-black text-[#0f172a]/60 dark:text-slate-400 uppercase tracking-widest">
                        Medical Professional
                      </th>
                      <th className="px-6 py-4 text-left text-[10px] font-black text-[#0f172a]/60 dark:text-slate-400 uppercase tracking-widest">
                        Specialization
                      </th>
                      <th className="px-6 py-4 text-left text-[10px] font-black text-[#0f172a]/60 dark:text-slate-400 uppercase tracking-widest">
                        Verification
                      </th>
                      <th className="px-6 py-4 text-left text-[10px] font-black text-[#0f172a]/60 dark:text-slate-400 uppercase tracking-widest">
                        Email Contact
                      </th>
                      <th className="px-6 py-4 text-left text-[10px] font-black text-[#0f172a]/60 dark:text-slate-400 uppercase tracking-widest">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-200 dark:divide-slate-800">
                    {filteredDoctors.map((doctor) => (
                      <tr key={doctor._id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <DoctorAvatar doctor={doctor} size="sm" className="mr-3" />
                            <div>
                              <div className="text-sm font-medium text-gray-900 dark:text-white">{doctor.name}</div>
                              <div className="text-sm text-gray-500 dark:text-gray-400">{doctor.pmdcNumber || 'N/A'}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900 dark:text-white">{doctor.specialization}</div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">{doctor.experience} years</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${doctor.verificationStatus === 'approved'
                            ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                            : doctor.verificationStatus === 'pending'
                              ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
                              : 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
                            }`}>
                            {doctor.verificationStatus === 'approved' && <UserCheck className="h-3 w-3 mr-1" />}
                            {doctor.verificationStatus === 'pending' && <Clock className="h-3 w-3 mr-1" />}
                            {doctor.verificationStatus === 'rejected' && <UserX className="h-3 w-3 mr-1" />}
                            {doctor.verificationStatus || 'pending'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {doctor.email}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex flex-row items-center gap-3">
                            <button
                              onClick={() => handleViewDetails(doctor._id)}
                              className="bg-[#38b6ff] text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-[#2a9bdb] transition-all flex items-center shadow-lg shadow-blue-100 dark:shadow-none"
                            >
                              <Eye className="h-3 w-3 mr-1.5" />
                              Review
                            </button>
                            <button
                              onClick={() => handleDelete(doctor._id, doctor.name)}
                              className="text-red-600 dark:text-red-400 hover:text-red-900 dark:hover:text-red-300 inline-flex items-center px-3 py-2 rounded-xl hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors text-[10px] font-bold uppercase tracking-widest"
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
          {showDetailsModal && selectedDoctor && (
            <div className="fixed inset-0 bg-slate-900/30 dark:bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all duration-300">
              <div className="bg-white dark:bg-slate-900 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl animate-in fade-in zoom-in duration-200 text-gray-900 dark:text-white transition-colors">
                <div className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Doctor Details</h2>
                    <button
                      onClick={() => setShowDetailsModal(false)}
                      className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                    >
                      <XCircle className="h-6 w-6" />
                    </button>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Name</label>
                      <p className="text-gray-900 dark:text-white">{selectedDoctor.name}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Email</label>
                      <p className="text-gray-900 dark:text-white">{selectedDoctor.email}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Phone</label>
                      <p className="text-gray-900 dark:text-white">{selectedDoctor.phone}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Specialization</label>
                      <p className="text-gray-900 dark:text-white">{selectedDoctor.specialization}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Experience</label>
                      <p className="text-gray-900 dark:text-white">{selectedDoctor.experience} years</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-500 dark:text-gray-400">PMDC Number</label>
                      <p className="text-gray-900 dark:text-white">{selectedDoctor.pmdcNumber || 'N/A'}</p>
                    </div>
                    {/* Professional Details */}
                    {selectedDoctor.clinics && selectedDoctor.clinics.length > 0 ? (
                      <div className="border-t border-gray-200 dark:border-slate-800 pt-4 mt-4">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Clinics ({selectedDoctor.clinics.length})</h3>
                        <div className="space-y-4">
                          {selectedDoctor.clinics.map((clinic, index) => (
                            <div key={index} className="bg-gray-50 dark:bg-slate-800 p-4 rounded-lg border border-gray-200 dark:border-slate-700">
                              <h4 className="font-medium text-blue-600 dark:text-blue-400 mb-2">
                                {clinic.clinicName || `Clinic ${index + 1}`}
                              </h4>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-900 dark:text-white">
                                <div>
                                  <span className="block text-gray-500 dark:text-gray-400 text-xs">Address</span>
                                  <span className="text-gray-900 dark:text-white">{clinic.address}</span>
                                </div>
                                <div>
                                  <span className="block text-gray-500 dark:text-gray-400 text-xs">City</span>
                                  <span className="text-gray-900 dark:text-white">{clinic.city}</span>
                                </div>
                                <div>
                                  <span className="block text-gray-500 dark:text-gray-400 text-xs">Consultation Fee</span>
                                  <span className="text-gray-900 dark:text-white">PKR {clinic.consultationFee}</span>
                                </div>
                                <div>
                                  <span className="block text-gray-500 dark:text-gray-400 text-xs">Timings</span>
                                  {clinic.timings && (
                                    <div className="space-y-1 mt-1">
                                      {Object.entries(clinic.timings).map(([day, time]) => (
                                        time.isAvailable && (
                                          <div key={day} className="flex justify-between text-xs">
                                            <span className="capitalize w-20 text-gray-500 dark:text-gray-400">{day}</span>
                                            <span className="text-gray-900 dark:text-white">{time.start} - {time.end}</span>
                                          </div>
                                        )
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <>
                        {/* Legacy Single Clinic View */}
                        <div>
                          <label className="text-sm font-medium text-gray-500 dark:text-gray-400">City</label>
                          <p className="text-gray-900 dark:text-white">{selectedDoctor.city}</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Address</label>
                          <p className="text-gray-900 dark:text-white">{selectedDoctor.address}</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Consultation Fee</label>
                          <p className="text-gray-900 dark:text-white">PKR {selectedDoctor.consultationFee}</p>
                        </div>
                      </>
                    )}
                    <div>
                      <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Status</label>
                      <p className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${selectedDoctor.verificationStatus === 'approved'
                        ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                        : selectedDoctor.verificationStatus === 'pending'
                          ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
                          : 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
                        }`}>
                        {selectedDoctor.verificationStatus || 'pending'}
                      </p>
                    </div>
                    {selectedDoctor.bio && (
                      <div>
                        <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Bio</label>
                        <p className="text-gray-900 dark:text-white">{selectedDoctor.bio}</p>
                      </div>
                    )}
                    {selectedDoctor.verificationDocument && selectedDoctor.verificationDocument.path && selectedDoctor.verificationDocument.type === 'license' ? (
                      <div>
                        <label className="text-sm font-medium text-gray-500 dark:text-gray-400">License Document</label>
                        <div className="flex items-center gap-2 mt-2">
                          <button
                            onClick={() => handleViewLicense(selectedDoctor)}
                            className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 underline flex items-center gap-1"
                          >
                            <Eye className="h-4 w-4" />
                            View {selectedDoctor.verificationDocument.filename}
                          </button>
                          <span className="text-gray-400">|</span>
                          <button
                            onClick={() => handleDownloadLicense(selectedDoctor._id, selectedDoctor.verificationDocument.filename)}
                            className="text-[#38b6ff] hover:text-blue-600 dark:hover:text-blue-400 underline flex items-center gap-1"
                          >
                            <FileDown className="h-4 w-4" />
                            Download
                          </button>
                        </div>
                      </div>
                    ) : selectedDoctor.pmdcNumber ? (
                      <div>
                        <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Verification</label>
                        <div className="mt-2 p-3 bg-blue-50 dark:bg-blue-900/20 rounded">
                          <p className="text-sm text-gray-700 dark:text-gray-300">
                            <span className="font-medium">PMDC Number:</span> {selectedDoctor.pmdcNumber}
                          </p>
                          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                            Verified via PMDC registration. No license file was uploaded.
                          </p>
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* License Viewer Modal */}
          {showLicenseViewer && licenseViewerUrl && (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all duration-300">
              <div className="bg-white dark:bg-slate-900 rounded-lg max-w-6xl w-full max-h-[95vh] flex flex-col shadow-2xl animate-in fade-in zoom-in duration-200 text-gray-900 dark:text-white transition-colors">
                <div className="flex justify-between items-center p-4 border-b border-gray-200 dark:border-slate-700">
                  <h2 className="text-xl font-bold">View License Document</h2>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={async () => {
                        if (!viewingDoctorId) return;
                        try {
                          const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
                          const response = await fetch(`${API_URL}/api/admin/doctors/license/${viewingDoctorId}`, {
                            method: 'GET',
                            headers: { "Authorization": `Bearer ${localStorage.getItem("token")}` },
                            credentials: 'include'
                          });
                          if (response.ok) {
                            const blob = await response.blob();
                            const url = window.URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = licenseFileName;
                            a.click();
                            window.URL.revokeObjectURL(url);
                          }
                        } catch (error) {
                          console.error('Download error:', error);
                        }
                      }}
                      className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 flex items-center gap-1"
                    >
                      <FileDown className="h-4 w-4" />
                      Download
                    </button>
                    <button
                      onClick={() => {
                        // Clean up blob URL
                        if (licenseViewerUrl && licenseViewerUrl.startsWith('blob:')) {
                          window.URL.revokeObjectURL(licenseViewerUrl);
                        }
                        setShowLicenseViewer(false);
                        setLicenseViewerUrl(null);
                        setLicenseFileName(null);
                        setViewingDoctorId(null);
                      }}
                      className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-200 text-2xl font-bold"
                    >
                      ×
                    </button>
                  </div>
                </div>
                <div className="flex-1 overflow-auto p-4 bg-gray-100 dark:bg-slate-950 text-center">
                  {licenseFileName.toLowerCase().endsWith('.pdf') ? (
                    <iframe
                      src={licenseViewerUrl}
                      className="w-full h-full min-h-[600px] border-0 rounded-lg bg-white"
                      title="License PDF Viewer"
                    />
                  ) : (
                    <div className="flex items-center justify-center">
                      <img
                        src={licenseViewerUrl}
                        alt={licenseFileName}
                        className="max-w-full max-h-[80vh] object-contain rounded-lg bg-white"
                        onError={(e) => {
                          e.target.style.display = 'none';
                          e.target.parentElement.innerHTML = `
                          <div class="text-center p-8">
                            <p class="text-red-600 mb-4">Unable to display image. Please download to view.</p>
                            <a href="${licenseViewerUrl.replace('/view', '')}" download="${licenseFileName}" 
                               class="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 inline-block">
                              Download File
                            </a>
                          </div>
                        `;
                        }}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      <Footer role="admin" />
    </div>
  );
};

export default AdminDoctors;
