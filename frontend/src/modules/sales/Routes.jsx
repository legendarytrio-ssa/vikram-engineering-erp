import { Routes, Route } from "react-router-dom";

import HomePage from "./pages/HomePage";
import AddTenderPage from "./pages/AddTenderPage";
import AllClientsForm from "./pages/AllClientsForm";
import ClientDirectory from "./pages/ClientDirectory";
import ClientDashboard from "./pages/ClientDashboard";
import ProjectDirectory from "./pages/ProjectDirectory";
import TenderDirectory from "./pages/TenderDirectory";

export default function SalesRoutes() {
  return (
    <Routes>
      <Route index element={<HomePage />} />
      <Route path="tenders" element={<TenderDirectory />} />
      <Route path="tenders/new" element={<AddTenderPage />} />
      <Route path="projects" element={<ProjectDirectory />} />
      <Route path="clients/new" element={<AllClientsForm />} />
      <Route path="clients" element={<ClientDirectory />} />
      <Route path="clients/:clientId" element={<ClientDashboard />} />
    </Routes>
  );
}