import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import CustomerNavTabs from '../../components/layout/CustomerNavTabs';
import {
  Mail,
  Phone,
  Star,
  Crown,
  Pencil,
  LogOut,
  Camera,
  Sparkles,
  UtensilsCrossed,
  Calendar,
  Utensils,
  ChevronRight,
  CheckCircle,
  X,
  Save
} from 'lucide-react';

export const ProfilePage = () => {
  const { currentUser, logout, updateUserProfile } = useAuth();
  const navigate = useNavigate();

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(currentUser?.name || 'Sophia Montgomery');
  const [email, setEmail] = useState(currentUser?.email || 'customer@auramocha.com');
  const [phone, setPhone] = useState(currentUser?.phone || '+1 (555) 392-8819');
  const [avatar, setAvatar] = useState(
    currentUser?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80'
  );
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [formError, setFormError] = useState('');

  const fileInputRef = useRef(null);

  useEffect(() => {
    if (currentUser) {
      if (currentUser.name) setName(currentUser.name);
      if (currentUser.email) setEmail(currentUser.email);
      if (currentUser.phone) setPhone(currentUser.phone);
      if (currentUser.avatar) setAvatar(currentUser.avatar);
    }
  }, [currentUser]);

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatar(reader.result);
        updateUserProfile({
          avatar: reader.result
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = (e) => {
    e.preventDefault();
    const cleanName = name.replace(/[^A-Za-z\s]/g, '').trim().slice(0, 30);
    const cleanEmail = email.trim();
    const cleanPhone = phone.replace(/\D/g, '').slice(0, 10);

    if (!cleanName) {
      setFormError('Full Name must contain alphabets only (max 30 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setFormError('Please enter a valid email address (e.g. name@example.com).');
      return;
    }
    if (!/^\d{10}$/.test(cleanPhone)) {
      setFormError('Contact Phone must be exactly 10 digits.');
      return;
    }

    setFormError('');
    setName(cleanName);
    setEmail(cleanEmail);
    setPhone(cleanPhone);
    updateUserProfile({
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      avatar
    });
    setIsEditing(false);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3500);
  };

  // 4 Steps matching Reference Image
  const flowSteps = [
    {
      step: 'STEP 1',
      title: 'View My Orders',
      desc: 'Check your past and current orders.',
      path: '/customer/orders',
      icon: UtensilsCrossed
    },
    {
      step: 'STEP 2',
      title: 'Track Your Order',
      desc: 'Know the real-time status of your order.',
      path: '/customer/order-tracking',
      icon: Calendar
    },
    {
      step: 'STEP 3',
      title: 'Book a Table',
      desc: 'Reserve your favorite dining spot.',
      path: '/book-table',
      icon: Utensils
    },
    {
      step: 'STEP 4',
      title: 'Booking History',
      desc: 'View your table reservation records.',
      path: '/customer/bookings',
      icon: Calendar
    }
  ];

  return (
    <div className="bg-[#FAF7F2] min-h-screen pb-20 font-hanken">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-8 space-y-5 sm:space-y-7">
        
        {/* Navigation Tabs matching Reference Image */}
        <CustomerNavTabs />

        {/* Success Alert */}
        {savedSuccess && (
          <div className="p-3.5 sm:p-4 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-xs sm:text-sm font-medium flex items-center justify-between shadow-xs animate-in fade-in">
            <div className="flex items-center gap-2.5">
              <CheckCircle className="w-5 h-5 text-[#059669] shrink-0" />
              <span>Your profile details have been successfully updated.</span>
            </div>
            <button onClick={() => setSavedSuccess(false)} className="text-[#059669] hover:text-[#047857]">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Main Profile Card (Matching Reference Image) */}
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-9 border border-[#EFE7E4] shadow-[0_4px_24px_rgba(0,0,0,0.03)] space-y-5 sm:space-y-7">
          
          {/* Top Row: Avatar + User Details + Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center sm:items-start justify-between gap-4 sm:gap-6">
            
            {/* Left: Avatar + Details */}
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-6 text-center sm:text-left min-w-0 w-full sm:w-auto">
              
              {/* Avatar with Camera Icon */}
              <div className="relative shrink-0">
                <img
                  src={avatar}
                  alt={name}
                  className="w-22 h-22 sm:w-28 sm:h-28 rounded-2xl sm:rounded-3xl object-cover shadow-sm ring-4 ring-[#FAF0EB] border border-white"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-[#5B1121] hover:bg-[#430C18] text-white flex items-center justify-center border-2 border-white shadow-xs cursor-pointer transition-all hover:scale-105 active:scale-95"
                  title="Change profile picture"
                >
                  <Camera className="w-4 h-4 text-white" />
                </button>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleAvatarChange}
                  accept="image/*"
                  className="hidden"
                />
              </div>

              {/* User Identity */}
              <div className="space-y-1 min-w-0 max-w-full">
                {/* Crown badge & Member Since */}
                <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#FAF0EB] text-[#5B1121] text-[11px] sm:text-xs font-bold uppercase tracking-wider border border-[#671628]/15">
                    <Crown className="w-3.5 h-3.5 text-[#FABE24] fill-[#FABE24]" />
                    <span>{currentUser?.tier?.toUpperCase() || 'BLACK GOLD CONNOISSEUR'}</span>
                  </span>
                  <span className="text-[#D5C7C3] hidden sm:inline">|</span>
                  <span className="text-xs text-[#796B6E] font-sans">
                    Member Since {currentUser?.memberSince || 'May 2024'}
                  </span>
                </div>

                {/* Name */}
                <h1 className="font-hanken text-2xl sm:text-3xl lg:text-4xl font-bold text-[#420D19] tracking-tight break-words">
                  {name}
                </h1>

                {/* Email with mail icon */}
                <div className="flex items-center justify-center sm:justify-start gap-2 text-xs sm:text-sm text-[#796B6E] font-sans pt-0.5 min-w-0">
                  <Mail className="w-4 h-4 text-[#796B6E] shrink-0" />
                  <span className="break-all sm:break-normal">{email}</span>
                </div>
              </div>
            </div>

            {/* Right: Edit Profile & Sign Out Buttons */}
            <div className="flex items-center gap-2 self-center sm:self-start shrink-0">
              <button
                type="button"
                onClick={() => setIsEditing(!isEditing)}
                className="px-4 sm:px-5 py-2 rounded-full border border-[#671628]/35 hover:bg-[#FAF0EB] text-[#671628] text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>{isEditing ? 'Cancel Edit' : 'Edit Profile'}</span>
              </button>

              <div className="w-[1px] h-6 bg-[#E5DDD9] mx-0.5" />

              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
                className="w-9 h-9 rounded-full border border-[#671628]/25 hover:border-[#DC2626] hover:bg-[#FEECEB] text-[#671628] hover:text-[#DC2626] flex items-center justify-center transition-all cursor-pointer hover:scale-105 active:scale-95"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Edit Profile Form (Inline when toggled) */}
          {isEditing && (
            <form onSubmit={handleSave} className="p-4 sm:p-5 rounded-2xl bg-[#FAF0EB]/60 border border-[#671628]/15 space-y-4 animate-in fade-in" noValidate>
              <h3 className="font-hanken text-base sm:text-lg font-bold text-[#420D19]">Update Profile Details</h3>
              {formError && (
                <div className="p-2.5 rounded-xl bg-[#FEECEC] border border-[#FCD6D6] text-xs font-semibold text-[#671628]">
                  {formError}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#796B6E] mb-1">Full Name</label>
                  <input
                    type="text"
                    maxLength={30}
                    value={name}
                    onChange={(e) => {
                      setFormError('');
                      setName(e.target.value.replace(/[^A-Za-z\s]/g, '').slice(0, 30));
                    }}
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5DDD9] text-xs sm:text-sm text-[#2D2224] focus:outline-hidden focus:border-[#671628]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#796B6E] mb-1">Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setFormError('');
                      const noSpace = e.target.value.replace(/\s/g, '');
                      const atIdx = noSpace.indexOf('@');
                      const sanitized = atIdx === -1
                        ? noSpace
                        : `${noSpace.slice(0, atIdx)}@${noSpace.slice(atIdx + 1).replace(/(\.com).*$/i, '$1')}`;
                      setEmail(sanitized);
                    }}
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5DDD9] text-xs sm:text-sm text-[#2D2224] focus:outline-hidden focus:border-[#671628]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#796B6E] mb-1">Contact Phone</label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={phone}
                    onChange={(e) => {
                      setFormError('');
                      setPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                    }}
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5DDD9] text-xs sm:text-sm text-[#2D2224] focus:outline-hidden focus:border-[#671628]"
                    required
                  />
                </div>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-[#671628] hover:bg-[#521120] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer hover:scale-105 active:scale-95"
                >
                  <Save className="w-3.5 h-3.5 text-[#FABE24]" />
                  <span>Save Changes</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 rounded-full bg-white border border-[#E5DDD9] text-[#796B6E] hover:bg-[#FAF7F2] text-xs font-semibold transition-all cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {/* Bottom 3 Info Cards matching Reference Image */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
            
            {/* Card 1: Email Address */}
            <div className="p-4 sm:p-5 rounded-2xl bg-[#FAF5F2] border border-[#F2E8E3] flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-[#FEECEC] text-[#8B1D2C] flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="text-xs text-[#796B6E] block font-sans">Email Address</span>
                <span className="text-xs sm:text-sm font-bold text-[#2D2224] block truncate mt-0.5">
                  {email}
                </span>
              </div>
            </div>

            {/* Card 2: Contact Phone */}
            <div className="p-4 sm:p-5 rounded-2xl bg-[#FAF5F2] border border-[#F2E8E3] flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-[#FEECEC] text-[#8B1D2C] flex items-center justify-center shrink-0">
                <Phone className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="text-xs text-[#796B6E] block font-sans">Contact Phone</span>
                <span className="text-xs sm:text-sm font-bold text-[#2D2224] block mt-0.5">
                  {phone}
                </span>
              </div>
            </div>

            {/* Card 3: Loyalty Points */}
            <div className="p-4 sm:p-5 rounded-2xl bg-[#FAF5F2] border border-[#F2E8E3] flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-[#FEECEC] text-[#8B1D2C] flex items-center justify-center shrink-0">
                <Star className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="text-xs text-[#796B6E] block font-sans">Loyalty Points</span>
                <span className="text-xs sm:text-sm font-bold text-[#2D2224] block mt-0.5">
                  1,450 Lunar Dining Pts
                </span>
              </div>
            </div>

          </div>

        </div>

        {/* Customer Portal Flow Hub matching Reference Image */}
        <div className="space-y-4 pt-2">
          
          {/* Header with Sparkles */}
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#8B1D2C]" />
              <h2 className="font-hanken text-xl sm:text-2xl font-bold text-[#420D19] tracking-tight">
                Customer Portal Flow Hub
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[#796B6E] mt-0.5 font-sans">
              Seamlessly jump across your customer dining experience.
            </p>
          </div>

          {/* 4 Step Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {flowSteps.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.step}
                  to={item.path}
                  className="bg-white rounded-2xl p-4 sm:p-5 border border-[#EFE7E4] shadow-[0_2px_12px_rgba(0,0,0,0.02)] hover:shadow-md hover:border-[#8B1D2C]/30 transition-all group flex flex-col justify-between space-y-4 cursor-pointer"
                >
                  {/* Step Pill */}
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#8B1D2C] bg-[#FAF0EB] px-2.5 py-0.5 rounded-md self-start border border-[#671628]/10 font-sans">
                    {item.step}
                  </span>

                  {/* Icon + Title + Arrow Row */}
                  <div className="flex items-center justify-between gap-3">
                    {/* Maroon Circle Icon */}
                    <div className="w-11 h-11 rounded-full bg-[#5B1121] text-white flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
                      <Icon className="w-5 h-5 text-white" />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <h4 className="font-hanken font-bold text-sm sm:text-[15px] text-[#2D2224] group-hover:text-[#5B1121] transition-colors leading-tight">
                        {item.title}
                      </h4>
                      <p className="text-[11px] text-[#796B6E] leading-snug mt-0.5 font-sans">
                        {item.desc}
                      </p>
                    </div>

                    {/* Arrow Circle */}
                    <div className="w-7 h-7 rounded-full bg-[#FAF0EB] text-[#8B1D2C] group-hover:bg-[#5B1121] group-hover:text-white flex items-center justify-center transition-all shrink-0">
                      <ChevronRight className="w-3.5 h-3.5" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

        </div>

      </div>
    </div>
  );
};

export default ProfilePage;
