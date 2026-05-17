import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BookOpen, ChevronRight } from 'lucide-react';

interface CursoRow {
  id: string; nombre: string; codigo: string; semestre: number; horario: string | null;
  docente: { nombre: string } | null;
  pendientes: number; entregadas: number;
}

const MisCursos = () => {
  const { user } = useAuth();
  const [cursos, setCursos] = useState<CursoRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from('matriculas')
        .select('curso:cursos(id, nombre, codigo, semestre, horario, docente:profiles!cursos_docente_id_fkey(nombre))')
        .eq('estudiante_id', user.id);

      const cursosRaw = (data ?? []).map(m => m.curso).filter(Boolean) as Array<{ id: string; nombre: string; codigo: string; semestre: number; horario: string | null; docente: { nombre: string } | null }>;

      const enriched = await Promise.all(cursosRaw.map(async (c) => {
        const { data: tareas } = await supabase.from('tareas').select('id').eq('curso_id', c.id);
        const taskIds = (tareas ?? []).map(t => t.id);
        let entregadas = 0;
        if (taskIds.length) {
          const { data: ent } = await supabase.from('entregas').select('estado').eq('estudiante_id', user.id).in('tarea_id', taskIds);
          entregadas = (ent ?? []).filter(e => e.estado !== 'pendiente').length;
        }
        return { ...c, pendientes: Math.max(0, (tareas?.length ?? 0) - entregadas), entregadas };
      }));

      setCursos(enriched);
      setLoading(false);
    })();
  }, [user]);

  if (loading) return <p className="text-muted-foreground">Cargando…</p>;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Mis Cursos</h1>
      {cursos.length === 0 ? (
        <Card className="border-0 shadow-md"><CardContent className="p-6 text-center text-muted-foreground">No estás matriculado en ningún curso.</CardContent></Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {cursos.map(c => (
            <Link key={c.id} to={`/estudiante/cursos/${c.id}`}>
              <Card className="border-0 shadow-md hover:shadow-xl transition-all hover:-translate-y-1 cursor-pointer h-full">
                <div className="h-2 gradient-primary" />
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base flex items-center gap-2">
                      <BookOpen className="h-4 w-4 text-primary" />{c.nombre}
                    </CardTitle>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <p className="text-xs text-muted-foreground">{c.codigo} · Semestre {c.semestre}°</p>
                  <p className="text-xs">👨‍🏫 {c.docente?.nombre ?? 'Sin asignar'}</p>
                  {c.horario && <p className="text-xs">📅 {c.horario}</p>}
                  <div className="flex gap-2 pt-2">
                    <Badge variant="secondary" className="bg-amber-100 text-amber-700 hover:bg-amber-100">{c.pendientes} pendientes</Badge>
                    <Badge variant="secondary" className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">{c.entregadas} entregadas</Badge>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default MisCursos;
