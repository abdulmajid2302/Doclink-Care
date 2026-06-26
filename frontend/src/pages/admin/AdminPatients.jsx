import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminNavbar from "../../components/admin/AdminNavbar";
import { CheckCircle, XCircle, Eye, Trash2, Search, Users, ShieldOff, Shield, Edit, Save, X } from "lucide-react";
import toast from 'react-hot-toast';
import Footer from "../../components/common/Footer";
import { TableSkeleton } from "../../components/patient/SkeletonLoaders";
import { ADMIN_PATH } from "../../utils/config";
import api, { API_URL } from "../../utils/api";
import AdminActionMenu from "../../components/admin/AdminActionMenu";

const AdminPatients = () => {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [adminInfo, setAdminInfo] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteAdminCode, setDeleteAdminCode] = useState('');
  const [showEditModal, setShowEditModal] = useState(false);
  const [openActionMenuId, setOpenActionMenuId] = useState(null);
  const actionMenuRef = useRef(null);
  const [editFormData, setEditFormData] = useState({
    name: '',
    email: '',
    phone: '',
    gender: '',
    dob: ''
  });
  const [suspendingId, setSuspendingId] = useState(null);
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

  // Fetch all patients
  const fetchPatients = async () => {
    setLoading(true);
    try {
      const endpoint = searchTerm
        ? `/api${ADMIN_PATH}/patients/all?search=${encodeURIComponent(searchTerm)}`
        : `/api${ADMIN_PATH}/patients/all`;

      const data = await api(endpoint);

      if (data.success && data.data) {
        setPatients(data.data || []);
      } else {
        throw new Error(data.message || 'Failed to load patients');
      }
    } catch (error) {
      console.error('Error fetching patients:', error);
      if (error.message?.includes('401') || error.message?.includes('403') || error.status === 401 || error.status === 403) {
        localStorage.removeItem("adminData");
        navigate(`${ADMIN_PATH}/login`);
        return;
      }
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
     
  }, [adminInfo, searchTerm]);

  // Delete patient
  // Toggle suspend patient
  const handleEdit = (patient) => {
    setSelectedPatient(patient);
    setEditFormData({
      name: patient.name || '',
      email: patient.email || '',
      phone: patient.phone || '',
      gender: patient.gender || 'male',
      dob: patient.dob ? new Date(patient.dob).toISOString().split('T')[0] : ''
    });
    setShowEditModal(true);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      await api(`/api${ADMIN_PATH}/patients/update/${selectedPatient._id}`, {
        method: "PUT",
        body: JSON.stringify(editFormData)
      });
      toast.success('Patient record updated');
      setShowEditModal(false);
      fetchPatients();
    } catch (error) {
      toast.error(error.message || 'Update failed');
    }
  };

  const handleToggleSuspend = async (patient) => {
    setSuspendingId(patient._id);
    try {
      const data = await api(`/api${ADMIN_PATH}/patients/suspend/${patient._id}`, {
        method: "PUT",
        body: JSON.stringify({ reason: patient.isSuspended ? '' : 'Suspended by admin' })
      });
      if (data.success) {
        toast.success(data.message);
        fetchPatients();
      } else {
        toast.error(data.message || 'Failed to update');
      }
    } catch (error) {
      toast.error('Failed to update suspension status');
    } finally {
      setSuspendingId(null);
    }
  };

  // Delete patient (initiate)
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
      await api(`/api${ADMIN_PATH}/patients/delete/${deleteTarget.id}`, {
        method: "DELETE",
        body: JSON.stringify({ adminCode: deleteAdminCode })
      });

      setMessage({ type: 'success', text: 'Patient removed successfully!' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
      fetchPatients();
      setShowDeleteModal(false);
      setDeleteTarget(null);
      setDeleteAdminCode('');
    } catch (error) {
      console.error(error);
      if (error.status === 401 || error.status === 403) {
        localStorage.removeItem("adminData");
        navigate(`${ADMIN_PATH}/login`);
        return;
      }
      setMessage({ type: 'error', text: 'Failed to remove patient' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
      setShowDeleteModal(false);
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
      await api(`/api${ADMIN_PATH}/logout`, { method: "POST" });
    } catch (error) {
      console.error("Logout error:", error);
    }

    localStorage.removeItem("adminData");
    toast.success('Admin logged out');
    navigate(`${ADMIN_PATH}/login`);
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
    <div className="min-h-screen bg-gray-100 dark:bg-slate-950 transition-colors duration-300 flex flex-col page-shell">
      <div className="flex-1 flex flex-col">
        <AdminNavbar
          adminName={adminInfo.name}
          onLogout={handleLogout}
          currentPage="patients"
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
            <h1 className="text-4xl font-black text-[#0f172a] dark:text-white tracking-tight transition-colors">Patient Registry</h1>
            <p className="text-gray-400 font-bold uppercase tracking-widest text-[10px] mt-1">Management Portal for Registered Patients</p>
          </div>

          {/* Search */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-lg shadow mb-6 transition-colors">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
              <input
                type="text"
                placeholder="Search by name, email, or phone..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-[#0f172a] dark:text-white font-medium placeholder:text-gray-400 dark:bg-slate-800 transition-colors"
              />
            </div>
          </div>

          {/* Patients List */}
          {loading ? (
            <div className="py-6">
              <TableSkeleton rows={8} cols={6} />
            </div>
          ) : filteredPatients.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-lg shadow p-12 text-center transition-colors">
              <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 dark:text-gray-400">No patients found</p>
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 rounded-lg shadow transition-colors w-full rounded-lg min-h-[760px]">
              <div className="admin-scroll rounded-lg">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-800 min-w-[1000px]">
                  <thead className="bg-gray-50 dark:bg-slate-800/50 border-b border-gray-100 dark:border-slate-800 transition-colors">
                    <tr>
                      <th className="px-6 py-4 text-left text-[10px] font-black text-[#0f172a]/60 dark:text-slate-400 uppercase tracking-widest">
                        Patient Identity
                      </th>
                      <th className="px-6 py-4 text-left text-[10px] font-black text-[#0f172a]/60 dark:text-slate-400 uppercase tracking-widest">
                        Email Address
                      </th>
                      <th className="px-6 py-4 text-left text-[10px] font-black text-[#0f172a]/60 dark:text-slate-400 uppercase tracking-widest">
                        Phone Contact
                      </th>
                      <th className="px-6 py-4 text-left text-[10px] font-black text-[#0f172a]/60 dark:text-slate-400 uppercase tracking-widest">
                        Gender
                      </th>
                      <th className="px-6 py-4 text-left text-[10px] font-black text-[#0f172a]/60 dark:text-slate-400 uppercase tracking-widest">
                        Date of Birth
                      </th>
                      <th className="px-6 py-4 text-left text-[10px] font-black text-[#0f172a]/60 dark:text-slate-400 uppercase tracking-widest">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-200 dark:divide-slate-800">
                    {filteredPatients.map((patient) => (
                      <tr key={patient._id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="flex-shrink-0 h-10 w-10">
                              {patient.profileImage ? (
                                <img
                                  className="h-10 w-10 rounded-full object-cover border border-gray-200 dark:border-slate-700"
                                  src={patient.profileImage.startsWith('http') ? patient.profileImage : `http://localhost:5000${patient.profileImage}`}
                                  alt=""
                                />
                              ) : (
                                <div className="h-10 w-10 rounded-full border border-gray-200 dark:border-slate-700 bg-gray-50 flex items-center justify-center">
                                  <Users className="h-5 w-5 text-gray-400" />
                                </div>
                              )}
                            </div>
                            <div className="ml-4">
                              <div className="text-sm font-medium text-gray-900 dark:text-white flex items-center gap-2">
                                {patient.name}
                                {patient.isSuspended && (
                                  <span className="text-[9px] font-black px-2 py-0.5 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-full uppercase tracking-wider">Suspended</span>
                                )}
                              </div>
                              {patient.profileImage && <div className="text-[10px] text-green-600 dark:text-green-400 font-bold">Has photo</div>}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {patient.email}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {patient.phone || 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {patient.gender ? patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1) : 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {patient.dateOfBirth ? new Date(patient.dateOfBirth).toLocaleDateString() : 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium align-middle">
                          <div ref={openActionMenuId === patient._id ? actionMenuRef : null} className="flex justify-end">
                            <AdminActionMenu
                              open={openActionMenuId === patient._id}
                              onToggle={() => setOpenActionMenuId((current) => current === patient._id ? null : patient._id)}
                              label={`Open actions for ${patient.name}`}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenActionMenuId(null);
                                  handleEdit(patient);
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
                                  setSelectedPatient(patient);
                                  setShowDetailsModal(true);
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
                                  handleToggleSuspend(patient);
                                }}
                                disabled={suspendingId === patient._id}
                                className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 dark:text-gray-200 dark:hover:bg-slate-800"
                              >
                                {patient.isSuspended ? <Shield className="h-4 w-4 text-[#7ed957]" /> : <ShieldOff className="h-4 w-4 text-amber-500" />}
                                {suspendingId === patient._id ? 'Updating status...' : patient.isSuspended ? 'Unsuspend' : 'Suspend'}
                              </button>
                              <div className="mx-2 my-2 h-px bg-gray-100 dark:bg-slate-800" />
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenActionMenuId(null);
                                  handleDelete(patient._id, patient.name);
                                }}
                                className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                              >
                                <Trash2 className="h-4 w-4" />
                                Delete patient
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
          {showDetailsModal && selectedPatient && (
            <div className="fixed inset-0 bg-slate-900/30 dark:bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all duration-300">
              <div className="bg-white dark:bg-slate-900 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl animate-in fade-in zoom-in duration-200 transition-colors">
                <div className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Patient Details</h2>
                    <button
                      onClick={() => setShowDetailsModal(false)}
                      className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                    >
                      <XCircle className="h-6 w-6" />
                    </button>
                  </div>

                  <div className="flex flex-col items-center mb-6">
                    <div className="h-24 w-24 rounded-full border-4 border-blue-50 dark:border-blue-900/20 overflow-hidden shadow-sm mb-3">
                      {selectedPatient.profileImage ? (
                        <img
                          className="h-full w-full object-cover"
                          src={selectedPatient.profileImage.startsWith('http') ? selectedPatient.profileImage : `http://localhost:5000${selectedPatient.profileImage}`}
                          alt={selectedPatient.name}
                        />
                      ) : (
                        <div className="h-full w-full bg-gray-50 flex items-center justify-center">
                          <Users className="h-10 w-10 text-gray-400" />
                        </div>
                      )}
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white">{selectedPatient.name}</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{selectedPatient.email}</p>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Name</label>
                      <p className="text-gray-900 dark:text-white">{selectedPatient.name}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Email</label>
                      <p className="text-gray-900 dark:text-white">{selectedPatient.email}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Phone</label>
                      <p className="text-gray-900 dark:text-white">{selectedPatient.phone || 'N/A'}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Gender</label>
                      <p className="text-gray-900 dark:text-white">
                        {selectedPatient.gender ? selectedPatient.gender.charAt(0).toUpperCase() + selectedPatient.gender.slice(1) : 'N/A'}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Date of Birth</label>
                      <p className="text-gray-900 dark:text-white">
                        {selectedPatient.dateOfBirth ? new Date(selectedPatient.dateOfBirth).toLocaleDateString() : 'N/A'}
                      </p>
                    </div>
                    {selectedPatient.bloodGroup && (
                      <div>
                        <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Blood Group</label>
                        <p className="text-gray-900 dark:text-white">{selectedPatient.bloodGroup}</p>
                      </div>
                    )}
                    <div>
                      <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Registered On</label>
                      <p className="text-gray-900 dark:text-white">
                        {selectedPatient.createdAt ? new Date(selectedPatient.createdAt).toLocaleString() : 'N/A'}
                      </p>
                    </div>
                  </div>

                  {/* Danger Zone */}
                  <div className="mt-6 pt-6 border-t border-red-100 dark:border-red-900/30">
                    <button
                      onClick={() => {
                        setShowDetailsModal(false);
                        handleDelete(selectedPatient._id, selectedPatient.name);
                      }}
                      className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800/50 hover:bg-red-100 dark:hover:bg-red-900/40 transition-all text-xs font-black uppercase tracking-widest"
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete This Patient Permanently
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

          {/* Edit Patient Modal */}
          {showEditModal && (
            <div className="fixed inset-0 bg-slate-900/60 dark:bg-black/80 backdrop-blur-md flex items-center justify-center z-[100] p-4 animate-fade-in">
              <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl border border-gray-100 dark:border-slate-800 animate-scale-up flex flex-col">
                {/* Modal Header */}
                <div className="p-6 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center bg-gray-50/50 dark:bg-slate-900/50">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-[#7ed957]/20 rounded-xl">
                      <Edit className="h-5 w-5 text-[#7ed957]" />
                    </div>
                    <div>
                      <h3 className="text-xl font-black text-[#0f172a] dark:text-white leading-tight">Edit Patient</h3>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">Maintain system record accuracy</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowEditModal(false)}
                    className="p-2 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl transition-colors text-gray-400"
                  >
                    <X className="h-6 w-6" />
                  </button>
                </div>

                {/* Modal Body */}
                <form onSubmit={handleUpdate} className="p-6 space-y-4 font-sans">
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">Full Name</label>
                      <input
                        type="text"
                        required
                        value={editFormData.name}
                        onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                        className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-[#7ed957] focus:bg-white dark:focus:bg-slate-900 transition-all text-sm font-bold"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">Email Address</label>
                      <input
                        type="email"
                        required
                        value={editFormData.email}
                        onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                        className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-[#7ed957] focus:bg-white dark:focus:bg-slate-900 transition-all text-sm font-bold"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">Phone Number</label>
                      <input
                        type="text"
                        value={editFormData.phone}
                        onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })}
                        className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-[#7ed957] focus:bg-white dark:focus:bg-slate-900 transition-all text-sm font-bold"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">Gender</label>
                        <select
                          value={editFormData.gender}
                          onChange={(e) => setEditFormData({ ...editFormData, gender: e.target.value })}
                          className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-[#7ed957] text-sm font-bold"
                        >
                          <option value="male">Male</option>
                          <option value="female">Female</option>
                          <option value="other">Other</option>
                        </select>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">Date of Birth</label>
                        <input
                          type="date"
                          value={editFormData.dob}
                          onChange={(e) => setEditFormData({ ...editFormData, dob: e.target.value })}
                          className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-[#7ed957] text-sm font-bold"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="pt-6 border-t border-gray-100 dark:border-slate-800 flex items-center justify-end gap-3 mt-4">
                    <button
                      type="button"
                      onClick={() => setShowEditModal(false)}
                      className="px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest text-gray-500 hover:bg-gray-100 transition-all"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="bg-[#7ed957] text-white px-8 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-[#6bc24a] hover:shadow-lg hover:shadow-green-500/20 active:scale-95 transition-all flex items-center gap-2"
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
    </div>
  );
};

export default AdminPatients;

