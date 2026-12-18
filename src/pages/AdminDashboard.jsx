import { useState, useEffect, useRef } from 'react';
import { useReactToPrint } from 'react-to-print';
import Cropper from 'react-cropper';
import ATSResume from '../components/ATSResume';
import { createDefaultResumeSelection } from '../utils/resumeSelection';
import { 
  LayoutDashboard, FileText, User, FolderGit2, Briefcase, GraduationCap, 
  Wrench, Award, BookOpen, LogOut, ChevronLeft, ChevronRight, Edit3, Sun, Moon, Trophy,
  AlertCircle, CheckCircle2, Info, X
} from 'lucide-react';

const API = 'https://gate-guide-api.onrender.com/api/portfolio';
const toCollection = (value) => {
  if (Array.isArray(value)) return value;
  if (value && typeof value === 'object' && !value.message) return [value];
  return [];
};
const isSecondaryOrHighSchool = (degree = '') =>
  /\b(?:10(?:th)?|12(?:th)?|secondary|senior secondary|higher secondary|high school|ssc|hsc)\b/i.test(degree);

export default function AdminDashboard({ setAuth }) {
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light');
  const [isExpanded, setIsExpanded] = useState(true); 
  const [activeTab, setActiveTab] = useState('builder');
  const [data, setData] = useState({ profile: [], experience: [], education: [], projects: [], skills: [], achievements: [], certifications: [], courses: [] });
  const [selected, setSelected] = useState({ experience: [], education: [], projects: [], skills: [], courses: [], achievements: [], certifications: [] });
  
  const [form, setForm] = useState({}); 
  const [imageFile, setImageFile] = useState(null); 
  const [dialog, setDialog] = useState(null);
  const [dialogBusy, setDialogBusy] = useState(false);
  
  const resumeRef = useRef(null);
  const cropperRef = useRef(null);
  const pendingDialogAction = useRef(null);
  const isDark = theme === 'dark';
  const isSchoolRecord = isSecondaryOrHighSchool(form.degree);

  const colors = {
    bg: isDark ? '#0f172a' : '#f1f5f9', sidebar: isDark ? '#020617' : '#0f172a',
    sidebarBtnBg: isDark ? '#1e293b' : '#1e293b', cardBg: isDark ? '#1e293b' : 'white',
    border: isDark ? '#334155' : '#e2e8f0', textMain: isDark ? '#f8fafc' : '#0f172a',
    textMuted: isDark ? '#94a3b8' : '#64748b', inputBg: isDark ? '#0f172a' : '#f8fafc',
    builderLeft: isDark ? '#1e293b' : 'white', builderRight: isDark ? '#020617' : '#cbd5e1'
  };

  useEffect(() => {
    localStorage.setItem('theme', theme);
    if(theme === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
    else document.documentElement.removeAttribute('data-theme');
  }, [theme]);

  const fetchData = async () => {
    const token = localStorage.getItem('adminToken');
    if (!token) return;
    try {
      const endpoints = ['profile', 'experience', 'education', 'projects', 'skills', 'achievements', 'certifications', 'courses'];
      const responses = await Promise.all(endpoints.map(ep => fetch(`${API}/${ep}`).then(res => res.json())));
      
      const newData = {}; endpoints.forEach((ep, i) => newData[ep] = toCollection(responses[i])); setData(newData);

      if (selected.projects.length === 0 && newData.projects?.length > 0) {
        setSelected(createDefaultResumeSelection(newData));
      }
    } catch (err) { console.error("API Error:", err); }
  };

  useEffect(() => { fetchData(); }, []);
  useEffect(() => {
    if(activeTab === 'profile' && data.profile.length > 0) setForm(data.profile[0]);
    else if (activeTab !== 'builder') setForm({}); 
  }, [activeTab, data.profile]);

  const apiCall = async (endpoint, method = 'GET', body = null) => {
    const opt = { method, headers: { 'Authorization': `Bearer ${localStorage.getItem('adminToken')}` } };
    if (body) { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(body); }
    const res = await fetch(`${API}/${endpoint}`, opt);
    if (res.status === 401 || res.status === 403) handleLogout();
    const responseText = await res.text();
    let responseData = null;
    if (responseText) {
      try {
        responseData = JSON.parse(responseText);
      } catch {
        responseData = responseText;
      }
    }
    if (!res.ok) {
      const message = typeof responseData === 'string'
        ? responseData
        : responseData?.message || responseData?.error;
      throw new Error(message || `Request failed with status ${res.status}.`);
    }
    await fetchData();
    return responseData;
  };

  const openConfirmationDialog = (config, action) => {
    pendingDialogAction.current = action;
    setDialog({ ...config, kind: 'confirm' });
  };

  const showResultDialog = (kind, title, message) => {
    pendingDialogAction.current = null;
    setDialog({ kind, title, message });
  };

  const closeDialog = () => {
    if (dialogBusy) return;
    pendingDialogAction.current = null;
    setDialog(null);
  };

  const confirmDialogAction = async () => {
    if (!pendingDialogAction.current) {
      closeDialog();
      return;
    }
    setDialogBusy(true);
    try {
      await pendingDialogAction.current();
    } catch (error) {
      showResultDialog('error', 'Action failed', error.message || 'The requested action could not be completed.');
    } finally {
      setDialogBusy(false);
    }
  };

  const handleSubmit = (e, endpoint, formatter) => {
    e.preventDefault();
    const payload = formatter ? formatter(form) : form;
    const isEditing = Boolean(form._id);
    const recordNames = {
      profile: 'profile',
      projects: 'project',
      experience: 'experience',
      education: 'education record',
      certifications: 'certification',
      skills: 'skill set',
      achievements: 'achievement',
      courses: 'course'
    };
    const recordName = recordNames[endpoint] || endpoint;

    openConfirmationDialog({
      title: isEditing ? `Update ${recordName}?` : `Add ${recordName}?`,
      message: isEditing
        ? `Save the changes to this ${recordName}?`
        : `Add this ${recordName} to your portfolio?`,
      confirmLabel: isEditing ? 'Save changes' : 'Add',
      variant: 'primary'
    }, async () => {
      try {
        await apiCall(
          isEditing ? `${endpoint}/${form._id}` : endpoint,
          isEditing ? 'PUT' : 'POST',
          payload
        );
        setForm({});
        showResultDialog('success', 'Changes saved', `The ${recordName} was ${isEditing ? 'updated' : 'added'} successfully.`);
      } catch (error) {
        showResultDialog('error', 'Could not save changes', error.message || `The ${recordName} could not be saved.`);
      }
    });
  };

  const handleDelete = (endpoint, id) => {
    const recordNames = {
      projects: 'project',
      experience: 'experience record',
      education: 'education record',
      certifications: 'certification',
      skills: 'skill set',
      achievements: 'achievement',
      courses: 'course'
    };
    const recordName = recordNames[endpoint] || 'record';

    openConfirmationDialog({
      title: `Delete ${recordName}?`,
      message: `This will permanently remove this ${recordName}. This action cannot be undone.`,
      confirmLabel: 'Delete',
      variant: 'danger'
    }, async () => {
      try {
        await apiCall(`${endpoint}/${id}`, 'DELETE');
        showResultDialog('success', 'Record deleted', `The ${recordName} was deleted successfully.`);
      } catch (error) {
        showResultDialog('error', 'Could not delete record', error.message || `The ${recordName} could not be deleted.`);
      }
    });
  };
  
  const handleEdit = (item, type) => { 
    let parsed = { ...item };
    if (type === 'experience' && item.durationMeta) {
      const [locPart, datePart] = item.durationMeta.split('|');
      if (locPart) { const lSplit = locPart.split('/'); parsed.jobMode = lSplit[0]?.trim(); parsed.location = lSplit[1]?.trim(); }
      if (datePart) {
        const dSplit = datePart.split('-'); parsed.startMonth = dSplit[0]?.trim().split(' ')[0]; parsed.startYear = dSplit[0]?.trim().split(' ')[1];
        if (dSplit[1]?.trim() === 'Present') parsed.isCurrentExp = true;
        else { parsed.isCurrentExp = false; parsed.endMonth = dSplit[1]?.trim().split(' ')[0]; parsed.endYear = dSplit[1]?.trim().split(' ')[1]; }
      }
    }
    if (type === 'education' && item.duration) {
      if (isSecondaryOrHighSchool(item.degree)) {
        const years = String(item.duration).match(/\d{4}/g) || [];
        parsed.completionYear = years.at(-1) || '';
      } else {
        const parts = item.duration.split('-'); parsed.startYear = parts[0]?.trim();
        if (parts[1]?.trim() === 'Present') parsed.isCurrentEdu = true;
        else { parsed.isCurrentEdu = false; parsed.endYear = parts[1]?.trim(); }
      }
    }
    setForm(parsed); document.querySelector('.main-area').scrollTo(0,0); 
  };

  const handleLogout = () => { localStorage.removeItem('adminToken'); setAuth(false); };
const handleDownloadPdf = useReactToPrint({ 
    contentRef: resumeRef, 
    documentTitle: 'Azim_Khairdi_Resume',
    onPrintError: (location, error) => {
      showResultDialog('error', 'Could not prepare PDF', `${location}: ${error?.message || 'An unexpected printing error occurred.'}`);
    },
    pageStyle: `
      @media print { 
        /* MAGIC LINE: Gives exact LaTeX margins to EVERY page */
        @page { size: A4 portrait; margin: 8mm 10mm !important; }
        html, body { background: white !important; margin: 0 !important; padding: 0 !important; } 
        body { -webkit-print-color-adjust: exact; } 
        a { text-decoration: none; color: black; }
        * { box-shadow: none !important; }
        /* Removes screen-padding so margins don't double up! */
        .ats-resume { width: 100% !important; min-height: 0 !important; padding: 0 !important; margin: 0 !important; }
      }
    `
  });
  const requestPdfDownload = () => {
    openConfirmationDialog({
      title: 'Download resume PDF?',
      message: 'The browser print dialog will open. Choose “Save as PDF” to download your resume.',
      confirmLabel: 'Open print dialog',
      variant: 'primary'
    }, () => {
      pendingDialogAction.current = null;
      setDialog(null);
      handleDownloadPdf();
    });
  };
  const toggleSelection = (cat, id) => setSelected(p => ({ ...p, [cat]: p[cat].includes(id) ? p[cat].filter(i => i !== id) : [...p[cat], id] }));

  const onCrop = () => {
    const cropper = cropperRef?.current?.cropper;
    if (cropper) { setForm({ ...form, imageUrl: cropper.getCroppedCanvas({width: 300, height: 300}).toDataURL('image/jpeg', 0.8) }); setImageFile(null); }
  };

  const DialogIcon = dialog?.kind === 'success'
    ? CheckCircle2
    : dialog?.kind === 'error' || dialog?.variant === 'danger'
      ? AlertCircle
      : Info;
  const dialogAccent = dialog?.kind === 'error' || dialog?.variant === 'danger'
    ? '#ef4444'
    : dialog?.kind === 'success'
      ? '#14b8a6'
      : '#2dd4bf';

  const renderNavBtn = (id, Icon, label) => (
    <button key={id} onClick={() => setActiveTab(id)} title={!isExpanded ? label : ''} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '14px 20px', backgroundColor: activeTab === id ? (isDark?'rgba(45, 212, 191, 0.15)':'rgba(45, 212, 191, 0.1)') : 'transparent', color: activeTab === id ? '#2dd4bf' : '#94a3b8', border: 'none', borderRight: activeTab === id ? '3px solid #2dd4bf' : '3px solid transparent', cursor: 'pointer', transition: '0.2s', width: '100%', overflow: 'hidden' }}>
      <Icon size={22} style={{ minWidth: '22px' }}/> {isExpanded && <span style={{ fontWeight: activeTab === id ? 'bold' : '500', whiteSpace:'nowrap', fontFamily:'"Manrope", sans-serif' }}>{label}</span>}
    </button>
  );

  const renderInput = (label, field, isArea, placeholder, pattern = undefined, title = undefined, required = false) => (
    <div key={field} style={{ flex: 1, marginBottom: '15px' }}>
      <label style={{ display: 'block', fontSize: '0.75rem', color: colors.textMuted, fontWeight: '800', textTransform: 'uppercase', marginBottom: '8px' }}>{label}{required ? ' *' : ' (Optional)'}</label>
      {isArea ? <textarea placeholder={placeholder} value={form[field] || ''} onChange={(e) => setForm({...form, [field]: e.target.value})} rows="3" style={{ width: '100%', padding: '14px', border: `1px solid ${colors.border}`, borderRadius: '10px', background: colors.inputBg, color: colors.textMain, outlineColor: '#2dd4bf', fontSize: '1rem', transition:'0.2s' }} required={required} /> 
      : <input placeholder={placeholder} pattern={pattern} title={title} value={form[field] || ''} onChange={(e) => setForm({...form, [field]: e.target.value})} style={{ width: '100%', padding: '14px', border: `1px solid ${colors.border}`, borderRadius: '10px', background: colors.inputBg, color: colors.textMain, outlineColor: '#2dd4bf', fontSize: '1rem', transition:'0.2s' }} required={required} />}
    </div>
  );

  const renderSelect = (label, field, options, placeholder, required = false) => (
    <div key={field} style={{ flex: 1, marginBottom: '15px' }}>
      <label style={{ display: 'block', fontSize: '0.75rem', color: colors.textMuted, fontWeight: '800', textTransform: 'uppercase', marginBottom: '8px' }}>{label}{required ? ' *' : ' (Optional)'}</label>
      <select value={form[field] || ''} onChange={(e) => setForm({...form, [field]: e.target.value})} style={{ width: '100%', padding: '14px', border: `1px solid ${colors.border}`, borderRadius: '10px', background: colors.inputBg, color: colors.textMain, outlineColor: '#2dd4bf', fontSize: '1rem' }} required={required}>
        <option value="" disabled>{placeholder}</option>
        {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
      </select>
    </div>
  );

  return (
    <div style={{ display: 'flex', height: '100vh', backgroundColor: colors.bg, overflow: 'hidden' }}>
      <aside style={{ width: isExpanded ? '280px' : '80px', backgroundColor: colors.sidebar, display: 'flex', flexDirection: 'column', transition: 'width 0.3s ease', borderRight: `1px solid ${colors.border}`, zIndex: 50 }}>
        <div style={{ padding: '30px 24px', display: 'flex', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', overflow: 'hidden' }}>
            <div style={{ backgroundColor: '#2dd4bf', color: '#0f172a', padding: '8px', borderRadius: '8px', minWidth: '40px', display:'flex', alignItems:'center', justifyContent:'center' }}><LayoutDashboard size={24} /></div>
            {isExpanded && <h2 style={{ color: 'white', fontSize: '1.2rem', margin: 0, whiteSpace:'nowrap', fontFamily: '"Space Grotesk", sans-serif' }}>Admin Panel</h2>}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflowY: 'auto' }}>
          {renderNavBtn('builder', FileText, 'ATS Resume Builder')}
          <div style={{ height: '1px', background: isDark?'#1e293b':'#334155', margin: '15px 20px', opacity: 0.5 }}></div>
          {renderNavBtn('profile', User, 'Profile & Hero')}
          {renderNavBtn('projects', FolderGit2, 'Projects')}
          {renderNavBtn('experience', Briefcase, 'Experience')}
          {renderNavBtn('education', GraduationCap, 'Education')}
          {renderNavBtn('certifications', Award, 'Certifications')}
          {renderNavBtn('skills', Wrench, 'Technical Skills')}
          {renderNavBtn('achievements', Trophy, 'Achievements')}
          {renderNavBtn('courses', BookOpen, 'Courses')}
        </div>
        <div style={{ padding: '15px', borderTop: `1px solid ${isDark?'#1e293b':'#334155'}`, display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <button onClick={() => setTheme(isDark ? 'light' : 'dark')} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', padding: '12px', backgroundColor: colors.sidebarBtnBg, color: '#f8fafc', border: 'none', borderRadius: '10px', cursor: 'pointer', fontWeight: 'bold' }}>{isDark ? <Sun size={20} /> : <Moon size={20} />} {isExpanded && (isDark ? "Light Mode" : "Dark Mode")}</button>
          <div style={{display:'flex', gap:'10px'}}>
            <button onClick={() => setIsExpanded(!isExpanded)} style={{ padding: '12px', flex: isExpanded ? 0 : 1, backgroundColor: colors.sidebarBtnBg, color: '#f8fafc', border: 'none', borderRadius: '10px', cursor: 'pointer', display:'flex', justifyContent:'center' }}>{isExpanded ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}</button>
            {isExpanded && <button onClick={handleLogout} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', padding: '12px', backgroundColor: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', border: 'none', borderRadius:'10px', cursor: 'pointer', fontWeight: 'bold' }}><LogOut size={20}/> Logout</button>}
          </div>
        </div>
      </aside>

      <main className="main-area" style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
        
        {/* === ATS RESUME BUILDER === */}
        {activeTab === 'builder' && (
          <div style={{ display: 'flex', height: '100%', flex: 1 }}>
            <div style={{ width: '380px', minWidth: '380px', backgroundColor: colors.builderLeft, borderRight: `1px solid ${colors.border}`, padding: '30px', overflowY: 'auto' }}>
              <h2 style={{ fontSize: '1.6rem', color: colors.textMain, marginBottom: '8px', fontFamily:'Space Grotesk' }}> Resume Engine</h2>
              <p style={{ color: colors.textMuted, fontSize: '0.85rem', marginBottom: '24px' }}>Perfect IIT Patna Format.</p>
              <button onClick={requestPdfDownload} style={{ width: '100%', padding: '16px', backgroundColor: '#f97316', color: 'white', border: 'none', borderRadius: '12px', fontWeight: 'bold', fontSize:'1rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', boxShadow: '0 8px 20px rgba(249, 115, 22, 0.25)', margin: '20px 0', transition: '0.3s' }}><FileText size={20} /> Download PDF</button>

              {['projects', 'experience', 'education', 'certifications', 'skills', 'achievements', 'courses'].map(cat => (
                <div key={cat} style={{ marginBottom: '30px' }}>
                  <h4 style={{ textTransform:'uppercase', color: '#2dd4bf', fontSize:'0.85rem', letterSpacing:'1px', borderBottom: `2px solid ${colors.border}`, paddingBottom: '10px', marginBottom: '12px', fontWeight:'800' }}>{cat}</h4>
                  {data[cat]?.map(item => (
                    <label key={item._id} style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px', cursor: 'pointer', fontSize: '0.95rem', color: colors.textMain, fontWeight:'500' }}>
                      <input type="checkbox" checked={selected[cat].includes(item._id)} onChange={() => toggleSelection(cat, item._id)} style={{ width: '20px', height: '20px', accentColor:'#0d9488', cursor:'pointer' }}/>
                      {item.title || item.company || item.category || item.degree || item.name}
                    </label>
                  ))}
                </div>
              ))}
            </div>

            {/* PREVIEW CONTAINER - IIT PATNA ATS RESUME */}
            <div style={{ flex: 1, padding: '40px', backgroundColor: colors.builderRight, display: 'flex', justifyContent: 'center', alignItems:'flex-start', overflowY: 'auto' }}>
              <ATSResume data={data} selection={selected} ref={resumeRef} />
            </div>
          </div>
        )}

        {/* === CRUD FORMS === */}
        {activeTab !== 'builder' && (
          <div style={{ padding: '50px', width: '100%', maxWidth: '1200px', margin: '0 auto', textAlign: 'left' }}>
            <div style={{ background: colors.cardBg, padding: '40px', borderRadius: '24px', boxShadow: '0 10px 30px rgba(0,0,0,0.04)', border: `1px solid ${colors.border}`, marginBottom: '50px' }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', borderBottom:`1px solid ${colors.border}`, paddingBottom:'20px', marginBottom:'30px' }}>
                <h2 style={{ display:'flex', alignItems:'center', gap:'12px', fontSize:'1.8rem', color:colors.textMain, fontFamily:'Space Grotesk' }}><div style={{ background: 'rgba(13, 148, 136, 0.1)', padding: '10px', borderRadius:'12px', display:'flex' }}><Edit3 color="#2dd4bf" size={24}/></div> {form._id ? `Update ${activeTab}` : `Create New ${activeTab}`}</h2>
                {form._id && <button onClick={() => setForm({})} style={{ background: 'transparent', border:`1px solid ${colors.border}`, padding:'10px 16px', borderRadius:'12px', fontWeight:'bold', color:colors.textMain, cursor:'pointer' }}>+ Cancel & Add New</button>}
              </div>

              {activeTab === 'profile' && (
                <form onSubmit={(e) => handleSubmit(e, 'profile')}>
                  <div style={{ display: 'flex', gap: '30px', alignItems:'center', marginBottom: '30px', padding: '30px', background:colors.inputBg, border: `1px dashed ${colors.border}`, borderRadius:'20px' }}>
                    <img src={form.imageUrl || "https://via.placeholder.com/100"} alt="Avatar" style={{ width:'120px', height:'120px', borderRadius:'30px', objectFit:'cover' }} />
                    <div>
                      <p style={{ fontWeight:'bold', fontSize:'1rem', marginBottom:'12px', color:colors.textMain }}>Upload Hero Avatar</p>
                      <input type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files[0])} style={{ padding:'10px', background:colors.cardBg, color:colors.textMain, borderRadius:'10px', border:`1px solid ${colors.border}`, width: '100%' }} />
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '20px' }}>
                    {renderInput("Name", "name", false, "e.g. Azim M. G. Khairdi", undefined, undefined, true)}
                    {renderInput("Eyebrow Tag", "eyebrow", false, "e.g. M.Tech CSE | IIT Patna")}
                  </div>
                  {renderInput("Hero Subtitle", "heroSubtitle", false, "e.g. Software Engineer building robust products.")}
                  {renderInput("Hero Lead Paragraph", "heroLead", true, "e.g. I work across backend systems and mobile...")}
                  {renderInput("Public Resume URL (Google Drive / PDF Link)", "resumeUrl", false, "https://drive.google.com/...", "https?://.*", "Must be a valid URL")}
                  {renderInput("About Me", "aboutText", true, "e.g. My software journey began with deep curiosity...")}
                  <div style={{ display: 'flex', gap: '20px' }}>
                    {renderInput("Current Program", "currentProgram", false, "e.g. M.Tech in CSE, IIT Patna")}
                    {renderInput("Specialization", "specialization", false, "e.g. Backend, React Native")}
                  </div>
                  <h4 style={{ margin: '30px 0 20px', color:colors.textMain, borderBottom: `1px solid ${colors.border}`, paddingBottom:'10px', fontFamily:'Space Grotesk' }}>Contact Routing</h4>
                  <div style={{ display: 'flex', gap: '20px', flexWrap:'wrap' }}>
                    <div style={{minWidth:'300px', flex:1}}>{renderInput("Academic Email", "emailAcademic", false, "e.g. azim@iitp.ac.in", "[a-z0-9._%+\\-]+@[a-z0-9.\\-]+\\.[a-z]{2,}$")}</div>
                    <div style={{minWidth:'300px', flex:1}}>{renderInput("Personal Email", "emailPersonal", false, "e.g. khairdi@gmail.com")}</div>
                    <div style={{minWidth:'300px', flex:1}}>{renderInput("Phone", "phone", false, "e.g. +91 8600836379")}</div>
                  </div>
                  <div style={{ display: 'flex', gap: '20px' }}>
                    {renderInput("GitHub URL", "github", false, "e.g. https://github.com/mdazim764")}
                    {renderInput("LinkedIn URL", "linkedin", false, "e.g. https://linkedin.com/in/azim...")}
                  </div>
                  <button type="submit" style={{ width:'100%', background:'#2dd4bf', color:'#020617', padding:'18px', borderRadius:'14px', border:'none', fontSize:'1.1rem', fontWeight:'bold', cursor:'pointer', marginTop:'20px' }}>Deploy Master Profile</button>
                </form>
              )}

              {activeTab === 'projects' && (
                <form onSubmit={(e) => handleSubmit(e, 'projects', f => ({...f, technologies: Array.isArray(f.technologies) ? f.technologies : (f.technologies || '').split(',').map(x=>x.trim()).filter(Boolean)}))}>
                  <div style={{ display: 'flex', gap: '20px' }}>
                    <div style={{flex:3}}>{renderInput("Project Title", "title", false, "e.g. Kheti Sathi", undefined, undefined, true)}</div>
                    <div style={{flex:1}}>{renderInput("Year", "year", false, "e.g. 2025", "^\\d{4}$")}</div>
                  </div>
                  {renderInput("Technologies (comma separated)", "technologies", false, "e.g. React Native, Node.js, AI")}
                  {renderInput("Live Project URL", "liveUrl", false, "e.g. https://your-project.vercel.app", "^(https?://.*)?$")}
                  {renderInput("GitHub Repository URL", "githubUrl", false, "e.g. https://github.com/...", "^(https?://.*)?$")}
                  {renderInput("Description", "description", true, "e.g. Built an AI-driven agricultural app...")}
                  <button type="submit" style={{ width:'100%', background:'#2dd4bf', color:'#020617', padding:'18px', borderRadius:'14px', border:'none', fontSize:'1.1rem', fontWeight:'bold', cursor:'pointer' }}>Save Project</button>
                </form>
              )}

              {activeTab === 'experience' && (
                <form onSubmit={(e) => handleSubmit(e, 'experience', f => {
                  const mMode = f.jobMode || 'Remote'; const mLoc = f.location ? ` / ${f.location}` : ''; const locStr = `${mMode}${mLoc}`;
                  const sMonth = f.startMonth || 'Jan'; const sYear = f.startYear || new Date().getFullYear(); const eMonth = f.endMonth || 'Jan'; const eYear = f.endYear || new Date().getFullYear();
                  const dateStr = f.isCurrentExp ? `${sMonth} ${sYear} - Present` : `${sMonth} ${sYear} - ${eMonth} ${eYear}`;
                  return { ...f, durationMeta: `${locStr} | ${dateStr}`, bullets: Array.isArray(f.bullets) ? f.bullets : (f.bullets||'').split('\n').filter(x=>x.trim()) }
                })}>
                  <div style={{ display: 'flex', gap: '20px' }}>{renderSelect("Job Mode", "jobMode", ["Remote", "On-site", "Hybrid", "Internship"], "Select Work Mode", true)} {renderInput("Location", "location", false, "e.g. India")}</div>
                  <div style={{ display: 'flex', gap: '20px' }}>{renderInput("Company", "company", false, "e.g. Sciqus", undefined, undefined, true)} {renderInput("Role", "role", false, "e.g. Engineer", undefined, undefined, true)}</div>
                  <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
                    {renderSelect("Start Month", "startMonth", ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], "Select", true)} {renderInput("Start Year", "startYear", false, "e.g. 2023", "^\\d{4}$", undefined, true)}
                    {!form.isCurrentExp && renderSelect("End Month", "endMonth", ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], "Select", true)} {!form.isCurrentExp && renderInput("End Year", "endYear", false, "e.g. 2025", "^\\d{4}$", undefined, true)}
                    <label style={{ display: 'flex', alignItems: 'center', gap: '10px', color: colors.textMain, fontWeight: 'bold', cursor: 'pointer', marginTop: form.isCurrentExp ? '0' : '15px' }}><input type="checkbox" checked={form.isCurrentExp || false} onChange={(e) => setForm({...form, isCurrentExp: e.target.checked})} style={{ width: '20px', height: '20px', accentColor: '#2dd4bf' }} /> Currently Working</label>
                  </div>
                  {renderInput("Bullet Points (Press Enter for new line)", "bullets", true, "Developed apps...\nIntegrated APIs...")}
                  <button type="submit" style={{ width:'100%', background:'#2dd4bf', color:'#020617', padding:'18px', borderRadius:'14px', border:'none', fontSize:'1.1rem', fontWeight:'bold', cursor:'pointer' }}>Save Experience</button>
                </form>
              )}

              {activeTab === 'education' && (
                <form onSubmit={(e) => handleSubmit(e, 'education', f => {
                  if (isSecondaryOrHighSchool(f.degree)) {
                    const education = { ...f, duration: f.completionYear };
                    delete education.completionYear;
                    delete education.startYear;
                    delete education.endYear;
                    delete education.isCurrentEdu;
                    return education;
                  }
                  const education = { ...f };
                  delete education.completionYear;
                  const sYear = f.startYear || new Date().getFullYear(); const eYear = f.endYear || new Date().getFullYear();
                  return { ...education, duration: f.isCurrentEdu ? `${sYear}-Present` : `${sYear}-${eYear}` }
                })}>
                  <div style={{ display: 'flex', gap: '20px' }}>{renderInput("Degree", "degree", false, "e.g. B.Tech in CSE", undefined, undefined, true)} <div style={{flex:2}}>{renderInput("Institute", "institute", false, "e.g. N.K. Orchid College", undefined, undefined, true)}</div></div>
                  {isSchoolRecord
                    ? renderInput("Completion Year", "completionYear", false, "e.g. 2020", "^\\d{4}$", undefined, true)
                    : <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
                      {renderInput("Start Year", "startYear", false, "e.g. 2022", "^\\d{4}$", undefined, true)} {!form.isCurrentEdu && renderInput("End Year", "endYear", false, "e.g. 2026", "^\\d{4}$", undefined, true)}
                      <label style={{ display: 'flex', alignItems: 'center', gap: '10px', color: colors.textMain, fontWeight: 'bold', cursor: 'pointer', marginTop: form.isCurrentEdu ? '0' : '15px' }}><input type="checkbox" checked={form.isCurrentEdu || false} onChange={(e) => setForm({...form, isCurrentEdu: e.target.checked})} style={{ width: '20px', height: '20px', accentColor: '#2dd4bf' }} /> Currently Pursuing</label>
                    </div>}
                  <div style={{ display: 'flex', gap: '20px' }}>
                    {renderInput("Grade / CGPA", "grade", false, "e.g. 7.35 CGPA")}
                    {renderInput("Marksheet/Certificate Link", "docUrl", false, "https://drive.google.com/...", "^(https?://.*)?$")}
                  </div>
                  <button type="submit" style={{ width:'100%', background:'#2dd4bf', color:'#020617', padding:'18px', borderRadius:'14px', border:'none', fontSize:'1.1rem', fontWeight:'bold', cursor:'pointer' }}>Save Education</button>
                </form>
              )}

              {/* NEW CERTIFICATIONS TAB FORM */}
              {activeTab === 'certifications' && (
                <form onSubmit={(e) => handleSubmit(e, 'certifications')}>
                  <div style={{ display: 'flex', gap: '20px' }}>
                    <div style={{flex:3}}>{renderInput("Certificate Title", "title", false, "e.g. AWS Cloud Practitioner", undefined, undefined, true)}</div>
                    <div style={{flex:1}}>{renderInput("Year", "year", false, "e.g. 2023", "^\\d{4}$")}</div>
                  </div>
                  {renderInput("Issuer / Organization", "issuer", false, "e.g. Amazon Web Services", undefined, undefined, true)}
                  {renderInput("Verification Link / Drive PDF", "link", false, "https://...", "^(https?://.*)?$")}
                  <button type="submit" style={{ width:'100%', background:'#2dd4bf', color:'#020617', padding:'18px', borderRadius:'14px', border:'none', fontSize:'1.1rem', fontWeight:'bold', cursor:'pointer' }}>Save Certification</button>
                </form>
              )}

              {activeTab === 'skills' && <form onSubmit={(e) => handleSubmit(e, 'skills', f => ({...f, items: Array.isArray(f.items) ? f.items : (f.items || '').split(',').map(x=>x.trim()).filter(Boolean)}))}>{renderInput("Skill Category", "category", false, "e.g. Programming", undefined, undefined, true)} {renderInput("Skills (comma separated)", "items", false, "e.g. C++, Java", undefined, undefined, true)} <button type="submit" style={{ width:'100%', background:'#2dd4bf', color:'#020617', padding:'18px', borderRadius:'14px', border:'none', fontSize:'1.1rem', fontWeight:'bold', cursor:'pointer' }}>Save Skill Set</button></form>}
              {activeTab === 'achievements' && <form onSubmit={(e) => handleSubmit(e, 'achievements')}><div style={{ display: 'flex', gap: '20px' }}><div style={{flex:3}}>{renderInput("Title", "title", false, "e.g. 1st Position - Hackathon", undefined, undefined, true)}</div><div style={{flex:1}}>{renderInput("Year", "year", false, "e.g. 2019", "^\\d{4}$")}</div></div>{renderInput("Short Description", "description", false, "e.g. Won INR 1 Lakh.")}<button type="submit" style={{ width:'100%', background:'#2dd4bf', color:'#020617', padding:'18px', borderRadius:'14px', border:'none', fontSize:'1.1rem', fontWeight:'bold', cursor:'pointer' }}>Save Achievement</button></form>}
              {activeTab === 'courses' && <form onSubmit={(e) => handleSubmit(e, 'courses')}>{renderInput("Course Name", "name", false, "e.g. Data Structures", undefined, undefined, true)}<button type="submit" style={{ width:'100%', background:'#2dd4bf', color:'#020617', padding:'18px', borderRadius:'14px', border:'none', fontSize:'1.1rem', fontWeight:'bold', cursor:'pointer' }}>Add Course</button></form>}
            </div>

            {/* List View */}
            <h3 style={{ marginBottom: '24px', color:colors.textMain, fontFamily:'Space Grotesk', fontSize:'1.6rem' }}>Existing Database Records</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {activeTab === 'projects' && data.projects?.map(p => (
                <div key={p._id} style={{ padding: '24px', background: colors.cardBg, borderRadius: '16px', border: `1px solid ${colors.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div><h4 style={{ margin: '0 0 8px', color: colors.textMain, fontSize: '1.15rem' }}>{p.title} ({p.year}) {p.liveUrl && <a href={p.liveUrl} target="_blank" rel="noreferrer" style={{fontSize:'0.8rem', color:'#2dd4bf', marginLeft:'10px'}}>Live App</a>} {p.githubUrl && <a href={p.githubUrl} target="_blank" rel="noreferrer" style={{fontSize:'0.8rem', color:'#2dd4bf', marginLeft:'10px'}}>GitHub Link</a>}</h4><p style={{ margin: 0, color: colors.textMuted, fontSize: '0.9rem', whiteSpace: 'pre-line' }}>{p.description}</p></div>
                  <div style={{ display: 'flex', gap: '10px' }}><button onClick={() => handleEdit(p, "projects")} style={{ background: 'rgba(217, 119, 6, 0.1)', color: '#d97706', border: 'none', padding: '10px 14px', borderRadius: '10px', cursor: 'pointer' }}>Edit</button><button onClick={() => handleDelete("projects", p._id)} style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', border: 'none', padding: '10px 14px', borderRadius: '10px', cursor: 'pointer' }}>Del</button></div>
                </div>
              ))}
              {activeTab === 'experience' && data.experience?.map(p => (
                <div key={p._id} style={{ padding: '24px', background: colors.cardBg, borderRadius: '16px', border: `1px solid ${colors.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div><h4 style={{ margin: '0 0 8px', color: colors.textMain, fontSize: '1.15rem' }}>{p.role} @ {p.company}</h4><p style={{ margin: 0, color: colors.textMuted, fontSize: '0.9rem' }}>{p.durationMeta}</p></div>
                  <div style={{ display: 'flex', gap: '10px' }}><button onClick={() => handleEdit(p, "experience")} style={{ background: 'rgba(217, 119, 6, 0.1)', color: '#d97706', border: 'none', padding: '10px 14px', borderRadius: '10px', cursor: 'pointer' }}>Edit</button><button onClick={() => handleDelete("experience", p._id)} style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', border: 'none', padding: '10px 14px', borderRadius: '10px', cursor: 'pointer' }}>Del</button></div>
                </div>
              ))}
              {activeTab === 'education' && data.education?.map(p => (
                <div key={p._id} style={{ padding: '24px', background: colors.cardBg, borderRadius: '16px', border: `1px solid ${colors.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div><h4 style={{ margin: '0 0 8px', color: colors.textMain, fontSize: '1.15rem' }}>{p.degree} {p.docUrl && <a href={p.docUrl} target="_blank" style={{fontSize:'0.8rem', color:'#2dd4bf', marginLeft:'10px'}}>📄 View Marksheet</a>}</h4><p style={{ margin: 0, color: colors.textMuted, fontSize: '0.9rem' }}>{p.institute} | {p.duration}</p></div>
                  <div style={{ display: 'flex', gap: '10px' }}><button onClick={() => handleEdit(p, "education")} style={{ background: 'rgba(217, 119, 6, 0.1)', color: '#d97706', border: 'none', padding: '10px 14px', borderRadius: '10px', cursor: 'pointer' }}>Edit</button><button onClick={() => handleDelete("education", p._id)} style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', border: 'none', padding: '10px 14px', borderRadius: '10px', cursor: 'pointer' }}>Del</button></div>
                </div>
              ))}
              {activeTab === 'certifications' && data.certifications?.map(p => (
                <div key={p._id} style={{ padding: '24px', background: colors.cardBg, borderRadius: '16px', border: `1px solid ${colors.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div><h4 style={{ margin: '0 0 8px', color: colors.textMain, fontSize: '1.15rem' }}>{p.title} ({p.year}) {p.link && <a href={p.link} target="_blank" style={{fontSize:'0.8rem', color:'#2dd4bf', marginLeft:'10px'}}>🔗 Verify</a>}</h4><p style={{ margin: 0, color: colors.textMuted, fontSize: '0.9rem' }}>{p.issuer}</p></div>
                  <div style={{ display: 'flex', gap: '10px' }}><button onClick={() => handleEdit(p, "certifications")} style={{ background: 'rgba(217, 119, 6, 0.1)', color: '#d97706', border: 'none', padding: '10px 14px', borderRadius: '10px', cursor: 'pointer' }}>Edit</button><button onClick={() => handleDelete("certifications", p._id)} style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', border: 'none', padding: '10px 14px', borderRadius: '10px', cursor: 'pointer' }}>Del</button></div>
                </div>
              ))}
              {/* Similar logic for Skills, Achievements, Courses left abbreviated for brevity but functional */}
              {activeTab === 'skills' && data.skills?.map(p => (
                <div key={p._id} style={{ padding: '24px', background: colors.cardBg, borderRadius: '16px', border: `1px solid ${colors.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div><h4 style={{ margin: '0 0 8px', color: colors.textMain, fontSize: '1.15rem' }}>{p.category}</h4><div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>{p.items.map((b, i) => <span key={i} style={{ background: 'rgba(13, 148, 136, 0.1)', color: '#2dd4bf', padding: '4px 10px', borderRadius: '99px', fontSize: '0.75rem', fontWeight:'800' }}>{b}</span>)}</div></div>
                  <div style={{ display: 'flex', gap: '10px' }}><button onClick={() => handleEdit(p, "skills")} style={{ background: 'rgba(217, 119, 6, 0.1)', color: '#d97706', border: 'none', padding: '10px 14px', borderRadius: '10px', cursor: 'pointer' }}>Edit</button><button onClick={() => handleDelete("skills", p._id)} style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', border: 'none', padding: '10px 14px', borderRadius: '10px', cursor: 'pointer' }}>Del</button></div>
                </div>
              ))}
              {activeTab === 'achievements' && data.achievements?.map(p => (
                <div key={p._id} style={{ padding: '24px', background: colors.cardBg, borderRadius: '16px', border: `1px solid ${colors.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div><h4 style={{ margin: '0 0 8px', color: colors.textMain, fontSize: '1.15rem' }}>{p.title} ({p.year})</h4><p style={{ margin: 0, color: colors.textMuted, fontSize: '0.9rem' }}>{p.description}</p></div>
                  <div style={{ display: 'flex', gap: '10px' }}><button onClick={() => handleEdit(p, "achievements")} style={{ background: 'rgba(217, 119, 6, 0.1)', color: '#d97706', border: 'none', padding: '10px 14px', borderRadius: '10px', cursor: 'pointer' }}>Edit</button><button onClick={() => handleDelete("achievements", p._id)} style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', border: 'none', padding: '10px 14px', borderRadius: '10px', cursor: 'pointer' }}>Del</button></div>
                </div>
              ))}
              {activeTab === 'courses' && <div style={{display:'flex', gap:'12px', flexWrap:'wrap'}}>{data.courses?.map(p => (
                <div key={p._id} style={{ padding: '10px 15px', background: colors.cardBg, borderRadius: '99px', border: `1px solid ${colors.border}`, display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ color: colors.textMain, fontSize: '0.9rem', fontWeight: 'bold' }}>{p.name}</span>
                  <button onClick={() => handleDelete("courses", p._id)} style={{ background: 'transparent', color: '#ef4444', border: 'none', cursor: 'pointer', fontSize: '1.2rem' }}>×</button>
                </div>
              ))}</div>}
            </div>
          </div>
        )}

        {/* IMAGE CROPPER MODAL */}
        {imageFile && (
          <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.95)', zIndex: 9999, display: 'flex', justifyContent: 'center', alignItems: 'center', backdropFilter: 'blur(10px)' }}>
            <div style={{ background: '#1e293b', padding: '30px', borderRadius: '24px', width: '500px', border: '1px solid #334155', boxShadow:'0 20px 50px rgba(0,0,0,0.5)' }}>
              <h3 style={{ color: 'white', marginBottom: '20px', fontFamily:'Space Grotesk', fontSize:'1.4rem' }}>Adjust Avatar Grid (1:1)</h3>
              <div style={{ height: '350px', background: '#000', borderRadius:'16px', overflow:'hidden', marginBottom:'20px' }}>
                <Cropper src={URL.createObjectURL(imageFile)} style={{ height: "100%", width: "100%" }} aspectRatio={1} guides={true} ref={cropperRef} />
              </div>
              <div style={{ display: 'flex', gap: '15px' }}>
                <button onClick={onCrop} style={{ flex: 1, padding: '16px', background: '#2dd4bf', color: '#0f172a', fontWeight: 'bold', fontSize:'1.1rem', border: 'none', borderRadius: '12px', cursor: 'pointer' }}>Apply & Compress</button>
                <button onClick={() => setImageFile(null)} style={{ padding: '16px 30px', background: '#334155', color: 'white', border: 'none', borderRadius: '12px', fontWeight:'bold', cursor: 'pointer' }}>Cancel</button>
              </div>
            </div>
          </div>
        )}
        {dialog && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 11000, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px', background: 'rgba(2, 6, 23, 0.72)', backdropFilter: 'blur(8px)' }}>
            <section
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="admin-dialog-title"
              aria-describedby="admin-dialog-message"
              aria-busy={dialogBusy}
              style={{ width: '100%', maxWidth: '440px', padding: '28px', background: colors.cardBg, border: `1px solid ${colors.border}`, borderRadius: '20px', boxShadow: '0 24px 70px rgba(0,0,0,0.35)' }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
                <div style={{ width: '44px', height: '44px', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '14px', color: dialogAccent, background: `${dialogAccent}1a` }}>
                  <DialogIcon size={24} />
                </div>
                <div style={{ flex: 1 }}>
                  <h3 id="admin-dialog-title" style={{ margin: '2px 0 8px', color: colors.textMain, fontSize: '1.2rem', fontFamily: 'Space Grotesk' }}>{dialog.title}</h3>
                  <p id="admin-dialog-message" style={{ margin: 0, color: colors.textMuted, lineHeight: 1.6 }}>{dialog.message}</p>
                </div>
                <button type="button" aria-label="Close dialog" disabled={dialogBusy} onClick={closeDialog} style={{ padding: '4px', border: 0, background: 'transparent', color: colors.textMuted, cursor: dialogBusy ? 'not-allowed' : 'pointer' }}>
                  <X size={20} />
                </button>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '28px' }}>
                {dialog.kind === 'confirm' && (
                  <button type="button" disabled={dialogBusy} onClick={closeDialog} style={{ padding: '11px 18px', border: `1px solid ${colors.border}`, borderRadius: '10px', background: colors.inputBg, color: colors.textMain, fontWeight: 700, cursor: dialogBusy ? 'not-allowed' : 'pointer' }}>
                    Cancel
                  </button>
                )}
                <button
                  type="button"
                  disabled={dialogBusy}
                  onClick={dialog.kind === 'confirm' ? confirmDialogAction : closeDialog}
                  style={{ padding: '11px 18px', border: 0, borderRadius: '10px', background: dialog.kind === 'confirm' ? dialogAccent : '#2dd4bf', color: dialog.kind === 'confirm' && dialog.variant === 'danger' ? 'white' : '#0f172a', fontWeight: 800, cursor: dialogBusy ? 'not-allowed' : 'pointer', opacity: dialogBusy ? 0.7 : 1 }}
                >
                  {dialogBusy ? 'Working...' : dialog.kind === 'confirm' ? dialog.confirmLabel : 'Close'}
                </button>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}