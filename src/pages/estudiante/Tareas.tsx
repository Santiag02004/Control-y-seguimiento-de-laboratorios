import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Clock, CheckCircle, Upload, FileText, Award } from 'lucide-react';
import { openFile } from '@/lib/storage';

interface TareaItem {
  id: string; titulo: string; fecha_limite: string;
  curso: { id: string; nombre: string; codigo: string } | null;
  entrega: { estado: string; nota: number | null; observaciones: string | null; archivo_url: string | null } | null;
  archivo_url: string | null;
}

const TodasTareas = () => {
  const { user } = useAuth();
  const [items, setItems] = useState<TareaItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: ts } = await supabase
        .from('tareas')
        .select('id, titulo, fecha_limite, archivo_url, curso:cursos(id, nombre, codigo)')
        .order('fecha_limite');
      const ids = (ts ?? []).map(t => t.id);
      let map = new Map<string, TareaItem['entrega']>();
      if (ids.length) {
        const { data: es } = await supabase.from('entregas').select('tarea_id, estado, nota, observaciones, archivo_url').eq('estudiante_id', user.id).in('tarea_id', ids);
        map = new Map((es ?? []).map(e => [e.tarea_id, { estado: e.estado, nota: e.nota, observaciones: e.observaciones, archivo_url: e.archivo_url }]));
      }
      setItems((ts ?? []).map(t => ({ id: t.id, titulo: t.titulo, fecha_limite: t.fecha_limite, archivo_url: t.archivo_url, curso: t.curso, entrega: map.get(t.id) ?? null })));
      setLoading(false);
    })();
  }, [user]);

  if (loading) return <p className="text-muted-foreground">Cargando…</p>;

  const badge = (estado: string | undefined) => {
    if (estado === 'calificada') return <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100"><Award className="h-3 w-3 mr-1" />Calificada</Badge>;
    if (estado === 'entregada') return <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100"><CheckCircle className="h-3 w-3 mr-1" />Entregada</Badge>;
    return <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100"><Clock className="h-3 w-3 mr-1" />Pendiente</Badge>;
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Todas mis Tareas</h1>
      {items.length === 0 ? (
        <Card className="border-0 shadow-md"><CardContent className="p-6 text-center text-muted-foreground">No hay tareas asignadas.</CardContent></Card>
      ) : (
        <div className="space-y-3">
          {items.map(t => (
            <Card key={t.id} className="border-0 shadow-md">
              <CardContent className="p-4">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <h3 className="font-semibold">{t.titulo}</h3>
                      {badge(t.entrega?.estado)}
                    </div>
                    <p className="text-xs text-muted-foreground">📚 {t.curso?.nombre} · 📅 {t.fecha_limite}</p>
                    {t.entrega?.estado === 'calificada' && (
                      <p className="text-xs mt-1 text-emerald-700">Nota: {t.entrega.nota} · {t.entrega.observaciones}</p>
                    )}
                  </div>
                  {t.archivo_url && (
                    <Button variant="outline" size="sm" onClick={() => openFile('tareas-pdf', t.archivo_url!)}>
                      <FileText className="h-3 w-3 mr-1" />Ver
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      <p className="text-xs text-muted-foreground mt-4 flex items-center gap-1"><Upload className="h-3 w-3" />Para entregar una tarea, ve a "Mis Cursos" → entra al curso.</p>
    </div>
  );
};

export default TodasTareas;
