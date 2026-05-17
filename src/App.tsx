import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import Auth from "./pages/Auth";
import DashboardLayout from "./components/DashboardLayout";
import NotFound from "./pages/NotFound";

import EstudianteDashboard from "./pages/estudiante/Dashboard";
import MisCursosEst from "./pages/estudiante/MisCursos";
import CursoDetalle from "./pages/estudiante/CursoDetalle";
import TareasEst from "./pages/estudiante/Tareas";
import MisAsistencias from "./pages/estudiante/MisAsistencias";

import DocenteDashboard from "./pages/docente/Dashboard";
import MisCursosDoc from "./pages/docente/MisCursos";
import GestionTareas from "./pages/docente/GestionTareas";
import ListaAsistencia from "./pages/docente/ListaAsistencia";
import RevisarEntregas from "./pages/docente/RevisarEntregas";
import ReportesDoc from "./pages/docente/Reportes";

import AdminDashboard from "./pages/administrador/Dashboard";
import GestionEstudiantes from "./pages/administrador/GestionEstudiantes";
import GestionDocentes from "./pages/administrador/GestionDocentes";
import GestionCursos from "./pages/administrador/GestionCursos";
import ReportesAdmin from "./pages/administrador/Reportes";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Navigate to="/auth" replace />} />
            <Route path="/auth" element={<Auth />} />

            <Route path="/estudiante" element={<ProtectedRoute allow="estudiante"><DashboardLayout /></ProtectedRoute>}>
              <Route index element={<EstudianteDashboard />} />
              <Route path="cursos" element={<MisCursosEst />} />
              <Route path="cursos/:cursoId" element={<CursoDetalle />} />
              <Route path="tareas" element={<TareasEst />} />
              <Route path="asistencias" element={<MisAsistencias />} />
            </Route>

            <Route path="/docente" element={<ProtectedRoute allow="docente"><DashboardLayout /></ProtectedRoute>}>
              <Route index element={<DocenteDashboard />} />
              <Route path="cursos" element={<MisCursosDoc />} />
              <Route path="tareas" element={<GestionTareas />} />
              <Route path="asistencia" element={<ListaAsistencia />} />
              <Route path="entregas" element={<RevisarEntregas />} />
              <Route path="reportes" element={<ReportesDoc />} />
            </Route>

            <Route path="/administrador" element={<ProtectedRoute allow="administrador"><DashboardLayout /></ProtectedRoute>}>
              <Route index element={<AdminDashboard />} />
              <Route path="estudiantes" element={<GestionEstudiantes />} />
              <Route path="docentes" element={<GestionDocentes />} />
              <Route path="usuarios" element={<Navigate to="/administrador/estudiantes" replace />} />
              <Route path="cursos" element={<GestionCursos />} />
              <Route path="reportes" element={<ReportesAdmin />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
