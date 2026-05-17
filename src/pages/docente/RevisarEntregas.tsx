import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CheckCircle, Clock, Download } from 'lucide-react';
import { openFile } from '@/lib/storage';
import { toast } from 'sonner';

interface Curso { id: string; nombre: string }
interface EntregaRow {
  id: string; estado: string; nota: number | null; observaciones: string | null;
  archivo_url: string | null; archivo_nombre: string | null; fecha_entrega: string | null;
  estudiante: { id: string; nombre: string; codigo: string | null } | null;
  tarea: { id: string; titulo: string } | null;
}

const RevisarEntregas = () => {
  const { user } = useAuth();
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [cursoId, setCursoId] = useState('');
  const [entregas, setEntregas] = useState<EntregaRow[]>([]);
  const [drafts, setDrafts] = useState<Record<string, { nota: string; obs: string }>>({});

  useEffect(() => {
    if (!user) return;
    supabase.from('cursos').select('id, nombre').eq('docente_id', user.id).then(({ data }) => {
      setCursos(data ?? []);
      if (data?.length) setCursoId(data[0].id);
    });
  }, [user]);

  const load = async () => {
    if (!cursoId) return;
    const { data: tareas } = await supabase.from('tareas').select('id').eq('curso_id', cursoId);
    const ids = (tareas ?? []).map(t => t.id);
    if (!ids.length) { setEntregas([]); return; }
    const { data } = await supabase.from('entregas')
      .select('id, estado, nota, observaciones, archivo_url, archivo_nombre, fecha_entrega, estudiante:profiles!entregas_estudiante_id_fkey(id, nombre, codigo), tarea:tareas(id, titulo)')
      .in('tarea_id', ids)
      .order('created_at', { ascending: false });
    const list = (data ?? []) as unknown as EntregaRow[];
    setEntregas(list);
    const d: Record<string, { nota: string; obs: string }> = {};
    list.forEach(e => { d[e.id] = { nota: e.nota?.toString() ?? '', obs: e.observaciones ?? '' }; });
    setDrafts(d);
  };

  useEffect(() => { load(); }, [cursoId]);

  const calificar = async (id: string) => {
    const d = drafts[id];
    if (!d?.nota) return toast.error('Ingrese una nota');
    const nota = Number(d.nota);
    if (Number.isNaN(nota) || nota < 0 || nota > 100) return toast.error('Nota inválida (0-100)');
    const { error } = await supabase.from('entregas').update({ nota, observaciones: d.obs || null, estado: 'calificada', calificada_at: new Date().toISOString() }).eq('id', id);
    if (error) return toast.error(error.message);
    toast.success('Entrega calificada');
    await load();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <h1 className="text-2xl font-bold">Revisar Entregas</h1>
        <Select value={cursoId} onValueChange={setCursoId}>
          <SelectTrigger className="w-[260px]"><SelectValue placeholder="Curso" /></SelectTrigger>
          <SelectContent>{cursos.map(c => <SelectItem key={c.id} value={c.id}>{c.nombre}</SelectItem>)}</SelectContent>
        </Select>
      </div>

      <div className="space-y-4">
        {entregas.length === 0 ? <p className="text-muted-foreground text-sm">Aún no hay entregas en este curso.</p> :
          entregas.map(e => (
            <Card key={e.id} className="border-0 shadow-md">
              <CardContent className="p-5">
                <div className="flex flex-col md:flex-row gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <h3 className="font-semibold">{e.estudiante?.nombre}</h3>
                      <span className="text-xs text-muted-foreground">{e.estudiante?.codigo}</span>
                      {e.estado === 'calificada' ? (
                        <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full inline-flex items-center gap-1"><CheckCircle className="h-3 w-3" />Calificada</span>
                      ) : (
                        <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full inline-flex items-center gap-1"><Clock className="h-3 w-3" />Por revisar</span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">📝 {e.tarea?.titulo}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">📅 Entregado: {e.fecha_entrega ? new Date(e.fecha_entrega).toLocaleString('es-PE') : '—'}</p>
                    {e.archivo_url && (
                      <Button variant="link" size="sm" className="px-0 h-auto mt-1" onClick={() => openFile('entregas-pdf', e.archivo_url!)}>
                        <Download className="h-3 w-3 mr-1" />Descargar: {e.archivo_nombre}
                      </Button>
                    )}
                  </div>
                  <div className="md:w-72 flex flex-col gap-2">
                    <Input type="number" placeholder="Nota (0-100)" min={0} max={100}
                      value={drafts[e.id]?.nota ?? ''}
                      onChange={ev => setDrafts(p => ({ ...p, [e.id]: { ...p[e.id], nota: ev.target.value } }))} />
                    <Textarea placeholder="Observaciones" className="h-16"
                      value={drafts[e.id]?.obs ?? ''}
                      onChange={ev => setDrafts(p => ({ ...p, [e.id]: { ...p[e.id], obs: ev.target.value } }))} />
                    <Button onClick={() => calificar(e.id)} className="gradient-primary text-white">
                      {e.estado === 'calificada' ? 'Actualizar nota' : 'Calificar'}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
      </div>
    </div>
  );
};

export default RevisarEntregas;
