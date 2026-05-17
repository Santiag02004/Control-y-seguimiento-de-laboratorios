import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { FileDown, Download, BarChart3 } from 'lucide-react';
import { generarReportePDF } from '@/lib/pdfReport';
import { openFile } from '@/lib/storage';
import { toast } from 'sonner';

interface Curso { id: string; nombre: string; codigo: string }
interface ReporteHist { id: string; archivo_url: string; archivo_nombre: string; created_at: string }

const Reportes = () => {
  const { user, profile } = useAuth();
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [cursoId, setCursoId] = useState('');
  const [busy, setBusy] = useState(false);
  const [historial, setHistorial] = useState<ReporteHist[]>([]);

  useEffect(() => {
    if (!user) return;
    supabase.from('cursos').select('id, nombre, codigo').eq('docente_id', user.id).then(({ data }) => {
      setCursos(data ?? []);
      if (data?.length) setCursoId(data[0].id);
    });
  }, [user]);

  const loadHist = async () => {
    if (!cursoId) return;
    const { data } = await supabase.from('reportes').select('id, archivo_url, archivo_nombre, created_at').eq('curso_id', cursoId).order('created_at', { ascending: false });
    setHistorial(data ?? []);
  };
  useEffect(() => { loadHist(); }, [cursoId]);

  const generar = async () => {
    if (!user || !cursoId || !profile) return;
    setBusy(true);
    try {
      const curso = cursos.find(c => c.id === cursoId)!;

      // Estudiantes matriculados
      const { data: ms } = await supabase.from('matriculas').select('estudiante:profiles(id, nombre, codigo)').eq('curso_id', cursoId);
      const estudiantes = (ms ?? []).map(m => m.estudiante).filter(Boolean) as { id: string; nombre: string; codigo: string | null }[];

      // Tareas y entregas
      const { data: tareas } = await supabase.from('tareas').select('id').eq('curso_id', cursoId);
      const taskIds = (tareas ?? []).map(t => t.id);
      const totalTareas = taskIds.length;
      const { data: entregas } = taskIds.length
        ? await supabase.from('entregas').select('estudiante_id, estado, nota').in('tarea_id', taskIds)
        : { data: [] as { estudiante_id: string; estado: string; nota: number | null }[] };

      // Asistencias
      const { data: sesiones } = await supabase.from('sesiones_clase').select('id').eq('curso_id', cursoId);
      const sesionIds = (sesiones ?? []).map(s => s.id);
      const totalSesiones = sesionIds.length;
      const { data: asis } = sesionIds.length
        ? await supabase.from('asistencias').select('estudiante_id, estado').in('sesion_id', sesionIds)
        : { data: [] as { estudiante_id: string; estado: string }[] };

      const rendimiento = estudiantes.map(e => {
        const ents = (entregas ?? []).filter(x => x.estudiante_id === e.id);
        const calif = ents.filter(x => x.estado === 'calificada' && x.nota != null);
        const promedio = calif.length ? (calif.reduce((s, x) => s + Number(x.nota), 0) / calif.length).toFixed(1) : '—';
        const presentes = (asis ?? []).filter(x => x.estudiante_id === e.id && x.estado === 'presente').length;
        const asistencia = totalSesiones ? `${presentes}/${totalSesiones} (${Math.round(100*presentes/totalSesiones)}%)` : '—';
        return { estudiante: e.nombre, codigo: e.codigo ?? '—', entregadas: ents.filter(x => x.estado !== 'pendiente').length, total: totalTareas, promedio, asistencia };
      });

      // Máquinas: estado en la última sesión registrada para cada una
      const { data: maqs } = await supabase.from('maquinas').select('id, codigo').eq('curso_id', cursoId).order('codigo');
      const maquinas = await Promise.all((maqs ?? []).map(async m => {
        const { data: ult } = await supabase
          .from('estado_maquinas_sesion')
          .select('estado, observaciones, sesion:sesiones_clase(fecha)')
          .eq('maquina_id', m.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();
        return {
          codigo: m.codigo,
          estado: ult?.estado ?? 'sin registro',
          ultimaSesion: ult?.sesion?.fecha ?? '—',
          observaciones: ult?.observaciones ?? '',
        };
      }));

      const { blob, filename } = generarReportePDF({
        cursoNombre: curso.nombre,
        cursoCodigo: curso.codigo,
        docenteNombre: profile.nombre,
        fechaGeneracion: new Date().toLocaleString('es-PE'),
        rendimiento,
        maquinas,
      });

      const path = `${user.id}/${cursoId}/${filename}`;
      const { error: upErr } = await supabase.storage.from('reportes-pdf').upload(path, blob, { contentType: 'application/pdf', upsert: true });
      if (upErr) throw upErr;
      const { error: insErr } = await supabase.from('reportes').insert({ curso_id: cursoId, generado_por: user.id, archivo_url: path, archivo_nombre: filename });
      if (insErr) throw insErr;

      // Trigger client download
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = filename; a.click();
      URL.revokeObjectURL(url);

      toast.success('Reporte generado y guardado');
      await loadHist();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Error');
    } finally { setBusy(false); }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Reportes por Curso</h1>
      <Card className="border-0 shadow-md mb-6">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2"><BarChart3 className="h-4 w-4" />Generar nuevo reporte</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Select value={cursoId} onValueChange={setCursoId}>
            <SelectTrigger className="w-full md:w-[320px]"><SelectValue placeholder="Curso" /></SelectTrigger>
            <SelectContent>{cursos.map(c => <SelectItem key={c.id} value={c.id}>{c.nombre}</SelectItem>)}</SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">El reporte incluye rendimiento de cada estudiante (entregas, promedio, asistencia) y el estado de las máquinas en la última sesión registrada.</p>
          <Button onClick={generar} disabled={busy || !cursoId} className="gradient-primary text-white">
            <FileDown className="h-4 w-4 mr-1" />{busy ? 'Generando…' : 'Generar y descargar PDF'}
          </Button>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-md">
        <CardHeader><CardTitle className="text-base">Historial de reportes</CardTitle></CardHeader>
        <CardContent>
          {historial.length === 0 ? <p className="text-sm text-muted-foreground">Sin reportes generados aún.</p> : (
            <Table>
              <TableHeader><TableRow><TableHead>Archivo</TableHead><TableHead>Fecha</TableHead><TableHead className="text-right">Acción</TableHead></TableRow></TableHeader>
              <TableBody>
                {historial.map(h => (
                  <TableRow key={h.id}>
                    <TableCell className="font-mono text-xs">{h.archivo_nombre}</TableCell>
                    <TableCell className="text-sm">{new Date(h.created_at).toLocaleString('es-PE')}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" onClick={() => openFile('reportes-pdf', h.archivo_url)}>
                        <Download className="h-3 w-3 mr-1" />Descargar
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Reportes;
