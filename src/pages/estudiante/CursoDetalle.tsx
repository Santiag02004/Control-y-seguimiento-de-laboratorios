import { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Upload, FileText, Download, Clock, CheckCircle, Award } from 'lucide-react';
import { uploadFile, openFile } from '@/lib/storage';
import { toast } from 'sonner';

interface TareaConEntrega {
  id: string; titulo: string; descripcion: string | null; fecha_limite: string;
  archivo_url: string | null; archivo_nombre: string | null;
  entrega: { id: string; estado: string; nota: number | null; observaciones: string | null; archivo_url: string | null; archivo_nombre: string | null; fecha_entrega: string | null } | null;
}

const CursoDetalle = () => {
  const { cursoId } = useParams<{ cursoId: string }>();
  const { user } = useAuth();
  const [curso, setCurso] = useState<{ nombre: string; codigo: string } | null>(null);
  const [tareas, setTareas] = useState<TareaConEntrega[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const fileInputs = useRef<Record<string, HTMLInputElement | null>>({});

  const load = async () => {
    if (!cursoId || !user) return;
    const [{ data: c }, { data: ts }] = await Promise.all([
      supabase.from('cursos').select('nombre, codigo').eq('id', cursoId).maybeSingle(),
      supabase.from('tareas').select('id, titulo, descripcion, fecha_limite, archivo_url, archivo_nombre').eq('curso_id', cursoId).order('fecha_limite'),
    ]);
    setCurso(c);
    const taskIds = (ts ?? []).map(t => t.id);
    let entregasMap = new Map<string, TareaConEntrega['entrega']>();
    if (taskIds.length) {
      const { data: es } = await supabase.from('entregas').select('id, tarea_id, estado, nota, observaciones, archivo_url, archivo_nombre, fecha_entrega').eq('estudiante_id', user.id).in('tarea_id', taskIds);
      entregasMap = new Map((es ?? []).map(e => [e.tarea_id, { id: e.id, estado: e.estado, nota: e.nota, observaciones: e.observaciones, archivo_url: e.archivo_url, archivo_nombre: e.archivo_nombre, fecha_entrega: e.fecha_entrega }]));
    }
    setTareas((ts ?? []).map(t => ({ ...t, entrega: entregasMap.get(t.id) ?? null })));
    setLoading(false);
  };

  useEffect(() => { load(); }, [cursoId, user]);

  const handleUpload = async (tareaId: string, file: File) => {
    if (!user) return;
    setUploadingId(tareaId);
    try {
      const path = `${user.id}/${tareaId}/${Date.now()}_${file.name}`;
      await uploadFile('entregas-pdf', path, file);
      const { error } = await supabase.from('entregas').upsert({
        tarea_id: tareaId,
        estudiante_id: user.id,
        archivo_url: path,
        archivo_nombre: file.name,
        fecha_entrega: new Date().toISOString(),
        estado: 'entregada',
      }, { onConflict: 'tarea_id,estudiante_id' });
      if (error) throw error;
      toast.success('Tarea entregada');
      await load();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Error al subir';
      toast.error(msg);
    } finally {
      setUploadingId(null);
    }
  };

  if (loading) return <p className="text-muted-foreground">Cargando…</p>;

  const pendientes = tareas.filter(t => !t.entrega || t.entrega.estado === 'pendiente');
  const entregadas = tareas.filter(t => t.entrega && t.entrega.estado !== 'pendiente');

  const renderTarea = (t: TareaConEntrega) => (
    <Card key={t.id} className="border-0 shadow-md">
      <CardContent className="p-5">
        <div className="flex flex-col gap-3">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold">{t.titulo}</h3>
              {t.descripcion && <p className="text-sm text-muted-foreground mt-1">{t.descripcion}</p>}
              <p className="text-xs text-muted-foreground mt-1">📅 Límite: {t.fecha_limite}</p>
            </div>
            <div className="flex items-center gap-2">
              {t.archivo_url && (
                <Button variant="outline" size="sm" onClick={() => openFile('tareas-pdf', t.archivo_url!)}>
                  <FileText className="h-3.5 w-3.5 mr-1" />Ver tarea
                </Button>
              )}
            </div>
          </div>

          {t.entrega?.estado === 'calificada' ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3">
              <div className="flex items-center gap-2 mb-1">
                <Award className="h-4 w-4 text-emerald-600" />
                <span className="font-semibold text-emerald-700">Calificada — Nota: {t.entrega.nota}</span>
              </div>
              {t.entrega.observaciones && <p className="text-sm text-emerald-700/80">📝 {t.entrega.observaciones}</p>}
              {t.entrega.archivo_url && (
                <Button variant="link" size="sm" className="px-0 h-auto text-emerald-700" onClick={() => openFile('entregas-pdf', t.entrega!.archivo_url!)}>
                  <Download className="h-3 w-3 mr-1" />Tu entrega: {t.entrega.archivo_nombre}
                </Button>
              )}
            </div>
          ) : t.entrega?.estado === 'entregada' ? (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-blue-700">
                <CheckCircle className="h-4 w-4" />
                <span className="text-sm font-medium">Entregada — esperando calificación</span>
              </div>
              {t.entrega.archivo_url && (
                <Button variant="ghost" size="sm" className="text-blue-700" onClick={() => openFile('entregas-pdf', t.entrega!.archivo_url!)}>
                  <Download className="h-3 w-3 mr-1" />{t.entrega.archivo_nombre}
                </Button>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="secondary" className="bg-amber-100 text-amber-700 hover:bg-amber-100">
                <Clock className="h-3 w-3 mr-1" />Pendiente
              </Badge>
              <input
                ref={el => (fileInputs.current[t.id] = el)}
                type="file"
                className="hidden"
                onChange={e => { const f = e.target.files?.[0]; if (f) handleUpload(t.id, f); }}
              />
              <Button size="sm" className="gradient-primary text-white" disabled={uploadingId === t.id} onClick={() => fileInputs.current[t.id]?.click()}>
                <Upload className="h-3.5 w-3.5 mr-1" />
                {uploadingId === t.id ? 'Subiendo…' : 'Entregar (subir archivo)'}
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div>
      <Link to="/estudiante/cursos" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-4">
        <ArrowLeft className="h-4 w-4 mr-1" />Volver a Mis Cursos
      </Link>
      <h1 className="text-2xl font-bold mb-1">{curso?.nombre}</h1>
      <p className="text-muted-foreground mb-6">{curso?.codigo}</p>

      <Card className="border-0 shadow-md mb-6">
        <CardHeader><CardTitle className="text-base">📌 Tareas pendientes ({pendientes.length})</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {pendientes.length === 0 ? <p className="text-sm text-muted-foreground">No tienes tareas pendientes.</p> : pendientes.map(renderTarea)}
        </CardContent>
      </Card>

      <Card className="border-0 shadow-md">
        <CardHeader><CardTitle className="text-base">✅ Tareas entregadas ({entregadas.length})</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {entregadas.length === 0 ? <p className="text-sm text-muted-foreground">Aún no has entregado tareas.</p> : entregadas.map(renderTarea)}
        </CardContent>
      </Card>
    </div>
  );
};

export default CursoDetalle;
