import { useCallback, useEffect, useMemo, useState } from "react";

import salesApi from "../services/salesApi";

const asList = (result) => {
  if (result?.status !== "fulfilled") return [];

  const data = result.value?.data;
  return Array.isArray(data) ? data : data?.data || [];
};

export default function useSalesWorkspace() {
  const [tenders, setTenders] = useState([]);
  const [clients, setClients] = useState([]);
  const [projects, setProjects] = useState([]);

  const [tendersLoading, setTendersLoading] = useState(true);
  const [clientsLoading, setClientsLoading] = useState(true);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const [activeTenderId, setActiveTenderId] = useState(null);
  const [activeProjectCode, setActiveProjectCode] = useState(null);
  const [busyKey, setBusyKey] = useState(null);

  const [poFileSelections, setPoFileSelections] = useState({});
  const [projectDocSelections, setProjectDocSelections] = useState({});

  const [lostBidTender, setLostBidTender] = useState(null);
  const [lostBidError, setLostBidError] = useState("");

  // UI/test-only state for the Tender Directory workflow.
  const [negotiationByTender, setNegotiationByTender] = useState({});
  const [dealByTender, setDealByTender] = useState({});

  const fetchAll = useCallback(async () => {
    const [tenderResult, clientResult, projectResult] = await Promise.allSettled([
      salesApi.get("/tenders/getTenders"),
      salesApi.get("/clients/getAllClients"),
      salesApi.get("/projects"),
    ]);

    return { tenderResult, clientResult, projectResult };
  }, []);

  const applyResults = useCallback(
    ({ tenderResult, clientResult, projectResult }) => {
      if (tenderResult.status === "fulfilled") {
        setTenders(asList(tenderResult));
      } else {
        console.error(tenderResult.reason);
      }

      if (clientResult.status === "fulfilled") {
        setClients(asList(clientResult));
      } else {
        console.error(clientResult.reason);
      }

      if (projectResult.status === "fulfilled") {
        setProjects(asList(projectResult));
      } else {
        console.error(projectResult.reason);
      }

      setLoadError(
        tenderResult.status === "rejected" ||
          clientResult.status === "rejected" ||
          projectResult.status === "rejected",
      );
      setTendersLoading(false);
      setClientsLoading(false);
      setProjectsLoading(false);
    },
    [],
  );

  useEffect(() => {
    let active = true;

    fetchAll().then((results) => {
      if (active) applyResults(results);
    });

    return () => {
      active = false;
    };
  }, [fetchAll, applyResults]);

  const refresh = useCallback(async () => {
    setTendersLoading(true);
    setClientsLoading(true);
    setProjectsLoading(true);
    setLoadError(false);
    applyResults(await fetchAll());
  }, [applyResults, fetchAll]);

  const activeTender = useMemo(
    () => tenders.find((tender) => tender._id === activeTenderId) || null,
    [tenders, activeTenderId],
  );

  const activeProject = useMemo(
    () => projects.find((project) => project.projectCode === activeProjectCode) || null,
    [projects, activeProjectCode],
  );

  const isOverlayOpen = Boolean(activeTender || lostBidTender);

  useEffect(() => {
    if (!isOverlayOpen) return undefined;

    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;

      if (lostBidTender) {
        if (busyKey !== `reject-${lostBidTender._id}`) {
          setLostBidTender(null);
          setLostBidError("");
        }
        return;
      }

      setActiveTenderId(null);
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOverlayOpen, lostBidTender, busyKey]);

  const handleDownloadFile = useCallback(
    async (routePrefix, fileKey, originalName) => {
      try {
        const res = await salesApi.get(`/${routePrefix}/download-file`, {
          params: { fileKey, originalName },
        });

        const link = document.createElement("a");
        link.href = res.data.url;
        link.setAttribute("download", originalName);
        document.body.appendChild(link);
        link.click();
        link.parentNode.removeChild(link);
      } catch (error) {
        console.error("Failed to fetch secure download link", error);
      }
    },
    [],
  );

  const handleAddTenderFile = useCallback(async (event, tenderId) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    const formData = new FormData();
    Array.from(files).forEach((file) => formData.append("tenderDocs", file));

    setBusyKey(`tender-files-${tenderId}`);
    try {
      const res = await salesApi.post(`/tenders/${tenderId}/files`, formData);
      setTenders((previous) =>
        previous.map((tender) => (tender._id === tenderId ? res.data : tender)),
      );
    } catch (error) {
      console.error("Upload failed", error);
    } finally {
      setBusyKey(null);
      event.target.value = null;
    }
  }, []);

  const handleDeleteTenderFile = useCallback(async (tenderId, fileKey) => {
    try {
      const res = await salesApi.delete(`/tenders/${tenderId}/files`, {
        data: { fileKey },
      });
      setTenders((previous) =>
        previous.map((tender) => (tender._id === tenderId ? res.data : tender)),
      );
    } catch (error) {
      console.error("Delete failed", error);
    }
  }, []);

  const handlePoFileChange = useCallback((event, tenderId) => {
    const files = event.target.files;
    if (files) {
      setPoFileSelections((previous) => ({
        ...previous,
        [tenderId]: Array.from(files),
      }));
    }
  }, []);

  const handleSendToCEO = useCallback(
    async (tenderId) => {
      const files = poFileSelections[tenderId];
      if (!files || files.length === 0) {
        alert("Please upload at least one Purchase Order (PO) document.");
        return;
      }

      const formData = new FormData();
      files.forEach((file) => formData.append("poDocs", file));

      setBusyKey(`po-${tenderId}`);
      try {
        const res = await salesApi.post(`/tenders/${tenderId}/po-issued`, formData);
        setTenders((previous) =>
          previous.map((tender) =>
            tender._id === tenderId ? res.data.tender : tender,
          ),
        );

        setPoFileSelections((previous) => {
          const next = { ...previous };
          delete next[tenderId];
          return next;
        });
        setActiveTenderId(null);
      } catch (error) {
        console.error("Failed to send PO to CEO", error);
        alert("Failed to send PO to CEO. Check console.");
      } finally {
        setBusyKey(null);
      }
    },
    [poFileSelections],
  );

  const handleAcceptDeal = useCallback(async (tenderId) => {
    setBusyKey(`accept-${tenderId}`);
    try {
      const res = await salesApi.patch(`/tenders/${tenderId}/accept-deal`);
      const updated = res.data.tender || res.data;

      setTenders((previous) =>
        previous.map((tender) => (tender._id === tenderId ? updated : tender)),
      );
      setDealByTender((previous) => ({ ...previous, [tenderId]: "ACCEPTED" }));
      return updated;
    } catch (error) {
      console.error("Failed to accept deal", error);
      throw error;
    } finally {
      setBusyKey(null);
    }
  }, []);

  const handleProjectDocChange = useCallback((event, tenderId) => {
    const files = event.target.files;
    if (files) {
      setProjectDocSelections((previous) => ({
        ...previous,
        [tenderId]: Array.from(files),
      }));
    }
  }, []);

  const handleInitiateProject = useCallback(
    async (tenderId) => {
      const files = projectDocSelections[tenderId];
      if (!files || files.length === 0) {
        alert("Please upload at least one project initiation document.");
        return;
      }

      const formData = new FormData();
      files.forEach((file) => formData.append("projectDocs", file));

      setBusyKey(`convert-${tenderId}`);
      try {
        const res = await salesApi.post(`/tenders/${tenderId}/convert`, formData);
        setTenders((previous) =>
          previous.map((tender) =>
            tender._id === tenderId ? res.data.tender : tender,
          ),
        );
        setProjects((previous) => [
          res.data.project,
          ...previous.filter((project) => project._id !== res.data.project?._id),
        ]);
        setProjectDocSelections((previous) => {
          const next = { ...previous };
          delete next[tenderId];
          return next;
        });
        return res.data;
      } catch (error) {
        console.error("Failed to initiate project", error);
        alert(
          error.response?.data?.error || "Failed to initiate project. Check console.",
        );
        throw error;
      } finally {
        setBusyKey(null);
      }
    },
    [projectDocSelections],
  );

  const openLostBidModal = useCallback((tender) => {
    setLostBidError("");
    setLostBidTender(tender);
  }, []);

  const cancelLostBid = useCallback(() => {
    setLostBidTender(null);
    setLostBidError("");
  }, []);

  const confirmLostBid = useCallback(async () => {
    if (!lostBidTender) return;

    const tenderId = lostBidTender._id;

    setLostBidError("");
    setBusyKey(`reject-${tenderId}`);
    try {
      const res = await salesApi.patch(`/tenders/${tenderId}/reject`);
      const updated = res.data.tender || res.data;

      setTenders((previous) =>
        previous.map((tender) => (tender._id === tenderId ? updated : tender)),
      );
      setPoFileSelections((previous) => {
        const next = { ...previous };
        delete next[tenderId];
        return next;
      });
      setDealByTender((previous) => ({ ...previous, [tenderId]: "REJECTED" }));
      setLostBidTender(null);
      setActiveTenderId(null);
    } catch (error) {
      console.error("Failed to mark tender as lost", error);
      setLostBidError(
        error.response?.data?.error || "Could not mark this bid as lost. Please try again.",
      );
    } finally {
      setBusyKey(null);
    }
  }, [lostBidTender]);

  const markDealAccepted = useCallback((tenderId) => {
    setDealByTender((previous) => ({ ...previous, [tenderId]: "ACCEPTED" }));
  }, []);

  const markDealRejected = useCallback((tender) => {
    openLostBidModal(tender);
  }, [openLostBidModal]);

  const saveTenderEditsLocal = useCallback((tenderId, patch) => {
    setTenders((previous) =>
      previous.map((tender) =>
        tender._id === tenderId
          ? {
              ...tender,
              ...patch,
              client:
                typeof patch.client === "object"
                  ? patch.client
                  : tender.client,
            }
          : tender,
      ),
    );
  }, []);

  const saveNegotiation = useCallback((tenderId, entry) => {
    setNegotiationByTender((previous) => ({
      ...previous,
      [tenderId]: {
        ...(previous[tenderId] || {}),
        ...entry,
      },
    }));
  }, []);

  return {
    tenders,
    setTenders,
    clients,
    projects,
    setProjects,
    tendersLoading,
    clientsLoading,
    projectsLoading,
    loadError,
    isRefreshing: tendersLoading || clientsLoading || projectsLoading,
    activeTenderId,
    activeTender,
    activeProjectCode,
    activeProject,
    busyKey,
    poFileSelections,
    projectDocSelections,
    lostBidTender,
    lostBidError,
    negotiationByTender,
    dealByTender,
    setActiveTenderId,
    setActiveProjectCode,
    refresh,
    handleDownloadFile,
    handleAddTenderFile,
    handleDeleteTenderFile,
    handlePoFileChange,
    handleSendToCEO,
    handleAcceptDeal,
    handleProjectDocChange,
    handleInitiateProject,
    openLostBidModal,
    cancelLostBid,
    confirmLostBid,
    markDealAccepted,
    markDealRejected,
    saveTenderEditsLocal,
    saveNegotiation,
  };
}
