import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BookOpen, ClipboardList, CheckCircle2, Award } from 'lucide-react';

const EstudianteDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({ cursos: 0, pendientes: 0, calificadas: 0, promedio: '—' });

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [{ count: cursos }, { data: tareas }, { data: entregas }] = await Promise.all([
        supabase.from('matriculas').select('id', { count: 'exact', head: true }).eq('estudiante_id', user.id),
        supabase.from('tareas').select('id'),
        supabase.from('entregas').select('estado, nota').eq('estudiante_id', user.id),
      ]);
      const totalTareas = tareas?.length ?? 0;
      const entregadas = entregas?.filter(e => e.estado !== 'pendiente').length ?? 0;
      const pendientes = totalTareas - entregadas;
      const calificadas = entregas?.filter(e => e.estado === 'calificada') ?? [];
      const promedio = calificadas.length
        ? (calificadas.reduce((s, e) => s + Number(e.nota ?? 0), 0) / calificadas.length).toFixed(1)
        : '—';
      setStats({ cursos: cursos ?? 0, pendientes: Math.max(0, pendientes), calificadas: calificadas.length, promedio });
    })();
  }, [user]);

  const cards = [
    { label: 'Cursos Inscritos', value: stats.cursos, icon: BookOpen, gradient: 'from-blue-500 to-cyan-400' },
    { label: 'Tareas Pendientes', value: stats.pendientes, icon: ClipboardList, gradient: 'from-amber-500 to-orange-400' },
    { label: 'Tareas Calificadas', value: stats.calificadas, icon: CheckCircle2, gradient: 'from-emerald-500 to-teal-400' },
    { label: 'Promedio General', value: stats.promedio, icon: Award, gradient: 'from-purple-500 to-pink-400' },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Panel del Estudiante</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map(c => (
          <Card key={c.label} className="border-0 shadow-md overflow-hidden">
            <div className={`h-1 bg-gradient-to-r ${c.gradient}`} />
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <c.icon className="h-4 w-4" />{c.label}
              </CardTitle>
            </CardHeader>
            <CardContent><p className="text-3xl font-bold">{c.value}</p></CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default EstudianteDashboard;
