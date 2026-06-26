import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminNavbar from "../../components/admin/AdminNavbar";
import { CheckCircle, XCircle, Eye, Trash2, Search, Filter, UserCheck, UserX, Clock, FileDown, Edit, Save, X, Shield, ShieldOff, Award } from "lucide-react";
import DoctorAvatar from "../../components/doctor/DoctorAvatar";
import toast from 'react-hot-toast';
import Footer from "../../components/common/Footer";
import { TableSkeleton } from "../../components/patient/SkeletonLoaders";
import api, { API_URL } from "../../utils/api";
import { ADMIN_PATH } from "../../utils/config";
import AdminActionMenu from "../../components/admin/AdminActionMenu";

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
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteAdminCode, setDeleteAdminCode] = useState('');
  const [suspendingId, setSuspendingId] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [openActionMenuId, setOpenActionMenuId] = useState(null);
  const actionMenuRef = useRef(null);
  const [editFormData, setEditFormData] = useState({
    name: '',
    email: '',
    specialization: '',
    experience: '',
    pmdcNumber: '',
    phone: '',
    city: '',
    address: '',
    consultationFee: '',
    verificationStatus: ''
  });
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (actionMenuRef.current && !actionMenuRef.current.contains(event.target)) {
        setOpenActionMenuId(null);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Check if user is authenticated as admin
  useEffect(() => {
    const adminData = localStorage.getItem("adminData");
    if (!adminData) {
      navigate(`${ADMIN_PATH}/login`);
      return;
    }

    const parsedData = JSON.parse(adminData);
    if (parsedData.role !== `admin`) {
      localStorage.removeItem("adminData");
      navigate(`${ADMIN_PATH}/login`);
      return;
    }

    setAdminInfo(parsedData);
  }, [navigate]);

  // Fetch all doctors
  const fetchDoctors = async () => {
    setLoading(true);
    try {
      const data = await api(`/api${ADMIN_PATH}/doctors/all?status=${statusFilter === 'all' ? '' : statusFilter}&search=${searchTerm}`);
      setDoctors(data.data || []);
    } catch (error) {
      console.error(error);
      setMessage({ type: 'error', text: error.message || 'Failed to load doctors' });

      if (error.status === 401 || error.status === 403) {
        localStorage.removeItem("adminData");
        navigate(`${ADMIN_PATH}/login`);
      }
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
  // Delete doctor (initiate)
  const handleDelete = (id, name) => {
    setDeleteTarget({ id, name });
    setDeleteAdminCode('');
    setShowDeleteModal(true);
  };

  // Confirm Delete
  const confirmDelete = async () => {
    if (!deleteTarget) return;

    if (!deleteAdminCode) {
      setMessage({ type: 'error', text: 'Please enter the admin security code.' });
      return;
    }

    try {
      await api(`/api${ADMIN_PATH}/doctors/delete/${deleteTarget.id}`, {
        method: "DELETE",
        body: JSON.stringify({ adminCode: deleteAdminCode })
      });

      setMessage({ type: 'success', text: 'Doctor removed successfully!' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
      fetchDoctors();
      setShowDeleteModal(false);
      setDeleteTarget(null);
      setDeleteAdminCode('');
    } catch (error) {
      console.error(error);
      setMessage({ type: 'error', text: error.message || 'Failed to remove doctor' });

      if (error.status === 401 || error.status === 403) {
        localStorage.removeItem("adminData");
        navigate(`${ADMIN_PATH}/login`);
      }

      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
      setShowDeleteModal(false);
    }
  };

  // View license (opens in modal)
  // Toggle Doctor Suspend Status
  const handleToggleSuspend = async (doctor) => {
    try {
      setSuspendingId(doctor._id);
      const action = doctor.isSuspended ? 'unsuspend' : 'suspend';

      await api(`/api${ADMIN_PATH}/doctors/suspend/${doctor._id}`, {
        method: "PUT"
      });

      toast.success(`Doctor ${doctor.name} ${action}ed successfully`);
      fetchDoctors();
    } catch (error) {
      toast.error(error.message || `Failed to modify doctor status`);
    } finally {
      setSuspendingId(null);
    }
  };

  // Toggle Doctor Elite (Highly Recommended) Status
  const handleToggleElite = async (doctor) => {
    try {
      const action = doctor.isElite ? 'removed from' : 'promoted to';

      await api(`/api${ADMIN_PATH}/doctors/elite/${doctor._id}`, {
        method: "PUT"
      });

      toast.success(`Doctor ${doctor.name} ${action} Highly Recommended`);
      fetchDoctors();
    } catch (error) {
      toast.error(error.message || `Failed to update Elite status`);
    }
  };

  const handleViewLicense = async (doctor) => {
    const docPath = doctor.verificationDocument?.path;
    const isExternalUrl = docPath && (docPath.startsWith('http://') || docPath.startsWith('https://'));

    if (!doctor.verificationDocument) {
      setMessage({ type: 'error', text: 'No license file available' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
      return;
    }

    // If it's a Cloudinary/External URL, use it directly to avoid CORS/Auth issues with fetch
    if (isExternalUrl) {
      setLicenseViewerUrl(docPath);
      setLicenseFileName(doctor.verificationDocument.filename || 'License Document');
      setViewingDoctorId(doctor._id);
      setShowLicenseViewer(true);
      return;
    }

    try {
      const viewUrl = `${API_URL}/api${ADMIN_PATH}/doctors/license/${doctor._id}/view`;

      // For local files, we fetch to include auth headers
      const response = await fetch(viewUrl, {
        method: 'GET',
        headers: { "Authorization": `Bearer ${localStorage.getItem("token")}` },
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error('License file not found on server');
      }

      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);

      setLicenseViewerUrl(blobUrl);
      setLicenseFileName(doctor.verificationDocument.filename || 'License Document');
      setViewingDoctorId(doctor._id);
      setShowLicenseViewer(true);
    } catch (error) {
      console.error('Error loading license:', error);
      setMessage({ type: 'error', text: error.message || 'Failed to load license file' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    }
  };

  // Download license
  const handleDownloadLicense = async (doctor, filename = 'license') => {
    const id = doctor?._id || doctor;
    const docPath = doctor?.verificationDocument?.path;
    const isCloudinary = docPath && docPath.includes('cloudinary.com');

    try {
      // If it's a Cloudinary URL, we can force download by adding fl_attachment
      if (isCloudinary) {
        let downloadUrl = docPath;
        if (downloadUrl.includes('/upload/')) {
          downloadUrl = downloadUrl.replace('/upload/', '/upload/fl_attachment/');
        }

        const a = document.createElement("a");
        a.href = downloadUrl;
        a.download = filename || 'license';
        a.target = '_blank';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        return;
      }

      const response = await fetch(`${API_URL}/api${ADMIN_PATH}/doctors/license/${id}`, {
        method: "GET",
        headers: { "Authorization": `Bearer ${localStorage.getItem("token")}` },
        credentials: "include"
      });

      if (!response.ok) {
        throw new Error("License file not found on server");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error(error);
      setMessage({ type: 'error', text: error.message || 'Unable to download license' });
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
    }
  };

  const handleEdit = (doctor) => {
    setSelectedDoctor(doctor);
    setEditFormData({
      name: doctor.name || '',
      email: doctor.email || '',
      specialization: doctor.specialization || '',
      experience: doctor.experience || '',
      pmdcNumber: doctor.pmdcNumber || '',
      phone: doctor.phone || '',
      city: doctor.city || '',
      address: doctor.address || '',
      consultationFee: doctor.consultationFee || 500,
      verificationStatus: doctor.verificationStatus || 'pending'
    });
    setShowEditModal(true);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      await api(`/api${ADMIN_PATH}/doctors/update/${selectedDoctor._id}`, {
        method: "PUT",
        body: JSON.stringify(editFormData)
      });
      toast.success('Professional details updated');
      setShowEditModal(false);
      fetchDoctors();
    } catch (error) {
      toast.error(error.message || 'Update failed');
    }
  };

  // View doctor details
  const handleViewDetails = async (id) => {
    try {
      const data = await api(`/api${ADMIN_PATH}/doctors/${id}`);
      setSelectedDoctor(data.data);
      setShowDetailsModal(true);
    } catch (error) {
      console.error(error);
      setMessage({ type: 'error', text: error.message || 'Failed to load doctor details' });

      if (error.status === 401 || error.status === 403) {
        localStorage.removeItem("adminData");
        navigate(`${ADMIN_PATH}/login`);
      }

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
      await api(`/api${ADMIN_PATH}/logout`, {
        method: "POST"
      });
    } catch (error) {
      console.error("Logout error:", error);
    }

    localStorage.removeItem("adminData");
    localStorage.removeItem("token");
    toast.success('Admin logged out');
    navigate(`${ADMIN_PATH}/login`);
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
    <div className="min-h-screen bg-gray-100 dark:bg-slate-950 transition-colors duration-300 flex flex-col page-shell">
      <div className="flex-1 flex flex-col">
        <AdminNavbar
          adminName={adminInfo.name}
          onLogout={handleLogout}
          currentPage="doctors"
        />

        <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8 min-w-0">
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
            <div className="py-6">
              <TableSkeleton rows={8} cols={5} />
            </div>
          ) : filteredDoctors.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-lg shadow p-12 text-center transition-colors">
              <UserX className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 dark:text-gray-400">No doctors found</p>
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 rounded-lg shadow transition-colors w-full min-h-[760px]">
              <div className="admin-scroll rounded-lg">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-800 min-w-[1000px]">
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
                        Joined Date
                      </th>
                      <th className="px-6 py-4 text-left text-[10px] font-black text-[#0f172a]/60 dark:text-slate-400 uppercase tracking-widest">
                        Consultation Fee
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
                              <div className="text-sm text-gray-500 dark:text-gray-400">
                                {doctor.pmdcNumber || (doctor.hasLicenseFile ? 'License Provided' : 'N/A')}
                              </div>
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
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {doctor.createdAt ? new Date(doctor.createdAt).toLocaleDateString() : 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-black text-[#38b6ff]">
                          PKR {doctor.consultationFee || 500}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium align-middle">
                          <div ref={openActionMenuId === doctor._id ? actionMenuRef : null} className="flex justify-end">
                            <AdminActionMenu
                              open={openActionMenuId === doctor._id}
                              onToggle={() => setOpenActionMenuId((current) => current === doctor._id ? null : doctor._id)}
                              label={`Open actions for ${doctor.name}`}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenActionMenuId(null);
                                  handleEdit(doctor);
                                }}
                                className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-slate-800"
                              >
                                <Edit className="h-4 w-4 text-[#38b6ff]" />
                                Edit details
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenActionMenuId(null);
                                  handleViewDetails(doctor._id);
                                }}
                                className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-slate-800"
                              >
                                <Eye className="h-4 w-4 text-blue-500" />
                                Review profile
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenActionMenuId(null);
                                  handleToggleSuspend(doctor);
                                }}
                                disabled={suspendingId === doctor._id}
                                className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 dark:text-gray-200 dark:hover:bg-slate-800"
                              >
                                {doctor.isSuspended ? <Shield className="h-4 w-4 text-[#7ed957]" /> : <ShieldOff className="h-4 w-4 text-amber-500" />}
                                {suspendingId === doctor._id ? 'Updating status...' : doctor.isSuspended ? 'Unsuspend' : 'Suspend'}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenActionMenuId(null);
                                  handleToggleElite(doctor);
                                }}
                                className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-slate-800"
                                title={doctor.isElite ? "Remove from Highly Recommended" : "Promote to Highly Recommended"}
                              >
                                <Award className="h-4 w-4 text-amber-500" />
                                {doctor.isElite ? 'Remove Elite' : 'Promote to Elite'}
                              </button>
                              <div className="mx-2 my-2 h-px bg-gray-100 dark:bg-slate-800" />
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenActionMenuId(null);
                                  handleDelete(doctor._id, doctor.name);
                                }}
                                className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                              >
                                <Trash2 className="h-4 w-4" />
                                Delete doctor
                              </button>
                            </AdminActionMenu>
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
            <div className="fixed inset-0 bg-slate-900/40 dark:bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all duration-300">
              <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-200 flex flex-col">
                {/* Modal Header */}
                <div className="px-6 py-4 bg-gradient-to-r from-blue-600 to-blue-700 dark:from-blue-900 dark:to-slate-900 text-white flex justify-between items-center shrink-0">
                  <div className="flex items-center gap-3">
                    <DoctorAvatar doctor={selectedDoctor} size="md" className="border-2 border-white/20" />
                    <div>
                      <h2 className="text-xl font-bold leading-tight">{selectedDoctor.name}</h2>
                      <p className="text-blue-100 text-xs font-medium tracking-wide uppercase">{selectedDoctor.specialization} • {selectedDoctor.experience} Years Exp.</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowDetailsModal(false)}
                    className="p-2 hover:bg-white/10 rounded-xl transition-colors"
                  >
                    <XCircle className="h-6 w-6 text-blue-100" />
                  </button>
                </div>

                {/* Modal Content */}
                <div className="p-6 overflow-y-auto space-y-8">

                  {/* 1. Status & Overview */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-gray-50 dark:bg-slate-800/50 p-4 rounded-xl border border-gray-100 dark:border-slate-800">
                      <label className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 block">Account Status</label>
                      <span className={`inline-flex px-3 py-1 text-sm font-bold rounded-full ${selectedDoctor.verificationStatus === 'approved'
                        ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                        : selectedDoctor.verificationStatus === 'pending'
                          ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400'
                          : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                        }`}>
                        {selectedDoctor.verificationStatus === 'approved' && <UserCheck className="h-4 w-4 mr-1.5" />}
                        {selectedDoctor.verificationStatus === 'pending' && <Clock className="h-4 w-4 mr-1.5" />}
                        {selectedDoctor.verificationStatus || 'Pending'}
                      </span>
                    </div>

                    <div className="bg-gray-50 dark:bg-slate-800/50 p-4 rounded-xl border border-gray-100 dark:border-slate-800">
                      <label className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1 block">PMDC Number</label>
                      <p className="text-gray-900 dark:text-white font-mono font-medium">
                        {selectedDoctor.pmdcNumber || (selectedDoctor.hasLicenseFile ? 'License Attached' : 'N/A')}
                      </p>
                    </div>

                    <div className="bg-gray-50 dark:bg-slate-800/50 p-4 rounded-xl border border-gray-100 dark:border-slate-800">
                      <label className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1 block">Contact</label>
                      <p className="text-gray-900 dark:text-white text-sm font-medium truncate" title={selectedDoctor.email}>{selectedDoctor.email}</p>
                      <p className="text-gray-500 dark:text-gray-400 text-xs mt-1">{selectedDoctor.phone}</p>
                    </div>

                    <div className="bg-gray-50 dark:bg-slate-800/50 p-4 rounded-xl border border-gray-100 dark:border-slate-800 flex flex-col justify-between">
                      <label className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1 block">Recommendation</label>
                      <button
                        onClick={() => handleToggleElite(selectedDoctor)}
                        className={`w-full py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${selectedDoctor.isElite ? 'bg-amber-500 text-white shadow-lg shadow-amber-200' : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-400'}`}
                      >
                        <Award className="h-4 w-4" />
                        {selectedDoctor.isElite ? 'Highly Recommended' : 'Promote to Elite'}
                      </button>
                    </div>
                  </div>

                  {/* 2. Clinics Management Section */}
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                        <span className="w-1 h-6 bg-blue-500 rounded-full"></span>
                        Clinic Locations
                      </h3>
                      {selectedDoctor.clinics && (
                        <div className="flex gap-2 text-xs font-medium">
                          <span className="px-2 py-1 bg-blue-50 text-blue-700 rounded-md dark:bg-blue-900/20 dark:text-blue-300">
                            Total: {selectedDoctor.clinics.length}
                          </span>
                          <span className="px-2 py-1 bg-green-50 text-green-700 rounded-md dark:bg-green-900/20 dark:text-green-300">
                            Active: {selectedDoctor.clinics.filter(c => !c.isDeleted).length}
                          </span>
                          <span className="px-2 py-1 bg-red-50 text-red-700 rounded-md dark:bg-red-900/20 dark:text-red-300">
                            Disabled: {selectedDoctor.clinics.filter(c => c.isDeleted).length}
                          </span>
                        </div>
                      )}
                    </div>

                    {selectedDoctor.clinics && selectedDoctor.clinics.length > 0 ? (
                      <div className="space-y-3">
                        {selectedDoctor.clinics.map((clinic, index) => {
                          const isDeleted = clinic.isDeleted;
                          return (
                            <div
                              key={index}
                              className={`p-5 rounded-2xl border transition-all ${isDeleted
                                ? 'bg-gray-50 border-gray-200 dark:bg-slate-900/50 dark:border-slate-800 opacity-70 grayscale-[0.5]'
                                : 'bg-white border-blue-100 shadow-sm dark:bg-slate-800 dark:border-slate-700 hover:shadow-md'
                                }`}
                            >
                              <div className="flex justify-between items-start mb-3">
                                <div>
                                  <h4 className={`font-bold text-base flex items-center gap-2 ${isDeleted ? 'text-gray-600 dark:text-gray-400' : 'text-blue-600 dark:text-blue-400'}`}>
                                    {clinic.clinicName || `Clinic ${index + 1}`}
                                    {isDeleted && (
                                      <span className="px-2 py-0.5 bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 text-[10px] uppercase font-black tracking-wider rounded-md">
                                        Disabled
                                      </span>
                                    )}
                                    {!isDeleted && (
                                      <span className="px-2 py-0.5 bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 text-[10px] uppercase font-black tracking-wider rounded-md">
                                        Active
                                      </span>
                                    )}
                                  </h4>
                                </div>
                                <div className="text-right">
                                  <span className={`text-sm font-bold ${isDeleted ? 'text-gray-500' : 'text-green-600 dark:text-green-400'}`}>
                                    PKR {clinic.consultationFee}
                                  </span>
                                  <span className="block text-[10px] text-gray-400 uppercase font-medium">Fee</span>
                                </div>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                                <div className="space-y-3">
                                  <div className="flex items-start gap-2">
                                    <div className="min-w-[4rem] text-xs font-bold text-gray-400 uppercase">Address</div>
                                    <div className="text-gray-700 dark:text-gray-300 font-medium">{clinic.address}, {clinic.city}</div>
                                  </div>
                                  <div className="flex items-start gap-2">
                                    <div className="min-w-[4rem] text-xs font-bold text-gray-400 uppercase">Timings</div>
                                    <div className="flex-1 space-y-1">
                                      {clinic.timings ? Object.entries(clinic.timings).map(([day, time]) => (
                                        time.isAvailable && (
                                          <div key={day} className="flex justify-between text-xs border-b border-gray-100 dark:border-slate-700/50 last:border-0 pb-1 last:pb-0">
                                            <span className="capitalize w-20 text-gray-500 dark:text-gray-400 font-medium">{day}</span>
                                            <span className="text-gray-900 dark:text-white font-mono">{time.start} - {time.end}</span>
                                          </div>
                                        )
                                      )) : <span className="text-gray-400 italic">Not Acceptable</span>}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="text-center py-8 bg-gray-50 dark:bg-slate-800/50 rounded-xl border-2 border-dashed border-gray-200 dark:border-slate-800">
                        <p className="text-gray-500 dark:text-gray-400 font-medium">No clinics found for this doctor.</p>
                      </div>
                    )}
                  </div>

                  {/* 3. Bio & Documents */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div>
                      <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider mb-3 flex items-center gap-2">
                        <span className="w-1 h-4 bg-gray-300 rounded-full"></span>
                        Professional Bio
                      </h3>
                      <div className="bg-gray-50 dark:bg-slate-800/50 p-4 rounded-xl text-sm leading-relaxed text-gray-600 dark:text-gray-300 border border-gray-100 dark:border-slate-800">
                        {selectedDoctor.bio || "No biography provided."}
                      </div>
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider mb-3 flex items-center gap-2">
                        <span className="w-1 h-4 bg-gray-300 rounded-full"></span>
                        Verification Documents
                      </h3>
                      <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 p-4 rounded-xl shadow-sm">
                        {selectedDoctor.hasLicenseFile ? (
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className="p-2.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-lg">
                                <FileDown className="h-5 w-5" />
                              </div>
                              <div>
                                <p className="text-sm font-bold text-gray-900 dark:text-white capitalize">Medical License</p>
                                <p className="text-xs text-gray-500 truncate max-w-[150px]">{selectedDoctor.verificationDocument?.filename || 'License Document'}</p>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleViewLicense(selectedDoctor)}
                                className="p-2 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg transition-colors text-gray-600 dark:text-gray-300"
                                title="View Document"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => handleDownloadLicense(selectedDoctor, selectedDoctor.verificationDocument?.filename)}
                                className="p-2 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg transition-colors text-blue-600 dark:text-blue-400"
                                title="Download"
                              >
                                <FileDown className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="text-center py-2">
                            {selectedDoctor.pmdcNumber ? (
                              <>
                                <p className="text-sm text-gray-500">Verified via PMDC Number</p>
                                <p className="text-xs font-mono font-bold mt-1 text-gray-900 dark:text-gray-300">{selectedDoctor.pmdcNumber}</p>
                              </>
                            ) : (
                              <p className="text-sm text-red-500 font-medium">No Verification Provided</p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Danger Zone */}
                  <div className="mt-8 pt-6 border-t border-red-100 dark:border-red-900/30">
                    <button
                      onClick={() => {
                        setShowDetailsModal(false);
                        handleDelete(selectedDoctor._id, selectedDoctor.name);
                      }}
                      className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800/50 hover:bg-red-100 dark:hover:bg-red-900/40 transition-all text-xs font-black uppercase tracking-widest"
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete This Doctor Permanently
                    </button>
                  </div>

                </div>
              </div>
            </div>
          )}

          {/* Delete Confirmation Modal */}
          {showDeleteModal && (
            <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all duration-300">
              <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full shadow-2xl animate-in fade-in zoom-in duration-200 overflow-hidden transform transition-all border border-gray-100 dark:border-slate-800">
                <div className="p-6 text-center">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30 mb-6">
                    <Trash2 className="h-8 w-8 text-red-600 dark:text-red-500" />
                  </div>

                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Confirm Account Deletion</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 font-medium leading-relaxed px-4 text-center">
                    Are you sure you want to permanently remove <span className="font-bold text-gray-800 dark:text-gray-200">{deleteTarget?.name}</span>? This process cannot be undone.
                  </p>

                  <div className="mb-6 text-left">
                    <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-2">
                      Admin Secret Key
                    </label>
                    <input
                      type="password"
                      placeholder="Enter the admin secret key..."
                      value={deleteAdminCode}
                      onChange={(e) => setDeleteAdminCode(e.target.value)}
                      className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-800 border-2 border-red-100 dark:border-red-900/30 rounded-xl focus:ring-0 focus:border-red-500 shadow-sm transition-colors text-sm font-medium text-gray-900 dark:text-white placeholder-gray-400"
                    />
                  </div>

                  <div className="flex gap-3 justify-center">
                    <button
                      onClick={() => setShowDeleteModal(false)}
                      className="px-5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-300 font-semibold hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors text-sm"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={confirmDelete}
                      className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold shadow-lg shadow-red-200 dark:shadow-none transition-colors text-sm flex items-center gap-2"
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete Permanently
                    </button>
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
                          const response = await fetch(`${API_URL}/api${ADMIN_PATH}/doctors/license/${viewingDoctorId}`, {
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

          {/* Edit Professional Modal */}
          {showEditModal && (
            <div className="fixed inset-0 bg-slate-900/60 dark:bg-black/80 backdrop-blur-md flex items-center justify-center z-[100] p-4 animate-fade-in">
              <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl border border-gray-100 dark:border-slate-800 animate-scale-up max-h-[90vh] flex flex-col">
                {/* Modal Header */}
                <div className="p-6 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center bg-gray-50/50 dark:bg-slate-900/50">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-[#38b6ff]/10 rounded-xl">
                      <Edit className="h-5 w-5 text-[#38b6ff]" />
                    </div>
                    <div>
                      <h3 className="text-xl font-black text-[#0f172a] dark:text-white leading-tight">Edit Professional</h3>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">Maintain system data accuracy</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowEditModal(false)}
                    className="p-2 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl transition-colors text-gray-400"
                  >
                    <X className="h-6 w-6" />
                  </button>
                </div>

                {/* Modal Body - Scrollable */}
                <form onSubmit={handleUpdate} className="overflow-y-auto p-6 space-y-5 custom-scrollbar">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {/* Name */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest px-1">Full Name</label>
                      <input
                        type="text"
                        required
                        value={editFormData.name}
                        onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                        className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-[#38b6ff] focus:bg-white dark:focus:bg-slate-900 transition-all text-sm font-bold text-gray-800 dark:text-white"
                      />
                    </div>

                    {/* Email */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest px-1">Email Address</label>
                      <input
                        type="email"
                        required
                        value={editFormData.email}
                        onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                        className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-[#38b6ff] focus:bg-white dark:focus:bg-slate-900 transition-all text-sm font-bold text-gray-800 dark:text-white"
                      />
                    </div>

                    {/* Specialization */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest px-1">Specialization</label>
                      <input
                        type="text"
                        value={editFormData.specialization}
                        onChange={(e) => setEditFormData({ ...editFormData, specialization: e.target.value })}
                        className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-[#38b6ff] focus:bg-white dark:focus:bg-slate-900 transition-all text-sm font-bold text-gray-800 dark:text-white"
                      />
                    </div>

                    {/* PMDC # */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest px-1">PMDC Number</label>
                      <input
                        type="text"
                        value={editFormData.pmdcNumber}
                        onChange={(e) => setEditFormData({ ...editFormData, pmdcNumber: e.target.value })}
                        className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-[#38b6ff] focus:bg-white dark:focus:bg-slate-900 transition-all text-sm font-bold text-gray-800 dark:text-white"
                      />
                    </div>

                    {/* Phone */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest px-1">Contact Phone</label>
                      <input
                        type="text"
                        value={editFormData.phone}
                        onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })}
                        className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-[#38b6ff] focus:bg-white dark:focus:bg-slate-900 transition-all text-sm font-bold text-gray-800 dark:text-white"
                      />
                    </div>

                    {/* Experience */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest px-1">Experience (Years)</label>
                      <input
                        type="number"
                        value={editFormData.experience}
                        onChange={(e) => setEditFormData({ ...editFormData, experience: e.target.value })}
                        className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-[#38b6ff] focus:bg-white dark:focus:bg-slate-900 transition-all text-sm font-bold text-gray-800 dark:text-white"
                      />
                    </div>

                    {/* City */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest px-1">City</label>
                      <input
                        type="text"
                        value={editFormData.city}
                        onChange={(e) => setEditFormData({ ...editFormData, city: e.target.value })}
                        className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-[#38b6ff] focus:bg-white dark:focus:bg-slate-900 transition-all text-sm font-bold text-gray-800 dark:text-white"
                      />
                    </div>

                    {/* Consultation Fee */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest px-1">Consultation Fee (PKR)</label>
                      <input
                        type="number"
                        min="500"
                        step="100"
                        value={editFormData.consultationFee}
                        onChange={(e) => setEditFormData({ ...editFormData, consultationFee: e.target.value })}
                        className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-[#38b6ff] focus:bg-white dark:focus:bg-slate-900 transition-all text-sm font-bold text-gray-800 dark:text-white"
                      />
                    </div>

                    {/* Status */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest px-1">Account Status</label>
                      <select
                        value={editFormData.verificationStatus}
                        onChange={(e) => setEditFormData({ ...editFormData, verificationStatus: e.target.value })}
                        className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-[#38b6ff] focus:bg-white dark:focus:bg-slate-900 transition-all text-sm font-bold text-gray-800 dark:text-white"
                      >
                        <option value="pending">Pending</option>
                        <option value="approved">Approved</option>
                        <option value="rejected">Rejected</option>
                      </select>
                    </div>
                  </div>

                  {/* Footer Actions */}
                  <div className="pt-6 border-t border-gray-100 dark:border-slate-800 flex items-center justify-end gap-3 mt-4">
                    <button
                      type="button"
                      onClick={() => setShowEditModal(false)}
                      className="px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest text-gray-500 hover:bg-gray-100 dark:hover:bg-slate-800 transition-all"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="bg-gradient-to-r from-[#38b6ff] to-[#3888ff] text-white px-8 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest hover:shadow-lg hover:shadow-blue-500/20 active:scale-95 transition-all flex items-center gap-2"
                    >
                      <Save className="h-4 w-4" />
                      Save Changes
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
      <Footer role="admin" />
    </div >
  );
};

export default AdminDoctors;
