import React, { useState, useRef } from 'react';
import {
  User,
  Mail,
  Phone,
  MapPin,
  Users,
  Calendar,
  ShieldCheck,
  Pencil,
  Camera,
  Upload,
  Trash2,
  CheckCircle2,
  LogOut,
  X
} from 'lucide-react';

export const DEFAULT_ADMIN_AVATAR =
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80';

export const FALLBACK_ADMIN_AVATAR =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ccircle cx='50' cy='50' r='50' fill='%23541525'/%3E%3Ccircle cx='50' cy='38' r='18' fill='%23FFFFFF'/%3E%3Cpath d='M22 84 C22 66, 35 58, 50 58 C65 58, 78 66, 78 84 Z' fill='%23FFFFFF'/%3E%3C/svg%3E";

const PRESET_AVATARS = [
  { id: 'av1', label: 'Admin Default', url: DEFAULT_ADMIN_AVATAR },
  { id: 'av2', label: 'Default Silhouette', url: FALLBACK_ADMIN_AVATAR },
  { id: 'av3', label: 'Executive Male', url: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=300&q=80' },
  { id: 'av4', label: 'Managing Director', url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=300&q=80' },
  { id: 'av5', label: 'Operations Lead', url: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=300&q=80' },
  { id: 'av6', label: 'Hospitality Head', url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=300&q=80' }
];

export const getInitialAdminProfile = (currentUser) => {
  let savedData = null;
  try {
    const stored = localStorage.getItem('admin_profile_data');
    if (stored) savedData = JSON.parse(stored);
  } catch {
    savedData = null;
  }

  let savedAvatar = null;
  try {
    savedAvatar = localStorage.getItem('admin_profile_avatar');
  } catch {
    savedAvatar = null;
  }

  return {
    name: savedData?.name || currentUser?.name || 'Arthur Pendelton',
    role: savedData?.role || 'Super Administrator',
    email: savedData?.email || currentUser?.email || 'admin@auramocha.com',
    phone: savedData?.phone || currentUser?.phone || '+1 (555) 800-4499',
    location: savedData?.location || 'Bangalore, India',
    gender: savedData?.gender || 'Male',
    dob: savedData?.dob || '12 Aug 1988',
    avatar: savedAvatar || savedData?.avatar || currentUser?.avatar || DEFAULT_ADMIN_AVATAR
  };
};

export const AdminProfileTab = ({ currentUser, profileData: controlledProfile, onProfileChange, onLogout }) => {
  const fileInputRef = useRef(null);
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [photoSuccessMsg, setPhotoSuccessMsg] = useState('');

  const [localProfile, setLocalProfile] = useState(() => getInitialAdminProfile(currentUser));
  const profileData = controlledProfile || localProfile;

  const setSyncedProfile = (updater) => {
    const applyUpdate = (prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      try {
        localStorage.setItem('admin_profile_data', JSON.stringify(next));
        if (next.avatar) {
          localStorage.setItem('admin_profile_avatar', next.avatar);
        }
      } catch {
        // Ignore storage quota errors
      }
      return next;
    };

    if (onProfileChange) {
      onProfileChange(applyUpdate);
    } else {
      setLocalProfile(applyUpdate);
    }
  };

  const [editProfileModalOpen, setEditProfileModalOpen] = useState(false);
  const [editProfileForm, setEditProfileForm] = useState(() => ({ ...profileData }));

  const updateProfileAvatar = (newAvatarUrl) => {
    setSyncedProfile((prev) => ({ ...prev, avatar: newAvatarUrl }));
    setEditProfileForm((prev) => ({ ...prev, avatar: newAvatarUrl }));
    setPhotoSuccessMsg('Photo updated successfully!');
    setTimeout(() => setPhotoSuccessMsg(''), 2500);
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please select an image file (JPEG, PNG, WEBP, etc.)');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('Image file size must be less than 5MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = (uploadEvent) => {
      updateProfileAvatar(uploadEvent.target.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleDeletePhoto = () => {
    const defaultAvatar = currentUser?.avatar || DEFAULT_ADMIN_AVATAR;
    const targetAvatar = profileData.avatar === defaultAvatar ? FALLBACK_ADMIN_AVATAR : defaultAvatar;

    setSyncedProfile((prev) => ({ ...prev, avatar: targetAvatar }));
    setEditProfileForm((prev) => ({ ...prev, avatar: targetAvatar }));
    setPhotoSuccessMsg(
      targetAvatar === FALLBACK_ADMIN_AVATAR
        ? 'Photo removed (using default avatar)'
        : 'Photo reset to default'
    );
    setTimeout(() => setPhotoSuccessMsg(''), 2500);
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    const cleanName = String(editProfileForm.name || '').trim();
    const cleanEmail = String(editProfileForm.email || '').trim();
    const cleanPhone = String(editProfileForm.phone || '').replace(/\D/g, '');
    const cleanDob = String(editProfileForm.dob || '').trim();

    if (!cleanName || !/^[A-Za-z\s]+$/.test(cleanName)) {
      alert('Full Name must contain alphabets only.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.com$/i.test(cleanEmail)) {
      alert('Email Address must be in valid email format ending with .com');
      return;
    }
    if (!/^\d{10}$/.test(cleanPhone)) {
      alert('Phone Number must be exactly 10 digits.');
      return;
    }
    if (cleanDob && !/^\d{2}\s(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s\d{4}$/.test(cleanDob)) {
      alert('Date of Birth must be in "18 Aug 1998" format.');
      return;
    }

    setSyncedProfile({
      ...editProfileForm,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      dob: cleanDob
    });
    setEditProfileModalOpen(false);
  };

  return (
    <div className="w-full space-y-6 animate-in fade-in duration-200">
      <input
        type="file"
        ref={fileInputRef}
        accept="image/*"
        onChange={handlePhotoUpload}
        className="hidden"
      />

      {/* Hero Profile Card */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#F0E6DE] shadow-xs relative">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="flex flex-col sm:flex-row items-center sm:items-start md:items-center gap-6">
            {/* Avatar with Camera Icon */}
            <div className="relative shrink-0">
              <img
                src={profileData.avatar}
                alt={profileData.name}
                onError={(e) => {
                  e.target.src = FALLBACK_ADMIN_AVATAR;
                }}
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover shadow-xs border-2 border-[#FAF5F0]"
              />
              <button
                type="button"
                onClick={() => setPhotoModalOpen(true)}
                className="absolute bottom-1 right-1 p-2 rounded-full bg-[#541525] hover:bg-[#3D0F1B] text-white shadow-md transition-all cursor-pointer hover:scale-105 active:scale-95"
                title="Upload, change or remove photo"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Basic Info */}
            <div className="text-center sm:text-left space-y-2">
              <h2 className="text-2xl sm:text-[26px] font-bold text-[#1F191B] tracking-tight">
                {profileData.name}
              </h2>
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FDECEF] text-[#8F1D35]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{profileData.role}</span>
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs text-[#2D2528] pt-1 font-normal">
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-[#8F1D35]" />
                  <span>{profileData.email}</span>
                </div>
                <span className="text-[#E5D9D2] hidden sm:inline">|</span>
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-[#8F1D35]" />
                  <span>{profileData.phone}</span>
                </div>
                <span className="text-[#E5D9D2] hidden sm:inline">|</span>
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#8F1D35]" />
                  <span>{profileData.location}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Edit Profile Button */}
          <button
            type="button"
            onClick={() => {
              setEditProfileForm({ ...profileData });
              setEditProfileModalOpen(true);
            }}
            className="self-center md:self-start px-5 py-2 rounded-full border border-[#8F1D35] text-[#8F1D35] hover:bg-[#FDECEF] text-xs font-semibold flex items-center gap-2 cursor-pointer shadow-xs transition-colors shrink-0"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>Edit Profile</span>
          </button>
        </div>
      </div>

      {/* Personal Information (Full Width) */}
      <div className="bg-white rounded-2xl p-6 sm:p-7 border border-[#F0E6DE] shadow-xs space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-[#F4EDE8]">
          <div className="w-9 h-9 rounded-full bg-[#541525] text-white flex items-center justify-center shadow-xs">
            <User className="w-4 h-4" />
          </div>
          <h3 className="font-bold text-base text-[#1F191B]">Personal Information</h3>
        </div>

        <div className="space-y-3.5">
          <div className="flex items-center justify-between text-[13px]">
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-lg bg-[#FDECEF] text-[#8F1D35] flex items-center justify-center">
                <User className="w-3.5 h-3.5" />
              </div>
              <span className="text-[#6B5E62] font-normal">Full Name</span>
            </div>
            <span className="font-medium text-[#1F191B]">{profileData.name}</span>
          </div>

          <div className="flex items-center justify-between text-[13px]">
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-lg bg-[#FDECEF] text-[#8F1D35] flex items-center justify-center">
                <Mail className="w-3.5 h-3.5" />
              </div>
              <span className="text-[#6B5E62] font-normal">Email Address</span>
            </div>
            <span className="font-medium text-[#1F191B]">{profileData.email}</span>
          </div>

          <div className="flex items-center justify-between text-[13px]">
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-lg bg-[#FDECEF] text-[#8F1D35] flex items-center justify-center">
                <Phone className="w-3.5 h-3.5" />
              </div>
              <span className="text-[#6B5E62] font-normal">Phone Number</span>
            </div>
            <span className="font-medium text-[#1F191B]">{profileData.phone}</span>
          </div>

          <div className="flex items-center justify-between text-[13px]">
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-lg bg-[#FDECEF] text-[#8F1D35] flex items-center justify-center">
                <Users className="w-3.5 h-3.5" />
              </div>
              <span className="text-[#6B5E62] font-normal">Gender</span>
            </div>
            <span className="font-medium text-[#1F191B]">{profileData.gender}</span>
          </div>

          <div className="flex items-center justify-between text-[13px]">
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-lg bg-[#FDECEF] text-[#8F1D35] flex items-center justify-center">
                <Calendar className="w-3.5 h-3.5" />
              </div>
              <span className="text-[#6B5E62] font-normal">Date of Birth</span>
            </div>
            <span className="font-medium text-[#1F191B]">{profileData.dob}</span>
          </div>
        </div>
      </div>

      {/* Bottom Logout Banner */}
      <div className="bg-[#FFF0F2] rounded-2xl p-4 sm:p-5 border border-[#FCD7DE] shadow-xs flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#FFE4E8] text-[#8F1D35] flex items-center justify-center shadow-xs">
            <LogOut className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-bold text-[#541525] text-base leading-tight">Logout</h4>
            <p className="text-xs text-[#7A6E71] font-normal mt-0.5">Sign out from your account</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="px-6 py-2.5 rounded-full bg-[#541525] hover:bg-[#3D0F1B] text-white text-xs font-semibold flex items-center gap-2 cursor-pointer shadow-sm transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Logout</span>
        </button>
      </div>

      {/* Photo Modal */}
      {photoModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-[#F0E6DE] shadow-2xl space-y-5">
            <div className="flex justify-between items-center border-b border-[#F4EDE8] pb-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#7A6E71]">Profile Picture</span>
                <h3 className="font-serif text-2xl font-bold text-[#541525]">Manage Photo</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPhotoModalOpen(false);
                  setPhotoSuccessMsg('');
                }}
                className="p-2 rounded-xl bg-[#FAF6F2] text-[#7A6E71] hover:bg-[#F0E6DE] cursor-pointer transition-colors"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col items-center justify-center py-2 text-center">
              <div className="relative group">
                <img
                  src={profileData.avatar}
                  alt={profileData.name}
                  onError={(e) => {
                    e.target.src = FALLBACK_ADMIN_AVATAR;
                  }}
                  className="w-28 h-28 sm:w-32 sm:h-32 rounded-full object-cover border-4 border-[#FAF5F0] shadow-md transition-transform group-hover:scale-102"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute inset-0 rounded-full bg-black/40 text-white flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                  title="Click to choose a file"
                >
                  <Camera className="w-6 h-6 mb-1" />
                  <span className="text-[11px] font-semibold">Change Photo</span>
                </button>
              </div>

              <h4 className="mt-3 text-base font-bold text-[#1F191B]">{profileData.name}</h4>
              <p className="text-xs text-[#7A6E71]">
                {profileData.role} • {profileData.location}
              </p>

              {photoSuccessMsg && (
                <div className="mt-2.5 text-xs font-semibold text-emerald-800 bg-emerald-50 px-3.5 py-1 rounded-full border border-emerald-200 flex items-center gap-1.5 shadow-2xs">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{photoSuccessMsg}</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-2.5 px-4 bg-[#541525] hover:bg-[#3D0F1B] text-white rounded-xl text-xs font-bold shadow-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Upload className="w-4 h-4" />
                <span>Upload New</span>
              </button>

              <button
                type="button"
                onClick={handleDeletePhoto}
                className="w-full py-2.5 px-4 bg-white hover:bg-red-50 text-red-600 border border-red-200 rounded-xl text-xs font-bold shadow-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                <span>Remove Photo</span>
              </button>
            </div>

            <div className="pt-3 border-t border-[#F4EDE8] space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-[#7A6E71] uppercase tracking-wider">
                  Or Pick a Preset Avatar:
                </p>
                <span className="text-[10px] font-medium text-[#A89A95]">Click to apply</span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 justify-items-center py-1">
                {PRESET_AVATARS.map((av) => {
                  const isSelected = profileData.avatar === av.url;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => updateProfileAvatar(av.url)}
                      title={av.label}
                      className={`relative w-12 h-12 rounded-full overflow-hidden shrink-0 transition-all duration-150 cursor-pointer focus:outline-none ${
                        isSelected
                          ? 'ring-2 ring-[#541525] ring-offset-2 shadow-sm scale-105'
                          : 'border border-[#E8DDD8] hover:border-[#541525]/60 hover:scale-105 opacity-90 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={av.url}
                        alt={av.label}
                        className="w-full h-full rounded-full object-cover object-center block"
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-[#F4EDE8] flex items-center justify-between">
              <span className="text-[11px] text-[#A89A95]">PNG, JPG or WEBP up to 5MB</span>
              <button
                type="button"
                onClick={() => {
                  setPhotoModalOpen(false);
                  setPhotoSuccessMsg('');
                }}
                className="px-5 py-2 bg-[#541525] hover:bg-[#3D0F1B] text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Profile Modal */}
      {editProfileModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 border border-[#F0E6DE] shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-[#F4EDE8] pb-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#7A6E71]">Profile Settings</span>
                <h3 className="font-serif text-2xl font-bold text-[#541525]">Edit Profile</h3>
              </div>
              <button
                type="button"
                onClick={() => setEditProfileModalOpen(false)}
                className="p-2 rounded-xl bg-[#FAF6F2] text-[#7A6E71] hover:bg-[#F0E6DE] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={editProfileForm.name}
                  onChange={(e) =>
                    setEditProfileForm({
                      ...editProfileForm,
                      name: e.target.value.replace(/[^A-Za-z\s]/g, '')
                    })
                  }
                  className="w-full p-2.5 rounded-xl border border-[#EFE5DE] text-xs font-semibold outline-none focus:outline-none focus:border-[#541525] focus:ring-1 focus:ring-[#541525]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Phone Number</label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    placeholder="10-digit number"
                    value={String(editProfileForm.phone || '').replace(/\D/g, '').slice(0, 10)}
                    onChange={(e) =>
                      setEditProfileForm({
                        ...editProfileForm,
                        phone: e.target.value.replace(/\D/g, '').slice(0, 10)
                      })
                    }
                    className="w-full p-2.5 rounded-xl border border-[#EFE5DE] text-xs font-semibold outline-none focus:outline-none focus:border-[#541525] focus:ring-1 focus:ring-[#541525]"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    value={editProfileForm.email}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\s/g, '').replace(/(\.com).*$/i, '$1');
                      setEditProfileForm({ ...editProfileForm, email: val });
                    }}
                    className="w-full p-2.5 rounded-xl border border-[#EFE5DE] text-xs font-semibold outline-none focus:outline-none focus:border-[#541525] focus:ring-1 focus:ring-[#541525]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Location / City</label>
                  <input
                    type="text"
                    required
                    value={editProfileForm.location}
                    onChange={(e) => setEditProfileForm({ ...editProfileForm, location: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-[#EFE5DE] text-xs font-semibold outline-none focus:outline-none focus:border-[#541525] focus:ring-1 focus:ring-[#541525]"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Gender</label>
                  <select
                    value={editProfileForm.gender}
                    onChange={(e) => setEditProfileForm({ ...editProfileForm, gender: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-[#EFE5DE] text-xs font-semibold outline-none focus:outline-none focus:border-[#541525] focus:ring-1 focus:ring-[#541525]"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-[#7A6E71] block mb-1">Date of Birth</label>
                <input
                  type="text"
                  maxLength={11}
                  placeholder="e.g. 18 Aug 1998"
                  value={editProfileForm.dob}
                  onChange={(e) =>
                    setEditProfileForm({
                      ...editProfileForm,
                      dob: e.target.value.replace(/[^0-9A-Za-z\s]/g, '').slice(0, 11)
                    })
                  }
                  className="w-full p-2.5 rounded-xl border border-[#EFE5DE] text-xs font-semibold outline-none focus:outline-none focus:border-[#541525] focus:ring-1 focus:ring-[#541525]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#F4EDE8]">
                <button
                  type="button"
                  onClick={() => setEditProfileModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#EFE5DE] text-xs font-semibold text-[#7A6E71] hover:bg-[#FAF6F2] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#541525] hover:bg-[#3D0F1B] text-white rounded-xl text-xs font-bold shadow-md cursor-pointer transition-colors"
                >
                  Save Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminProfileTab;
