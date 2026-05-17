import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import {
  SidebarProvider, Sidebar, SidebarContent, SidebarGroup, SidebarGroupLabel,
  SidebarGroupContent, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarTrigger,
} from '@/components/ui/sidebar';
import { NavLink } from '@/components/NavLink';
import { Button } from '@/components/ui/button';
import {
  LayoutDashboard, BookOpen, ClipboardList, LogOut, FilePlus, ListChecks,
  FileCheck, Users, UserCog, BarChart3, GraduationCap, User, Shield, History,
} from 'lucide-react';

const studentNav = [
  { title: 'Dashboard', url: '/estudiante', icon: LayoutDashboard },
  { title: 'Mis Cursos', url: '/estudiante/cursos', icon: BookOpen },
  { title: 'Todas mis Tareas', url: '/estudiante/tareas', icon: ClipboardList },
  { title: 'Mis Asistencias', url: '/estudiante/asistencias', icon: History },
];

const teacherNav = [
  { title: 'Dashboard', url: '/docente', icon: LayoutDashboard },
  { title: 'Mis Cursos', url: '/docente/cursos', icon: BookOpen },
  { title: 'Gestión de Tareas', url: '/docente/tareas', icon: FilePlus },
  { title: 'Lista de Asistencia', url: '/docente/asistencia', icon: ListChecks },
  { title: 'Revisar Entregas', url: '/docente/entregas', icon: FileCheck },
  { title: 'Reportes', url: '/docente/reportes', icon: BarChart3 },
];

const adminNav = [
  { title: 'Dashboard', url: '/administrador', icon: LayoutDashboard },
  { title: 'Estudiantes', url: '/administrador/estudiantes', icon: GraduationCap },
  { title: 'Docentes', url: '/administrador/docentes', icon: UserCog },
  { title: 'Cursos y Matrículas', url: '/administrador/cursos', icon: Users },
  { title: 'Reportes', url: '/administrador/reportes', icon: BarChart3 },
];

const roleConfig = {
  estudiante: { nav: studentNav, label: 'Estudiante', icon: GraduationCap, gradient: 'from-blue-500 to-cyan-400' },
  docente: { nav: teacherNav, label: 'Docente', icon: User, gradient: 'from-purple-500 to-pink-400' },
  administrador: { nav: adminNav, label: 'Administrador', icon: Shield, gradient: 'from-amber-500 to-orange-400' },
};

const DashboardLayout = () => {
  const { role, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  if (!role) return null;
  const config = roleConfig[role];
  const RoleIcon = config.icon;

  const handleLogout = async () => {
    await signOut();
    navigate('/auth');
  };

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <Sidebar className="border-r-0">
          <div className="gradient-sidebar h-full flex flex-col">
            <div className="p-4 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg bg-gradient-to-br ${config.gradient}`}>
                  <RoleIcon className="h-5 w-5 text-white" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{profile?.nombre ?? '...'}</p>
                  <p className="text-xs text-white/60">{config.label}</p>
                </div>
              </div>
            </div>

            <SidebarContent className="flex-1 px-2 py-4">
              <SidebarGroup>
                <SidebarGroupLabel className="text-white/40 text-xs uppercase tracking-wider px-3 mb-2">
                  Menú Principal
                </SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {config.nav.map((item) => {
                      const isActive = location.pathname === item.url;
                      return (
                        <SidebarMenuItem key={item.title}>
                          <SidebarMenuButton asChild>
                            <NavLink to={item.url} end className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all text-sm ${
                              isActive ? 'bg-white/15 text-white font-medium' : 'text-white/70 hover:bg-white/10 hover:text-white'
                            }`} activeClassName="">
                              <item.icon className="h-4 w-4 shrink-0" />
                              <span>{item.title}</span>
                            </NavLink>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      );
                    })}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            </SidebarContent>

            <div className="p-4 border-t border-white/10">
              <Button variant="ghost" className="w-full justify-start gap-3 text-white/70 hover:text-white hover:bg-white/10" onClick={handleLogout}>
                <LogOut className="h-4 w-4" />
                Cerrar Sesión
              </Button>
            </div>
          </div>
        </Sidebar>

        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-14 border-b bg-card flex items-center px-4 gap-4 shrink-0">
            <SidebarTrigger />
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full bg-gradient-to-r ${config.gradient}`} />
              <span className="text-sm font-medium text-muted-foreground">Panel {config.label}</span>
            </div>
          </header>
          <main className="flex-1 overflow-auto p-6">
            <Outlet />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default DashboardLayout;
