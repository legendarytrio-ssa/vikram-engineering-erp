import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Tabs, Tab, Box, Paper, Chip, Button, CircularProgress } from '@mui/material';
import {
  ShieldAlert,
  Globe,
  CheckCircle2,
  XCircle,
  ArrowRightCircle,
  FileUp,
  Download,
  Eye,
  Home,
} from 'lucide-react';
import salesApi, { apiClient } from '../../sales/services/salesApi';
import WorkspaceNav from '../../sales/components/WorkspaceNav';
import ProjectTelemetryModal from '../components/ProjectTelemetryModal';

const tabVariants = {
  hidden: { opacity: 0, y: 15 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' } },
  exit: { opacity: 0, y: -15, transition: { duration: 0.2 } }
};

export default function CEODashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState(0);
  const [tenders, setTenders] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  const [isUploading, setIsUploading] = useState(false);
  const [cancellingProjectId, setCancellingProjectId] = useState(null);
  const [telemetryProject, setTelemetryProject] = useState(null);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const tenderRes = await salesApi.get("/tenders/getTenders");
      const tenderData = Array.isArray(tenderRes.data) ? tenderRes.data : tenderRes.data?.data || [];
      setTenders(tenderData);

      const projectRes = await salesApi.get("/projects");
      const projectData = Array.isArray(projectRes.data) ? projectRes.data : projectRes.data?.data || [];
      setProjects(projectData);
    } catch (error) {
      console.error("Failed to fetch dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Initial API hydration is required before the dashboard tables can render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchDashboardData();
  }, []);

  // Only tenders whose PO package Sales submitted are awaiting CEO approval.
  const pendingApprovals = tenders.filter((t) => t.status === "PO_ISSUED");

  // --- FILE HANDLING (VIEW & DOWNLOAD) ---
  const handleDownloadFile = async (fileKey, originalName) => {
    try {
      const res = await salesApi.get(`/tenders/download-file`, { params: { fileKey, originalName } });
      const link = document.createElement("a");
      link.href = res.data.url;
      link.setAttribute("download", originalName);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
    } catch (err) {
      console.error("Download failed", err);
    }
  };

  const handleViewFile = async (fileKey, originalName) => {
    try {
      const res = await salesApi.get(`/tenders/view-file`, { params: { fileKey, originalName } });
      window.open(res.data.url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      console.error("View failed", err);
    }
  };

  // --- FILE HANDLING (PROJECT UPLOAD) ---
  const handleProjectFileUpload = async (e, projectId, targetVault) => {
    if (!e.target.files || e.target.files.length === 0) return;

    const formData = new FormData();
    formData.append("targetVault", targetVault);
    Array.from(e.target.files).forEach((f) => formData.append("projectDocs", f));

    setIsUploading(true);
    try {
      const res = await apiClient.post(`/projects/${projectId}/files`, formData);

      // Update the projects state to instantly show the new file
      setProjects((prev) => prev.map((p) => (p._id === projectId ? res.data : p)));

      // If modal is open, update the modal's state too
      if (telemetryProject && telemetryProject._id === projectId) {
        setTelemetryProject(res.data);
      }
    } catch (err) {
      console.error("Failed to upload project file", err);
      alert("Upload failed. Check console.");
    } finally {
      setIsUploading(false);
      e.target.value = null;
    }
  };

  const handleCancelProject = async (project) => {
    const confirmed = window.confirm(`Cancel project ${project.projectCode}?`);
    if (!confirmed) return;

    setCancellingProjectId(project._id);
    try {
      await salesApi.patch(`/projects/${project._id}/cancel`);
      setProjects((previous) => previous.filter((item) => item._id !== project._id));
      if (telemetryProject?._id === project._id) setTelemetryProject(null);
    } catch (error) {
      console.error("Failed to cancel project", error);
      window.alert(error.response?.data?.error || "Could not cancel the project. Please try again.");
    } finally {
      setCancellingProjectId(null);
    }
  };

  const handleAction = async (id, action) => {
    try {
      setIsUploading(true);
      const res = await salesApi.patch(`/tenders/${id}/${action}`);
      const updated = res.data.tender || res.data;
      setTenders((prev) => prev.map((t) => (t._id === id ? updated : t)));
    } catch (error) {
      console.error(`Failed to ${action} tender`, error);
      alert(`Failed to ${action} tender. Check console.`);
    } finally {
      setIsUploading(false);
    }
  };

  // --- REUSABLE UI COMPONENT: SCROLL-SAFE DOCUMENT LIST ---
  const DocumentList = ({ title, docs }) => {
    const safeDocs = Array.isArray(docs) ? docs : [];

    return (
      <div className="mt-5 border-t border-zinc-800/50 pt-4">
        <span className="mb-3 block text-xs font-bold text-zinc-500 tracking-wider uppercase">
          {title}
        </span>

        <div className="grid max-h-56 gap-2 overflow-y-auto pr-2 custom-scrollbar sm:grid-cols-2">
          {safeDocs.length === 0 ? (
            <p className="text-xs text-zinc-600 italic">No files available.</p>
          ) : (
            safeDocs.map((doc) => (
              <div key={doc._id || doc.key} className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/70 p-2.5">
                <div className="flex items-center gap-2 overflow-hidden pr-2">
                  <FileUp size={14} className="text-zinc-500 shrink-0" />
                  <span className="truncate text-xs text-zinc-300" title={doc.originalName}>{doc.originalName}</span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button onClick={() => handleViewFile(doc.key, doc.originalName)} className="p-1.5 text-blue-400 hover:bg-blue-400/10 rounded" title="View in Browser">
                    <Eye size={14} />
                  </button>
                  <button onClick={() => handleDownloadFile(doc.key, doc.originalName)} className="p-1.5 text-emerald-400 hover:bg-emerald-400/10 rounded" title="Download">
                    <Download size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  };

  // Find the originating tender for the selected project to pull legacy bidding docs
  const activeTenderData = telemetryProject
    ? tenders.find((t) => t._id === (telemetryProject.tender?._id || telemetryProject.tender))
    : null;

  return (
    <div className="min-h-screen bg-[#09090b] text-slate-100 font-sans selection:bg-amber-500/30">
      <WorkspaceNav eyebrow="EXECUTIVE WORKSPACE" />

      <div className="p-6 md:p-12">
      {/* CSS injection for clean dark-mode scrollbars in the file lists */}
      <style dangerouslySetInnerHTML={{
        __html: `
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background-color: #3f3f46; border-radius: 20px; }
      `}} />

      <div className="max-w-6xl mx-auto">

        {/* Header */}
        <div className="mb-8 flex flex-col gap-5 border-b border-slate-800/80 pb-7 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-amber-400/20 bg-amber-400/[0.07] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-300">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.8)]" />
              Executive workspace
            </div>
            <h1 className="flex items-center gap-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              <Globe className="h-8 w-8 text-amber-400" />
              Executive Oversight
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
              Tender approvals and cross-departmental project telemetry.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">Live records</p>
              <p className="mt-1 text-sm font-medium text-slate-200">{tenders.length} tenders <span className="mx-1 text-slate-600">/</span> {projects.length} projects</p>
            </div>

            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3 text-sm font-semibold text-slate-200 transition hover:border-emerald-500/40 hover:bg-emerald-500/10 hover:text-emerald-300"
            >
              <Home size={16} /> Return to Home
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <Paper elevation={0} className="ceo-tabs mb-7 overflow-hidden !rounded-2xl !border !border-slate-800 !bg-slate-900/75 shadow-[0_18px_60px_-35px_rgba(0,0,0,0.9)]">
          <Tabs
            value={activeTab}
            onChange={(e, val) => setActiveTab(val)}
            variant="scrollable"
            scrollButtons="auto"
            allowScrollButtonsMobile
            TabIndicatorProps={{ style: { backgroundColor: '#fbbf24', height: '3px', borderRadius: '3px' } }}
            sx={{
              '& .MuiTab-root': {
                minHeight: 72,
                px: { xs: 2, sm: 3 },
                color: '#94a3b8',
                textTransform: 'none',
                fontSize: '0.9rem',
                fontWeight: 600,
                whiteSpace: 'nowrap',
              },
              '& .MuiTab-root.Mui-selected': { color: '#fbbf24 !important' },
              '& .MuiTabs-scrollButtons': { color: '#cbd5e1' },
            }}
          >
            <Tab icon={<ShieldAlert className="mb-1 h-5 w-5" />} label="Pending Tender Approvals" />
            <Tab icon={<Globe className="mb-1 h-5 w-5" />} label="Global Project Overview" />
          </Tabs>
        </Paper>

        <Box className="relative min-h-0 w-full">
          <AnimatePresence mode="wait" initial={false}>

            {/* 1. PENDING TENDER APPROVALS (PO packages sent by Sales) */}
            {activeTab === 0 && (
              <motion.div key="approvals" variants={tabVariants} initial="hidden" animate="visible" exit="exit" className="relative w-full">
                <Paper className="!rounded-2xl !border !border-slate-800/90 !bg-slate-900/85 !p-4 shadow-[0_24px_80px_-45px_rgba(0,0,0,0.95)] sm:!p-6 lg:!p-8">
                  <div className="flex flex-col gap-3 mb-6 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h2 className="text-xl font-bold text-white">Pending Tender Approvals</h2>
                      <p className="text-xs text-zinc-400 mt-1">
                        Review the winning PO and tender documents submitted by Sales before project initiation.
                      </p>
                    </div>
                    <Chip label={`${pendingApprovals.length} Awaiting`} size="small" className="!bg-amber-500/10 !text-amber-400 !border !border-amber-500/20" />
                  </div>

                  {loading ? (
                    <div className="flex justify-center py-12"><CircularProgress size={30} sx={{ color: '#f59e0b' }} /></div>
                  ) : (
                    <div className="space-y-6">
                      {pendingApprovals.map((tender) => (
                        <div key={tender._id} className="p-4 sm:p-6 rounded-xl border border-slate-700/70 bg-slate-950/55 transition-all">
                          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                            <div className="flex-1">
                              <div className="flex flex-wrap items-center gap-3 mb-2">
                                <span className="font-mono text-sm font-bold text-amber-400">{tender.code}</span>
                                <Chip label={tender.category} size="small" className="!bg-zinc-800 !text-zinc-300" />
                                {tender.client?.name && (
                                  <span className="text-xs text-slate-400">{tender.client.name}</span>
                                )}
                              </div>
                              <h3 className="text-lg font-semibold text-white">{tender.title}</h3>

                              <DocumentList title="1. Sales Bidding Docs" docs={tender.tenderDocs} />
                              <DocumentList title="3. Winning Purchase Orders (PO)" docs={tender.poDocs} />
                            </div>

                            <div className="flex flex-col gap-3 w-full shrink-0 md:w-[200px]">
                              <Button
                                onClick={() => handleAction(tender._id, 'reject')}
                                disabled={isUploading}
                                variant="outlined"
                                className="!text-rose-400 !border-rose-500/50 hover:!bg-rose-500/10 w-full"
                              >
                                <XCircle className="w-4 h-4 mr-2" /> Reject
                              </Button>
                              <Button
                                onClick={() => handleAction(tender._id, 'approve')}
                                disabled={isUploading}
                                variant="contained"
                                className="!bg-emerald-500 hover:!bg-emerald-600 !text-zinc-900 !font-bold w-full"
                              >
                                <CheckCircle2 className="w-4 h-4 mr-2" /> Approve
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}
                      {pendingApprovals.length === 0 && (
                        <div className="text-center py-12 text-zinc-500">
                          No tenders currently awaiting CEO approval.
                        </div>
                      )}
                    </div>
                  )}
                </Paper>
              </motion.div>
            )}

            {/* 2. GLOBAL PROJECT OVERVIEW (Active Projects) */}
            {activeTab === 1 && (
              <motion.div key="overview" variants={tabVariants} initial="hidden" animate="visible" exit="exit" className="relative w-full">
                <Paper className="!rounded-2xl !border !border-slate-800/90 !bg-slate-900/85 !p-4 shadow-[0_24px_80px_-45px_rgba(0,0,0,0.95)] sm:!p-6 lg:!p-8">
                  <div className="flex flex-col gap-3 mb-6 sm:flex-row sm:items-center sm:justify-between">
                    <h2 className="text-xl font-bold text-white">Active Sanctioned Pipelines</h2>
                    <Chip label={`${projects.length} Total`} size="small" className="!bg-emerald-500/10 !text-emerald-500 !border !border-emerald-500/20" />
                  </div>

                  {loading ? (
                    <div className="flex justify-center py-12"><CircularProgress size={30} sx={{ color: '#10b981' }} /></div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {projects.map((proj) => (
                        <div key={proj._id} className="p-4 sm:p-6 rounded-xl border border-zinc-700 bg-gradient-to-br from-slate-900 to-slate-950 border-slate-700/70">
                          <div className="flex justify-between items-start mb-4">
                            <div>
                              <h3 className="text-lg font-bold text-white truncate max-w-[250px]" title={proj.projectName}>{proj.projectName}</h3>
                              <span className="font-mono text-xs text-amber-400">{proj.projectCode}</span>
                            </div>
                            <Chip label={proj.status || "ACTIVE"} size="small" className="!bg-emerald-500/20 !text-emerald-400 !border !border-emerald-500/30" />
                          </div>

                          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
                            <Button
                              onClick={() => setTelemetryProject(proj)}
                              className="flex-1 !border !border-slate-700 !bg-slate-800 hover:!bg-slate-700 !text-slate-200"
                            >
                              View Full Telemetry <ArrowRightCircle className="w-4 h-4 ml-2" />
                            </Button>
                            <Button
                              onClick={() => handleCancelProject(proj)}
                              disabled={Boolean(cancellingProjectId)}
                              variant="outlined"
                              className="!border-rose-500/50 !text-rose-300 hover:!bg-rose-500/10"
                            >
                              {cancellingProjectId === proj._id ? <CircularProgress size={16} /> : <XCircle className="mr-2 h-4 w-4" />}
                              Cancel Project
                            </Button>
                          </div>
                        </div>
                      ))}
                      {projects.length === 0 && <div className="col-span-1 md:col-span-2 text-center py-12 text-zinc-500">No active projects found.</div>}
                    </div>
                  )}
                </Paper>
              </motion.div>
            )}
          </AnimatePresence>
        </Box>
      </div>

      {/* --- TELEMETRY MODAL --- */}
      <ProjectTelemetryModal
        key={telemetryProject?._id || 'telemetry'}
        project={telemetryProject}
        tender={activeTenderData}
        isUploading={isUploading}
        onClose={() => setTelemetryProject(null)}
        onUpload={handleProjectFileUpload}
        onViewFile={handleViewFile}
        onDownloadFile={handleDownloadFile}
      />
      </div>
    </div>
  );
}
