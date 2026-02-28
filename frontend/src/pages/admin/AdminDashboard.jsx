import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminNavbar from "../../components/admin/AdminNavbar";
import { CheckCircle, XCircle, Eye, FileDown, Users, Stethoscope, Clock, CheckCircle2, BarChart2, Megaphone, Star, X } from "lucide-react";
import toast from 'react-hot-toast';
import Footer from "../../components/common/Footer";
import { TableSkeleton } from "../../components/patient/SkeletonLoaders";
import api from "../../utils/api";
const AdminDashboard = () => {
  const [doctorRequests, setDoctorRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [adminInfo, setAdminInfo] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showLicenseViewer, setShowLicenseViewer] = useState(false);
  const [licenseViewerUrl, setLicenseViewerUrl] = useState(null);
  const [licenseFileName, setLicenseFileName] = useState(null);
  const [viewingDoctorId, setViewingDoctorId] = useState(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectTargetId, setRejectTargetId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [stats, setStats] = useState({
    totalDoctors: 0,
    pendingDoctors: 0,
    verifiedDoctors: 0,
    totalPatients: 0
  });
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

  // Fetch dashboard statistics
  const fetchStats = async () => {
    try {
      const data = await api("/api/admin/dashboard/stats");
      if (data.success) {
        setStats(data.data);
      }
    } catch (error) {
      console.error("Failed to fetch stats:", error);
    }
  };

  // Fetch doctor verification requests
  const fetchDoctorRequests = async () => {
    setLoading(true);
    try {
      const data = await api("/api/admin/doctors/pending");
      setDoctorRequests(data.data || []);
    } catch (error) {
      console.error(error);
      setMessage({ type: 'error', text: error.message || 'Failed to load doctor requests' });

      if (error.status === 401 || error.status === 403) {
        localStorage.removeItem("adminData");
        navigate("/admin/login");
      }
    } finally {
      setLoading(false);
    }
  };


  useEffect(() => {
    if (adminInfo) {
      fetchStats();
      fetchDoctorRequests();
    }
  }, [adminInfo]);

  // Approve doctor
  const handleVerify = async (id) => {
    try {
      await api(`/api/admin/doctors/verify/${id}`, {
        method: "PUT"
      });

      setMessage({ type: 'success', text: 'Doctor verified successfully!' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
      fetchDoctorRequests();
    } catch (error) {
      console.error(error);

      if (error.status === 401 || error.status === 403) {
        localStorage.removeItem("adminData");
        navigate("/admin/login");
        return;
      }

      setMessage({ type: 'error', text: error.message || 'Verification failed' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    }
  };


  // View doctor details
  const handleViewDetails = async (id) => {
    try {
      const data = await api(`/api/admin/doctors/${id}`);
      setSelectedDoctor(data.data);
      setShowDetailsModal(true);
    } catch (error) {
      console.error(error);

      if (error.status === 401 || error.status === 403) {
        localStorage.removeItem("adminData");
        navigate("/admin/login");
        return;
      }

      setMessage({ type: 'error', text: error.message || 'Failed to load doctor details' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    }
  };


  // Reject doctor — opens custom reason modal
  const handleReject = (id) => {
    setRejectTargetId(id);
    setRejectReason('');
    setShowRejectModal(true);
    // Close details modal if open
    setShowDetailsModal(false);
  };

  const performReject = async (id, rejectionReason) => {
    try {
      await api(`/api/admin/doctors/reject/${id}`, {
        method: "PUT",
        body: JSON.stringify({ rejectionReason: rejectionReason || "Rejected by admin" })
      });

      setMessage({ type: 'success', text: 'Doctor rejected! Email notification sent.' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
      fetchDoctorRequests();
    } catch (error) {
      console.error(error);

      if (error.status === 401 || error.status === 403) {
        localStorage.removeItem("adminData");
        navigate("/admin/login");
        return;
      }

      setMessage({ type: 'error', text: error.message || 'Rejection failed' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    }
  };


  // View license (opens in modal)
  const handleViewLicense = async (doctor) => {
    const docPath = doctor.verificationDocument?.path;
    const isExternalUrl = docPath && (docPath.startsWith('http://') || docPath.startsWith('https://'));

    if (!doctor.hasLicenseFile && !doctor.verificationDocument) {
      setMessage({ type: 'error', text: 'No license file available for this doctor' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
      return;
    }

    // Use direct Cloudinary URL if available to bypass CORS/proxy issues
    if (isExternalUrl) {
      setLicenseViewerUrl(docPath);
      setLicenseFileName(doctor.verificationDocument?.filename || 'License Document');
      setViewingDoctorId(doctor._id);
      setShowLicenseViewer(true);
      return;
    }

    try {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      const baseUrl = API_URL.endsWith('/') ? API_URL.slice(0, -1) : API_URL;
      const viewUrl = `${baseUrl}/api/admin/doctors/license/${doctor._id}/view`;



      // Fetch the file with credentials to get the blob
      const response = await fetch(viewUrl, {
        method: 'GET',
        headers: {
          "Authorization": `Bearer ${localStorage.getItem("token")}`
        },
        credentials: "include"
      });

      if (!response.ok) {
        let errorMessage = `License file not found on server (${response.status})`;
        try {
          const errorData = await response.json();
          errorMessage = errorData.message || errorMessage;
        } catch (e) {
          // Response is not JSON
        }
        throw new Error(errorMessage);
      }

      // Check if response is actually a file (not JSON error)
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Server returned an error');
      }

      // Create blob URL for viewing
      const blob = await response.blob();


      if (blob.size === 0) {
        throw new Error('License file is empty');
      }

      const blobUrl = window.URL.createObjectURL(blob);
      const isPdf = blob.type === 'application/pdf' || (doctor.verificationDocument?.filename || '').toLowerCase().endsWith('.pdf');

      setLicenseViewerUrl(blobUrl);
      setLicenseFileName(doctor.verificationDocument?.filename || (isPdf ? 'License.pdf' : 'License.jpg'));
      setViewingDoctorId(doctor._id);
      setShowLicenseViewer(true);
    } catch (error) {
      console.error('Error loading license:', error);
      setMessage({
        type: 'error',
        text: error.message || 'Failed to load license file. Please try downloading instead.'
      });
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
    }
  };

  // Download license
  const handleDownloadLicense = async (doctor, filename = 'license') => {
    const id = doctor?._id || doctor; // Handle both doctor object or just ID
    const docPath = doctor?.verificationDocument?.path;
    const isCloudinary = docPath && docPath.includes('cloudinary.com');

    try {
      setDownloadingId(id);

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
        setDownloadingId(null);
        return;
      }

      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/admin/doctors/license/${id}`, {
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
    } finally {
      setDownloadingId(null);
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

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-slate-950 transition-colors duration-300 flex flex-col">
      <div className="flex-1 flex flex-col">
        <AdminNavbar
          adminName={adminInfo.name}
          onLogout={handleLogout}
          currentPage="dashboard"
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Message Display */}
          {message.text && (
            <div className={`mb-4 p-4 rounded-xl flex items-center space-x-2 font-bold text-sm ${message.type === 'success'
              ? 'bg-[#7ed957]/10 text-[#7ed957] border border-[#7ed957]/20'
              : 'bg-red-50 text-red-600 border border-red-100 dark:bg-red-900/20 dark:text-red-400 dark:border-red-900/30'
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
          <div className="mb-8 animate-slide-in-bottom">
            <h1 className="text-4xl font-black text-[#0f172a] dark:text-white tracking-tight transition-colors">Admin <span className="text-[#38b6ff]">Dashboard</span></h1>
            <p className="text-sm font-bold text-gray-400 uppercase tracking-widest mt-2 px-1">System Control & Management Center</p>
          </div>

          {/* Statistics Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8 mt-4">
            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-xl shadow-slate-200/50 dark:shadow-none border border-gray-100 dark:border-slate-800 transition-all hover:-translate-y-1 group">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-[#38b6ff]/10 rounded-2xl group-hover:bg-[#38b6ff]/20 transition-colors">
                  <Stethoscope className="h-6 w-6 text-[#38b6ff]" />
                </div>
                <div>
                  <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Total Doctors</p>
                  <h3 className="text-2xl font-black text-[#0f172a] dark:text-white">{stats.totalDoctors}</h3>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-xl shadow-slate-200/50 dark:shadow-none border border-gray-100 dark:border-slate-800 transition-all hover:-translate-y-1 group border-l-4 border-l-[#7ed957]">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-[#7ed957]/10 rounded-2xl group-hover:bg-[#7ed957]/20 transition-colors">
                  <Clock className="h-6 w-6 text-[#7ed957]" />
                </div>
                <div>
                  <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Pending Requests</p>
                  <h3 className="text-2xl font-black text-[#0f172a] dark:text-white">{stats.pendingDoctors}</h3>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-xl shadow-slate-200/50 dark:shadow-none border border-gray-100 dark:border-slate-800 transition-all hover:-translate-y-1 group">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-[#38b6ff]/10 rounded-2xl group-hover:bg-[#38b6ff]/20 transition-colors">
                  <Users className="h-6 w-6 text-[#38b6ff]" />
                </div>
                <div>
                  <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Total Patients</p>
                  <h3 className="text-2xl font-black text-[#0f172a] dark:text-white">{stats.totalPatients}</h3>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-xl shadow-slate-200/50 dark:shadow-none border border-gray-100 dark:border-slate-800 transition-all hover:-translate-y-1 group">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-indigo-500/10 rounded-2xl group-hover:bg-indigo-500/20 transition-colors">
                  <CheckCircle2 className="h-6 w-6 text-indigo-500" />
                </div>
                <div>
                  <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Verified Doctors</p>
                  <h3 className="text-2xl font-black text-[#0f172a] dark:text-white">{stats.verifiedDoctors}</h3>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Management Section */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <button
              onClick={() => navigate('/admin/doctors')}
              className="flex items-center justify-between p-5 bg-gradient-to-r from-[#38b6ff] to-[#3888ff] rounded-3xl text-white shadow-xl shadow-blue-500/20 hover:scale-[1.02] transition-all active:scale-95 text-left"
            >
              <div>
                <h3 className="text-sm font-black uppercase tracking-tighter">Doctors</h3>
                <p className="text-[10px] font-bold text-white/80 mt-0.5">Verified practitioners</p>
              </div>
              <Stethoscope className="h-8 w-8 opacity-40" />
            </button>

            <button
              onClick={() => navigate('/admin/patients')}
              className="flex items-center justify-between p-5 bg-gradient-to-r from-[#7ed957] to-[#68b548] rounded-3xl text-white shadow-xl shadow-green-500/20 hover:scale-[1.02] transition-all active:scale-95 text-left"
            >
              <div>
                <h3 className="text-sm font-black uppercase tracking-tighter">Patients</h3>
                <p className="text-[10px] font-bold text-white/80 mt-0.5">Registered users</p>
              </div>
              <Users className="h-8 w-8 opacity-40" />
            </button>

            <button
              onClick={() => navigate('/admin/analytics')}
              className="flex items-center justify-between p-5 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-3xl text-white shadow-xl shadow-indigo-500/20 hover:scale-[1.02] transition-all active:scale-95 text-left"
            >
              <div>
                <h3 className="text-sm font-black uppercase tracking-tighter">Analytics</h3>
                <p className="text-[10px] font-bold text-white/80 mt-0.5">Platform insights</p>
              </div>
              <BarChart2 className="h-8 w-8 opacity-40" />
            </button>

            <button
              onClick={() => navigate('/admin/broadcast')}
              className="flex items-center justify-between p-5 bg-gradient-to-r from-amber-400 to-orange-500 rounded-3xl text-white shadow-xl shadow-amber-500/20 hover:scale-[1.02] transition-all active:scale-95 text-left"
            >
              <div>
                <h3 className="text-sm font-black uppercase tracking-tighter">Broadcast</h3>
                <p className="text-[10px] font-bold text-white/80 mt-0.5">Send announcements</p>
              </div>
              <Megaphone className="h-8 w-8 opacity-40" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            <button
              onClick={() => navigate('/admin/reviews')}
              className="flex items-center justify-between p-5 bg-gradient-to-r from-rose-500 to-pink-600 rounded-3xl text-white shadow-xl shadow-rose-500/20 hover:scale-[1.02] transition-all active:scale-95 text-left"
            >
              <div>
                <h3 className="text-sm font-black uppercase tracking-tighter">Manage Reviews</h3>
                <p className="text-[10px] font-bold text-white/80 mt-0.5">View & remove inappropriate reviews</p>
              </div>
              <Star className="h-8 w-8 opacity-40" />
            </button>

            <div className="flex items-center justify-between p-5 bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm">
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-tighter">System Status</h3>
                <p className="text-[10px] font-bold text-[#7ed957] mt-0.5 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-[#7ed957] animate-pulse inline-block"></span> All systems operational</p>
              </div>
              <CheckCircle2 className="h-8 w-8 text-[#7ed957] opacity-70" />
            </div>
          </div>


          {/* Doctor Requests Section */}
          <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl shadow-xl shadow-slate-200/50 dark:shadow-none border border-gray-100 dark:border-slate-800 overflow-hidden transition-all duration-500 animate-slide-in-bottom [animation-delay:200ms]">
            <h2 className="text-xl font-black text-[#0f172a] dark:text-white mb-6 flex items-center gap-3">
              <div className="p-2 bg-[#7ed957]/10 rounded-xl">
                <CheckCircle2 className="h-5 w-5 text-[#7ed957] animate-bounce-subtle" />
              </div>
              Doctor Verification Requests
            </h2>

            {loading ? (
              <div className="py-6">
                <TableSkeleton rows={6} cols={5} />
              </div>
            ) : doctorRequests.length === 0 ? (
              <div className="text-center py-12 animate-fade-in">
                <Users className="h-16 w-16 text-gray-200 dark:text-slate-800 mx-auto mb-4" />
                <p className="text-gray-500 dark:text-gray-400 font-medium">No pending doctor verification requests</p>
              </div>
            ) : (
              <div className="admin-scroll rounded-2xl">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="bg-[#0f172a] dark:bg-slate-800">
                      <th className="p-4 text-left text-[10px] font-black text-white uppercase tracking-widest rounded-tl-2xl">Medical Professional</th>
                      <th className="p-4 text-left text-[10px] font-black text-white uppercase tracking-widest">Specialization</th>
                      <th className="p-4 text-left text-[10px] font-black text-white uppercase tracking-widest">PMDC #</th>
                      <th className="p-4 text-left text-[10px] font-black text-white uppercase tracking-widest">Location</th>
                      <th className="p-4 text-left text-[10px] font-black text-white uppercase tracking-widest">License</th>
                      <th className="p-4 text-left text-[10px] font-black text-white uppercase tracking-widest rounded-tr-2xl text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-slate-700">
                    {doctorRequests.map((doc, index) => (
                      <tr
                        key={doc._id}
                        className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-all duration-300 animate-slide-in-right"
                        style={{ animationDelay: `${(index + 1) * 100}ms` }}
                      >
                        <td className="border border-gray-200 dark:border-slate-700 p-4">
                          <div className="text-gray-900 dark:text-white font-bold">{doc.name}</div>
                          <div className="text-[10px] text-gray-500 font-medium">{doc.email}</div>
                        </td>
                        <td className="border border-gray-200 dark:border-slate-700 p-4">
                          <span className="px-2 py-1 bg-blue-50 dark:bg-blue-900/20 text-[#38b6ff] text-[10px] font-black uppercase rounded-md border border-blue-100 dark:border-blue-900/30">
                            {doc.specialization || 'General'}
                          </span>
                        </td>
                        <td className="border border-gray-200 dark:border-slate-700 p-4 text-gray-900 dark:text-gray-300 font-mono text-sm uppercase tracking-tighter font-bold">
                          {doc.pmdcNumber || (doc.hasLicenseFile ? 'LICENSE' : '—')}
                        </td>
                        <td className="border border-gray-200 dark:border-slate-700 p-4">
                          <div className="text-gray-900 dark:text-white text-xs font-bold">{doc.clinicName || 'Not Set'}</div>
                          <div className="text-[10px] text-gray-400 font-medium">{doc.city || 'Unknown City'}</div>
                        </td>
                        <td className="border border-gray-200 dark:border-slate-700 p-4">
                          {doc.hasLicenseFile ? (
                            <div className="flex gap-2 items-center">
                              <button
                                className="text-[#38b6ff] hover:text-[#38b6ff] dark:hover:text-[#38b6ff] font-bold text-xs flex items-center gap-1 group transition-all"
                                onClick={() => handleViewLicense(doc)}
                              >
                                <div className="p-1.5 rounded-lg bg-[#38b6ff]/10 group-hover:bg-[#38b6ff]/20 transition-colors">
                                  <Eye className="h-3.5 w-3.5" />
                                </div>
                                View
                              </button>
                              <span className="text-gray-200 dark:text-slate-800">|</span>
                              <button
                                className="text-[#38b6ff] hover:text-[#38b6ff] font-bold text-xs flex items-center gap-1 group transition-all"
                                onClick={() => handleDownloadLicense(doc, doc.verificationDocument?.filename || 'license')}
                                disabled={downloadingId === doc._id}
                              >
                                <div className="p-1.5 rounded-lg bg-[#38b6ff]/10 group-hover:bg-[#38b6ff]/20 transition-colors">
                                  <FileDown className="h-3.5 w-3.5" />
                                </div>
                                {downloadingId === doc._id ? "..." : "Get"}
                              </button>
                            </div>
                          ) : doc.pmdcNumber ? (
                            <div className="text-sm">
                              <span className="text-[#7ed957] font-black uppercase tracking-wider text-[10px] bg-[#7ed957]/10 px-2 py-1 rounded-full">PMDC Verified</span>
                            </div>
                          ) : (
                            <span className="text-gray-400 text-[10px] font-bold uppercase">No Document</span>
                          )}
                        </td>
                        <td className="border border-gray-200 dark:border-slate-700 p-4">
                          <div className="flex gap-2 justify-center">
                            <button
                              className="bg-[#38b6ff] hover:bg-[#38b6ff]/90 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-blue-500/10 transition-all hover:-translate-y-0.5 active:scale-95"
                              onClick={() => handleViewDetails(doc._id)}
                            >
                              Details
                            </button>
                            <button
                              className="bg-[#7ed957] hover:bg-[#7ed957]/90 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-green-500/10 transition-all hover:-translate-y-0.5 active:scale-95"
                              onClick={() => handleVerify(doc._id)}
                            >
                              Verify
                            </button>
                            <button
                              className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-red-500/10 transition-all hover:-translate-y-0.5 active:scale-95"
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
            <div className="fixed inset-0 bg-slate-900/30 dark:bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all duration-300">
              <div className="bg-white dark:bg-slate-900 rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in duration-200 text-gray-900 dark:text-white transition-colors">
                <div className="p-6">
                  <div className="flex justify-between items-center mb-4">
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Doctor Details</h2>
                    <button
                      onClick={() => setShowDetailsModal(false)}
                      className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 text-2xl"
                    >
                      ×
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <h3 className="font-semibold text-gray-700 dark:text-gray-300 mb-2">Personal Information</h3>
                      <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                        <p><span className="font-medium text-gray-900 dark:text-white">Name:</span> {selectedDoctor.name}</p>
                        <p><span className="font-medium text-gray-900 dark:text-white">Email:</span> {selectedDoctor.email}</p>
                        <p><span className="font-medium text-gray-900 dark:text-white">Phone:</span> {selectedDoctor.phone || '—'}</p>
                      </div>
                    </div>

                    <div>
                      <h3 className="font-semibold text-gray-700 dark:text-gray-300 mb-2">Professional Details</h3>
                      <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                        <p><span className="font-medium text-gray-900 dark:text-white">Specialization:</span> {selectedDoctor.specialization}</p>
                        <p><span className="font-medium text-gray-900 dark:text-white">Experience:</span> {selectedDoctor.experience} years</p>
                        <p><span className="font-medium text-gray-900 dark:text-white">PMDC Number:</span> {selectedDoctor.pmdcNumber || '—'}</p>
                      </div>
                    </div>

                    <div>
                      <h3 className="font-semibold text-gray-700 dark:text-gray-300 mb-2">Clinic Information</h3>
                      <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                        <p><span className="font-medium text-gray-900 dark:text-white">Clinic Name:</span> {selectedDoctor.clinicName || '—'}</p>
                        <p><span className="font-medium text-gray-900 dark:text-white">City:</span> {selectedDoctor.city}</p>
                        <p><span className="font-medium text-gray-900 dark:text-white">Address:</span> {selectedDoctor.address || '—'}</p>
                        <p><span className="font-medium text-gray-900 dark:text-white">Consultation Fee:</span> PKR {selectedDoctor.consultationFee}</p>
                      </div>
                    </div>

                    <div>
                      <h3 className="font-semibold text-gray-700 dark:text-gray-300 mb-2">Verification</h3>
                      <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                        <p><span className="font-bold text-gray-900 dark:text-white uppercase tracking-tight text-xs">Status:</span>
                          <span className={`ml-2 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${selectedDoctor.verificationStatus === 'approved' ? 'bg-[#7ed957]/10 text-[#7ed957] border border-[#7ed957]/20' :
                            selectedDoctor.verificationStatus === 'rejected' ? 'bg-red-50 text-red-600 border border-red-100 dark:bg-red-900/20 dark:text-red-400 dark:border-red-900/30' :
                              'bg-[#38b6ff]/10 text-[#38b6ff] border border-[#38b6ff]/20'
                            }`}>
                            {selectedDoctor.verificationStatus}
                          </span>
                        </p>
                        {selectedDoctor.hasLicenseFile && (
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-gray-900 dark:text-white">License:</span>
                            <button
                              onClick={() => handleViewLicense(selectedDoctor)}
                              className="text-[#38b6ff] hover:underline flex items-center gap-1 font-bold"
                            >
                              <Eye className="h-4 w-4" />
                              View License
                            </button>
                            <span className="text-gray-400">|</span>
                            <button
                              onClick={() => handleDownloadLicense(selectedDoctor._id, selectedDoctor.verificationDocument?.filename || 'license')}
                              className="text-[#38b6ff] hover:text-blue-600 dark:hover:text-blue-400 underline flex items-center gap-1"
                            >
                              <FileDown className="h-4 w-4" />
                              Download
                            </button>
                          </div>
                        )}
                        {selectedDoctor.bio && (
                          <div>
                            <span className="font-medium text-gray-900 dark:text-white">Bio:</span>
                            <p className="mt-1 text-gray-600 dark:text-gray-400">{selectedDoctor.bio}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 flex justify-end gap-2">
                    <button
                      onClick={() => setShowDetailsModal(false)}
                      className="px-6 py-2.5 border-2 border-gray-100 dark:border-slate-700 rounded-xl font-bold text-gray-500 hover:bg-gray-50 dark:hover:bg-slate-800 transition-all dark:text-gray-400"
                    >
                      Close
                    </button>
                    <button
                      onClick={() => {
                        handleVerify(selectedDoctor._id);
                        setShowDetailsModal(false);
                      }}
                      className="px-8 py-2.5 bg-[#7ed957] text-white rounded-xl font-black uppercase tracking-widest text-[10px] shadow-lg shadow-green-100 dark:shadow-none active:scale-95 transition-all"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => {
                        handleReject(selectedDoctor._id);
                        setShowDetailsModal(false);
                      }}
                      className="px-8 py-2.5 bg-red-500 text-white rounded-xl font-black uppercase tracking-widest text-[10px] shadow-lg shadow-red-100 dark:shadow-none active:scale-95 transition-all"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* License Viewer Modal */}
          {showLicenseViewer && licenseViewerUrl && (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
              <div className="bg-white dark:bg-slate-900 rounded-lg max-w-6xl w-full max-h-[95vh] flex flex-col shadow-2xl transition-colors">
                <div className="flex justify-between items-center p-4 border-b border-gray-200 dark:border-slate-700">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">View License Document</h2>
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
                      className="px-4 py-2 bg-[#38b6ff] text-white rounded-xl font-bold hover:bg-[#38b6ff]/90 transition-all shadow-md active:scale-95 flex items-center gap-2"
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
                <div className="flex-1 overflow-auto p-4 bg-gray-100 dark:bg-slate-950">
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
                          const errorDiv = document.createElement('div');
                          errorDiv.className = 'text-center p-8 bg-white dark:bg-slate-800 rounded-xl shadow-sm';
                          errorDiv.innerHTML = `
                            <div class="flex flex-col items-center gap-4">
                              <p class="text-gray-500 dark:text-gray-400 font-medium">Unable to display this file format directly in the browser.</p>
                              <p class="text-xs text-gray-400">Please download the file to view it on your device.</p>
                            </div>
                          `;
                          e.target.parentElement.appendChild(errorDiv);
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

      {/* Custom Rejection Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-2xl max-w-md w-full p-8 border border-red-100 dark:border-red-900/30 animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h2 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tight">Reject Doctor</h2>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Provide a reason — it will be emailed to the doctor</p>
              </div>
              <button
                onClick={() => setShowRejectModal(false)}
                className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wide block mb-2">Rejection Reason</label>
                <textarea
                  value={rejectReason}
                  onChange={e => setRejectReason(e.target.value)}
                  rows={4}
                  maxLength={500}
                  placeholder="e.g. License document is unreadable. Please resubmit with a clearer scan..."
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 rounded-2xl font-medium text-slate-800 dark:text-slate-200 text-sm focus:outline-none focus:ring-4 focus:ring-red-100 dark:focus:ring-red-900/30 resize-none border border-slate-100 dark:border-slate-700"
                />
                <span className="text-[9px] text-slate-400 font-bold">{rejectReason.length}/500</span>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowRejectModal(false)}
                className="flex-1 py-3 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-200 dark:hover:bg-slate-700 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowRejectModal(false);
                  performReject(rejectTargetId, rejectReason || 'Document verification failed or incomplete information provided.');
                }}
                className="flex-[2] py-3 bg-red-500 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-red-600 active:scale-95 transition-all shadow-lg shadow-red-400/20 flex items-center justify-center gap-2"
              >
                <XCircle className="w-4 h-4" />
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;