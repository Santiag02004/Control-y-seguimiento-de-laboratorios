import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, GraduationCap, BookOpen, FileText } from 'lucide-react';

const AdminDashboard = () => {
  const [stats, setStats] = useState({ docentes: 0, estudiantes: 0, cursos: 0, tareas: 0 });

  useEffect(() => {
    (async () => {
      const [{ count: docentes }, { count: estudiantes }, { count: cursos }, { count: tareas }] = await Promise.all([
        supabase.from('user_roles').select('user_id', { count: 'exact', head: true }).eq('role', 'docente'),
        supabase.from('user_roles').select('user_id', { count: 'exact', head: true }).eq('role', 'estudiante'),
        supabase.from('cursos').select('id', { count: 'exact', head: true }),
        supabase.from('tareas').select('id', { count: 'exact', head: true }),
      ]);
      setStats({ docentes: docentes ?? 0, estudiantes: estudiantes ?? 0, cursos: cursos ?? 0, tareas: tareas ?? 0 });
    })();
  }, []);

  const cards = [
    { label: 'Docentes', value: stats.docentes, icon: Users, gradient: 'from-purple-500 to-pink-400' },
    { label: 'Estudiantes', value: stats.estudiantes, icon: GraduationCap, gradient: 'from-blue-500 to-cyan-400' },
    { label: 'Cursos', value: stats.cursos, icon: BookOpen, gradient: 'from-amber-500 to-orange-400' },
    { label: 'Tareas Activas', value: stats.tareas, icon: FileText, gradient: 'from-emerald-500 to-teal-400' },
  ];
  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Panel del Administrador</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map(c => (
          <Card key={c.label} className="border-0 shadow-md overflow-hidden">
            <div className={`h-1 bg-gradient-to-r ${c.gradient}`} />
            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2"><c.icon className="h-4 w-4" />{c.label}</CardTitle></CardHeader>
            <CardContent><p className="text-3xl font-bold">{c.value}</p></CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default AdminDashboard;
