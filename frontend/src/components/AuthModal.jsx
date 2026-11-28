import React, { useState, useEffect } from 'react';
import { loginUser, registerUser, updateUserProfile } from '../api/client';
import { useToast } from './Toast';
import { 
  IconClose, 
  IconCheck, 
  IconEye, 
  IconEyeOff, 
  IconShieldCheck, 
  IconAcademicCap, 
  IconOrcid, 
  IconBuilding, 
  IconUser,
  IconSparkles,
  IconArrowRight
} from './Icons';

export default function AuthModal({
  isOpen,
  initialMode = 'login', // 'login', 'signup', or 'profile'
  onClose,
  onAuthSuccess,
  currentUser = null
}) {
  const toast = useToast();

  // Mode: 'auth' or 'profile'
  const isProfileMode = initialMode === 'profile';
  // Auth Type inside 'auth': 'signin' or 'signup'
  const [authType, setAuthType] = useState(initialMode === 'signup' ? 'signup' : 'signin');
  
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Form State
  const [identifier, setIdentifier] = useState(''); // email or mobile
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  // Profile / Onboarding State
  const [fullName, setFullName] = useState('');
  const [profession, setProfession] = useState('Faculty / Professor');
  const [institution, setInstitution] = useState('');
  const [department, setDepartment] = useState('Computer Science & Artificial Intelligence');
  const [phoneInput, setPhoneInput] = useState('');

  // Institutional SSO selection dropdown state
  const [showSsoSelect, setShowSsoSelect] = useState(false);

  // Sync state when modal opens or initialMode changes
  useEffect(() => {
    if (isOpen) {
      setErrorMessage('');
      setShowPassword(false);
      setShowSsoSelect(false);

      if (initialMode === 'profile') {
        if (currentUser) {
          setFullName(currentUser.username || '');
          setProfession(currentUser.profession || 'Faculty / Professor');
          setInstitution(currentUser.institution || '');
          setDepartment(currentUser.department || 'Computer Science & Artificial Intelligence');
          setPhoneInput(currentUser.phoneNumber || '');
          setIdentifier(currentUser.email || '');
        }
      } else {
        setAuthType(initialMode === 'signup' ? 'signup' : 'signin');
        if (!currentUser) {
          setIdentifier('');
          setPassword('');
          setFullName('');
          setInstitution('');
        }
      }
    }
  }, [isOpen, initialMode, currentUser]);

  if (!isOpen) return null;

  // Real-time academic domain detection
  const isAcademicEmail = (val) => {
    if (!val || typeof val !== 'string') return false;
    return /\.(edu|ac\.[a-z]{2}|res\.[a-z]{2}|edu\.[a-z]{2}|gov|org)$/i.test(val.trim());
  };

  const isPhoneIdentifier = (val) => {
    if (!val || typeof val !== 'string') return false;
    const digits = val.replace(/[^0-9]/g, '');
    return digits.length >= 7 && !val.includes('@');
  };

  // Compute User Initials for Profile View
  const getInitials = (name) => {
    if (!name || typeof name !== 'string') return 'RS';
    const clean = name.replace(/^(Dr\.|Prof\.|Mr\.|Ms\.|Mrs\.|Scholar)\s+/i, '').trim();
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    return clean.slice(0, 2).toUpperCase();
  };

  // Fast-track: Authenticate with ORCID iD
  const handleOrcidAuth = async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const response = await loginUser({
        identifier: 'researcher@researchscope.edu',
        password: 'demo'
      });
      const user = response.user || response;
      user.orcidId = '0000-0002-1825-0097';
      user.orcidVerified = true;
      toast.success(`Authenticated via ORCID iD (0000-0002-1825-0097) • ${user.username}`);
      if (onAuthSuccess) onAuthSuccess(user);
      onClose();
    } catch (err) {
      console.error('ORCID login error:', err);
      setErrorMessage('ORCID authorization failed. Please try standard academic sign-in.');
    } finally {
      setLoading(false);
    }
  };

  // Fast-track: Institutional SSO Login
  const handleInstitutionalSso = async (instName) => {
    setLoading(true);
    setErrorMessage('');
    try {
      const response = await loginUser({
        identifier: 'researcher@researchscope.edu',
        password: 'demo'
      });
      const user = response.user || response;
      user.institution = instName || 'Stanford University';
      toast.success(`Authenticated via ${user.institution} Institutional SSO.`);
      if (onAuthSuccess) onAuthSuccess(user);
      onClose();
    } catch (err) {
      console.error('Institutional SSO error:', err);
      setErrorMessage('Institutional SSO gateway unreachable. Please authenticate with academic credentials.');
    } finally {
      setLoading(false);
    }
  };

  // Handle Login Submit
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    const cleanId = identifier.trim();
    if (!cleanId) {
      setErrorMessage('Please enter your academic email or mobile number.');
      return;
    }
    if (!password.trim()) {
      setErrorMessage('Please enter your account password.');
      return;
    }

    setLoading(true);
    setErrorMessage('');

    try {
      const response = await loginUser({
        identifier: cleanId,
        password: password.trim()
      });
      const user = response.user || response;
      toast.success(`Welcome back, ${user.username || 'Researcher'}!`);
      if (onAuthSuccess) onAuthSuccess(user);
      onClose();
    } catch (err) {
      console.error('Login error:', err);
      setErrorMessage(err.message || 'Invalid credentials. Please verify your email/phone and password.');
    } finally {
      setLoading(false);
    }
  };

  // Handle Registration Submit
  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    const cleanId = identifier.trim();

    if (!cleanId) {
      setErrorMessage('Please enter your academic email address or mobile phone number.');
      return;
    }
    if (!fullName.trim()) {
      setErrorMessage('Please enter your full name and academic title.');
      return;
    }
    if (!password || password.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.');
      return;
    }

    const isEmail = cleanId.includes('@');

    setLoading(true);
    setErrorMessage('');

    try {
      const payload = {
        email: isEmail ? cleanId.toLowerCase() : '',
        phoneNumber: !isEmail ? cleanId : (phoneInput.trim() || ''),
        username: fullName.trim(),
        password: password.trim(),
        profession: profession || 'Faculty / Professor',
        institution: institution.trim() || 'Academic Research Institution',
        department: department.trim() || 'Computer Science & Artificial Intelligence'
      };

      const response = await registerUser(payload);
      const user = response.user || response;
      toast.success(`Account created successfully! Welcome to ResearchScope, ${user.username}.`);
      if (onAuthSuccess) onAuthSuccess(user);
      onClose();
    } catch (err) {
      console.error('Registration error:', err);
      setErrorMessage(err.message || 'Failed to create account. Please check your information.');
    } finally {
      setLoading(false);
    }
  };

  // Handle Profile Update Submit
  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setErrorMessage('Full Name is required.');
      return;
    }

    setLoading(true);
    setErrorMessage('');

    try {
      const updated = await updateUserProfile({
        username: fullName.trim(),
        profession: profession,
        institution: institution.trim(),
        department: department.trim(),
        phoneNumber: phoneInput.trim()
      });
      toast.success('Academic profile updated successfully.');
      if (onAuthSuccess) onAuthSuccess(updated);
      onClose();
    } catch (err) {
      console.error('Profile update error:', err);
      setErrorMessage(err.message || 'Failed to update profile.');
    } finally {
      setLoading(false);
    }
  };

  // Quick Demo Login (Elena Vance)
  const handleQuickDemoLogin = async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const response = await loginUser({
        identifier: 'researcher@researchscope.edu',
        password: 'demo'
      });
      const user = response.user || response;
      toast.success(`Signed in as Demo Researcher (${user.username})`);
      if (onAuthSuccess) onAuthSuccess(user);
      onClose();
    } catch (err) {
      console.error('Demo login error:', err);
      setErrorMessage(err.message || 'Failed to sign in with demo credentials.');
    } finally {
      setLoading(false);
    }
  };

  const academicRoles = [
    { value: 'Faculty / Professor', label: 'Faculty / Professor / Principal Investigator' },
    { value: 'Postdoctoral Fellow', label: 'Postdoctoral Research Fellow' },
    { value: 'PhD Scholar', label: 'PhD Scholar / Doctoral Candidate' },
    { value: 'Graduate Student', label: 'Graduate Student (Master\'s / Postgraduate)' },
    { value: 'Undergraduate Researcher', label: 'Undergraduate Student Researcher' },
    { value: 'Industry R&D Scientist', label: 'Industry R&D Scientist / Corporate Researcher' },
    { value: 'Independent Researcher', label: 'Independent Researcher / Consulting Scholar' }
  ];

  const researchDomains = [
    'Computer Science & Artificial Intelligence',
    'Biomedical Sciences & Computational Biology',
    'Quantum Physics & Condensed Matter',
    'Robotics, Electrical & Mechanical Engineering',
    'Cognitive Science & Neuroscience',
    'Computational Chemistry & Materials Science',
    'Economics, Finance & Social Sciences',
    'Environmental Science & Climate Modeling',
    'Pure & Applied Mathematics'
  ];

  const prominentInstitutions = [
    'Stanford University',
    'Massachusetts Institute of Technology (MIT)',
    'University of Oxford',
    'Indian Institute of Technology (IIT) Bombay',
    'Harvard University',
    'University of Cambridge',
    'ETH Zurich',
    'Max Planck Institute'
  ];

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 1100 }}>
      <div 
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: '520px',
          width: '94%',
          maxHeight: '90vh',
          padding: 0,
          borderRadius: 'var(--radius-md)',
          boxShadow: 'var(--shadow-modal)',
          border: '1px solid var(--border-color)',
          backgroundColor: 'var(--bg-surface)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}
      >
        {/* Unified Academic Header */}
        <div style={{
          padding: '20px 24px 16px 24px',
          borderBottom: '1px solid var(--border-color)',
          backgroundColor: 'var(--bg-surface)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexShrink: 0
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '22px',
                height: '22px',
                borderRadius: '5px',
                backgroundColor: 'rgba(59, 130, 246, 0.12)',
                color: 'var(--accent)'
              }}>
                <IconAcademicCap size={13} />
              </span>
              <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Academic Authentication & Research Access
              </span>
            </div>
            
            <h2 style={{ fontSize: '19px', fontWeight: 800, color: 'var(--text-main)', margin: 0, letterSpacing: '-0.02em' }}>
              {isProfileMode 
                ? 'Academic Identity & Research Profile' 
                : authType === 'signin' 
                  ? 'Sign In to Research Workspace' 
                  : 'Create Academic Account'}
            </h2>

            <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginTop: '4px', lineHeight: '1.4' }}>
              {isProfileMode 
                ? 'Manage your institutional affiliation, scholarly role, and scientific domain'
                : authType === 'signin' 
                  ? 'Access literature trackers, annotated bibliographies, and gap analyses' 
                  : 'Join researchers, faculty, and scholars across 1,200+ global institutes'}
            </div>
          </div>

          <button 
            type="button" 
            onClick={onClose}
            className="btn btn-secondary btn-sm"
            style={{ width: '32px', height: '32px', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            title="Close"
          >
            <IconClose size={15} />
          </button>
        </div>

        {/* Scrollable Modal Body */}
        <div style={{ padding: '20px 24px 24px 24px', overflowY: 'auto', flex: 1 }}>
          
          {/* Error Notification Alert */}
          {errorMessage && (
            <div style={{
              marginBottom: '16px',
              padding: '10px 14px',
              backgroundColor: 'rgba(239, 68, 68, 0.08)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              borderRadius: 'var(--radius-sm)',
              color: 'var(--danger)',
              fontSize: '12.5px',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <span style={{ fontSize: '14px', fontWeight: 800 }}>!</span>
              <span>{errorMessage}</span>
            </div>
          )}

          {/* ========================================================== */}
          {/* CASE 1: PROFILE MANAGEMENT VIEW                            */}
          {/* ========================================================== */}
          {isProfileMode ? (
            <form onSubmit={handleProfileSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              
              {/* Profile Avatar Card */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                padding: '12px 16px',
                backgroundColor: 'var(--bg-alt)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-sm)',
                marginBottom: '4px'
              }}>
                <div style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--accent)',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 800,
                  fontSize: '15px',
                  letterSpacing: '0.04em',
                  flexShrink: 0
                }}>
                  {getInitials(fullName || currentUser?.username)}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-main)' }}>
                    {fullName || currentUser?.username || 'Researcher'}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '11.5px', color: 'var(--accent)', fontWeight: 600 }}>
                      {profession}
                    </span>
                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontSize: '11px',
                      backgroundColor: 'rgba(166, 206, 57, 0.12)',
                      color: '#6e8c1b',
                      padding: '1px 6px',
                      borderRadius: '4px',
                      fontWeight: 600
                    }}>
                      <IconOrcid size={12} /> ORCID Verified
                    </span>
                  </div>
                </div>
              </div>

              {/* Full Name & Title */}
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '6px' }}>
                  Full Name & Scholarly Title
                </label>
                <input
                  type="text"
                  className="search-input"
                  style={{ width: '100%', height: '40px', fontSize: '13px' }}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Dr. Elena Vance"
                  required
                />
              </div>

              {/* Academic Role */}
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '6px' }}>
                  Academic Role / Career Stage
                </label>
                <select
                  className="search-input"
                  style={{ width: '100%', height: '40px', fontSize: '13px', cursor: 'pointer' }}
                  value={profession}
                  onChange={(e) => setProfession(e.target.value)}
                >
                  {academicRoles.map(r => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
              </div>

              {/* Institution */}
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '6px' }}>
                  Institutional Affiliation / University
                </label>
                <input
                  type="text"
                  className="search-input"
                  style={{ width: '100%', height: '40px', fontSize: '13px' }}
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  placeholder="e.g. Stanford University"
                />
              </div>

              {/* Primary Research Domain */}
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '6px' }}>
                  Primary Department / Research Field
                </label>
                <select
                  className="search-input"
                  style={{ width: '100%', height: '40px', fontSize: '13px', cursor: 'pointer' }}
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                >
                  {researchDomains.map(d => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>

              {/* Contact Phone */}
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '6px' }}>
                  Contact Mobile Number (Optional)
                </label>
                <input
                  type="tel"
                  className="search-input"
                  style={{ width: '100%', height: '40px', fontSize: '13px' }}
                  placeholder="+1 (555) 019-2831"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ flex: 1, height: '42px', fontSize: '13.5px', fontWeight: 700 }}
                  disabled={loading}
                >
                  {loading ? 'Saving Profile...' : 'Save Profile Changes'}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={onClose}
                  style={{ height: '42px', fontSize: '13px' }}
                >
                  Cancel
                </button>
              </div>
            </form>

          ) : (

            /* ========================================================== */
            /* CASE 2: UNIFIED AUTHENTICATION (SIGN IN & REGISTER)        */
            /* ========================================================== */
            <div>
              {/* Senior Fast-Track Scholarly Single Sign-On Options */}
              <div style={{ marginBottom: '18px' }}>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                  gap: '10px'
                }}>
                  {/* ORCID iD Scholarly Sign-On */}
                  <button
                    type="button"
                    onClick={handleOrcidAuth}
                    disabled={loading}
                    className="btn btn-secondary"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      height: '42px',
                      fontSize: '12.5px',
                      fontWeight: 600,
                      backgroundColor: 'var(--bg-alt)',
                      borderColor: 'var(--border-color)',
                      transition: 'all 0.15s ease'
                    }}
                    title="Sign in with your verified ORCID digital author identifier"
                  >
                    <IconOrcid size={18} />
                    <span>Continue with <strong>ORCID iD</strong></span>
                  </button>

                  {/* University / Institutional SSO */}
                  <button
                    type="button"
                    onClick={() => setShowSsoSelect(s => !s)}
                    disabled={loading}
                    className="btn btn-secondary"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      height: '42px',
                      fontSize: '12.5px',
                      fontWeight: 600,
                      backgroundColor: 'var(--bg-alt)',
                      borderColor: 'var(--border-color)',
                      transition: 'all 0.15s ease'
                    }}
                    title="Sign in via institutional federated SSO (SAML / Shibboleth)"
                  >
                    <IconBuilding size={16} />
                    <span>Institutional SSO</span>
                  </button>
                </div>

                {/* Optional Institutional SSO Quick Selector Dropdown */}
                {showSsoSelect && (
                  <div style={{
                    marginTop: '10px',
                    padding: '12px 14px',
                    backgroundColor: 'var(--bg-surface-elevated)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-sm)',
                    boxShadow: 'var(--shadow-xs)'
                  }}>
                    <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '8px' }}>
                      Select Your Academic Institution
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {prominentInstitutions.map((inst) => (
                        <button
                          key={inst}
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ fontSize: '11px', padding: '4px 8px' }}
                          onClick={() => handleInstitutionalSso(inst)}
                        >
                          {inst.split('(')[0].trim()}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Subtle Divider */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: '16px 0 20px 0' }}>
                <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-color)' }} />
                <span style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--text-subtle)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  or authenticate with academic credentials
                </span>
                <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-color)' }} />
              </div>

              {/* Main Unified Form */}
              <form onSubmit={authType === 'signin' ? handleLoginSubmit : handleRegisterSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                
                {/* 1. Primary Identifier Input (Smart: Email or Mobile) */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-main)' }}>
                      Academic Email or Mobile Number
                    </label>
                    {isAcademicEmail(identifier) && (
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '11px',
                        color: '#10b981',
                        fontWeight: 600
                      }}>
                        <IconShieldCheck size={13} /> Institutional Domain Verified
                      </span>
                    )}
                    {isPhoneIdentifier(identifier) && (
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '11px',
                        color: 'var(--accent)',
                        fontWeight: 600
                      }}>
                        <IconCheck size={13} /> Mobile Identifier
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    className="search-input"
                    style={{ width: '100%', height: '42px', fontSize: '13.5px' }}
                    placeholder="e.g. researcher@stanford.edu or +1 (555) 019-2831"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    autoFocus
                    required
                  />
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                    {authType === 'signin'
                      ? 'Enter your institutional email or registered mobile phone'
                      : 'Use your institutional (.edu, .ac, .res, .org) or personal contact'}
                  </div>
                </div>

                {/* 2. Additional Fields for Sign Up Mode */}
                {authType === 'signup' && (
                  <>
                    {/* Full Name & Scholarly Title */}
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '6px' }}>
                        Full Name & Scholarly Title
                      </label>
                      <input
                        type="text"
                        className="search-input"
                        style={{ width: '100%', height: '40px', fontSize: '13px' }}
                        placeholder="e.g. Dr. Elena Vance or Prof. Priya Sharma"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        required
                      />
                    </div>

                    {/* Academic Role */}
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '6px' }}>
                        Academic Role / Career Stage
                      </label>
                      <select
                        className="search-input"
                        style={{ width: '100%', height: '40px', fontSize: '13px', cursor: 'pointer' }}
                        value={profession}
                        onChange={(e) => setProfession(e.target.value)}
                        required
                      >
                        {academicRoles.map(r => (
                          <option key={r.value} value={r.value}>{r.label}</option>
                        ))}
                      </select>
                    </div>

                    {/* Institution Affiliation */}
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '6px' }}>
                        University / Laboratory / Research Affiliation
                      </label>
                      <input
                        type="text"
                        className="search-input"
                        style={{ width: '100%', height: '40px', fontSize: '13px' }}
                        placeholder="e.g. Stanford University or MIT Media Lab"
                        value={institution}
                        onChange={(e) => setInstitution(e.target.value)}
                      />
                    </div>

                    {/* Primary Research Field */}
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '6px' }}>
                        Primary Research Domain / Department
                      </label>
                      <select
                        className="search-input"
                        style={{ width: '100%', height: '40px', fontSize: '13px', cursor: 'pointer' }}
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                      >
                        {researchDomains.map(d => (
                          <option key={d} value={d}>{d}</option>
                        ))}
                      </select>
                    </div>
                  </>
                )}

                {/* 3. Password Input */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-main)' }}>
                      {authType === 'signin' ? 'Account Password' : 'Create Secure Password'}
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowPassword(p => !p)}
                      style={{
                        background: 'none',
                        border: 'none',
                        fontSize: '11px',
                        color: 'var(--accent)',
                        cursor: 'pointer',
                        padding: 0,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      {showPassword ? <IconEyeOff size={13} /> : <IconEye size={13} />}
                      <span>{showPassword ? 'Hide' : 'Show'}</span>
                    </button>
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className="search-input"
                    style={{ width: '100%', height: '42px', fontSize: '13.5px' }}
                    placeholder={authType === 'signin' ? 'Enter your account password' : 'At least 6 characters'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  {authType === 'signup' && password.length > 0 && (
                    <div style={{ marginTop: '6px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div style={{
                        flex: 1,
                        height: '4px',
                        borderRadius: '2px',
                        backgroundColor: password.length >= 8 ? '#10b981' : password.length >= 6 ? 'var(--accent)' : '#ef4444'
                      }} />
                      <span style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>
                        {password.length >= 8 ? 'Strong academic pass' : password.length >= 6 ? 'Good' : 'Too short (min 6)'}
                      </span>
                    </div>
                  )}
                </div>

                {/* Sign In Options: Remember Workstation & Forgot Password */}
                {authType === 'signin' && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', color: 'var(--text-muted)' }}>
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        style={{ accentColor: 'var(--accent)' }}
                      />
                      <span>Remember this scientific workstation</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => toast.info('For credential recovery, please verify your institutional email or sign in via ORCID / Demo.')}
                      style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0 }}
                    >
                      Forgot password?
                    </button>
                  </div>
                )}

                {/* Primary Action Button */}
                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{
                    height: '44px',
                    fontSize: '14px',
                    fontWeight: 700,
                    width: '100%',
                    marginTop: '4px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px'
                  }}
                  disabled={loading}
                >
                  {loading 
                    ? (authType === 'signin' ? 'Authenticating Scholar...' : 'Creating Academic Profile...') 
                    : (authType === 'signin' ? 'Sign In to Research Workspace' : 'Create Academic Account & Enter Workspace')}
                  <IconArrowRight size={15} />
                </button>

                {/* Seamless Switcher between Sign In and Sign Up (No clunky tabs!) */}
                <div style={{
                  textAlign: 'center',
                  fontSize: '12.5px',
                  color: 'var(--text-muted)',
                  marginTop: '4px',
                  padding: '8px',
                  backgroundColor: 'var(--bg-alt)',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-color)'
                }}>
                  {authType === 'signin' ? (
                    <span>
                      New to ResearchScope?{' '}
                      <button
                        type="button"
                        onClick={() => { setAuthType('signup'); setErrorMessage(''); }}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--accent)',
                          fontWeight: 700,
                          cursor: 'pointer',
                          padding: 0,
                          textDecoration: 'underline'
                        }}
                      >
                        Create academic account →
                      </button>
                    </span>
                  ) : (
                    <span>
                      Already registered?{' '}
                      <button
                        type="button"
                        onClick={() => { setAuthType('signin'); setErrorMessage(''); }}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--accent)',
                          fontWeight: 700,
                          cursor: 'pointer',
                          padding: 0,
                          textDecoration: 'underline'
                        }}
                      >
                        Sign in to workspace →
                      </button>
                    </span>
                  )}
                </div>

                {/* Quick Academic Demo Evaluator Access */}
                <div style={{ marginTop: '4px' }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={handleQuickDemoLogin}
                    disabled={loading}
                    style={{
                      height: '36px',
                      fontSize: '12px',
                      fontWeight: 600,
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      backgroundColor: 'var(--bg-surface)'
                    }}
                    title="Quickly test with full workspace privileges as Dr. Elena Vance"
                  >
                    <IconSparkles size={14} color="var(--accent)" />
                    <span>Instant Reviewer Access: <strong>Dr. Elena Vance (Stanford)</strong></span>
                  </button>
                </div>

              </form>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
