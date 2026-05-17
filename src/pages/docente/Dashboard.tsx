import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BookOpen, ClipboardList, FileCheck, Users } from 'lucide-react';

const DocenteDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({ cursos: 0, tareas: 0, porRevisar: 0, estudiantes: 0 });

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: cursos } = await supabase.from('cursos').select('id').eq('docente_id', user.id);
      const cursoIds = (cursos ?? []).map(c => c.id);
      if (!cursoIds.length) { setStats({ cursos: 0, tareas: 0, porRevisar: 0, estudiantes: 0 }); return; }
      const [{ data: tareas }, { count: estCount }] = await Promise.all([
        supabase.from('tareas').select('id').in('curso_id', cursoIds),
        supabase.from('matriculas').select('estudiante_id', { count: 'exact', head: true }).in('curso_id', cursoIds),
      ]);
      const taskIds = (tareas ?? []).map(t => t.id);
      let porRevisar = 0;
      if (taskIds.length) {
        const { count } = await supabase.from('entregas').select('id', { count: 'exact', head: true }).in('tarea_id', taskIds).eq('estado', 'entregada');
        porRevisar = count ?? 0;
      }
      setStats({ cursos: cursos!.length, tareas: tareas?.length ?? 0, porRevisar, estudiantes: estCount ?? 0 });
    })();
  }, [user]);

  const cards = [
    { label: 'Mis Cursos', value: stats.cursos, icon: BookOpen, gradient: 'from-purple-500 to-pink-400' },
    { label: 'Tareas Creadas', value: stats.tareas, icon: ClipboardList, gradient: 'from-blue-500 to-cyan-400' },
    { label: 'Por Revisar', value: stats.porRevisar, icon: FileCheck, gradient: 'from-amber-500 to-orange-400' },
    { label: 'Total Estudiantes', value: stats.estudiantes, icon: Users, gradient: 'from-emerald-500 to-teal-400' },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Panel del Docente</h1>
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

export default DocenteDashboard;
