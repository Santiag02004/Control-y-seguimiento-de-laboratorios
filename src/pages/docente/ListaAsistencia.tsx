import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Save, Cpu } from 'lucide-react';
import { toast } from 'sonner';

type EstadoAsis = 'presente' | 'tardanza' | 'ausente';
type EstadoMaq = 'operativa' | 'dañada' | 'mantenimiento';
interface Curso { id: string; nombre: string }
interface EstAsis { estudiante_id: string; nombre: string; estado: EstadoAsis }
interface MaqRow { maquina_id: string; codigo: string; estado: EstadoMaq; observaciones: string }

const ListaAsistencia = () => {
  const { user } = useAuth();
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [cursoId, setCursoId] = useState('');
  const [fecha, setFecha] = useState(new Date().toISOString().slice(0,10));
  const [asistencia, setAsistencia] = useState<EstAsis[]>([]);
  const [maquinas, setMaquinas] = useState<MaqRow[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase.from('cursos').select('id, nombre').eq('docente_id', user.id).then(({ data }) => {
      setCursos(data ?? []);
      if (data?.length) setCursoId(data[0].id);
    });
  }, [user]);

  useEffect(() => {
    if (!cursoId) return;
    (async () => {
      // students
      const { data: ms } = await supabase.from('matriculas').select('estudiante:profiles(id, nombre)').eq('curso_id', cursoId);
      const ests = (ms ?? []).map(m => m.estudiante).filter(Boolean) as { id: string; nombre: string }[];

      // existing session for that date
      const { data: sesion } = await supabase.from('sesiones_clase').select('id').eq('curso_id', cursoId).eq('fecha', fecha).maybeSingle();
      let asisMap = new Map<string, EstadoAsis>();
      let maqMap = new Map<string, { estado: EstadoMaq; observaciones: string }>();
      if (sesion) {
        const [{ data: asis }, { data: emaq }] = await Promise.all([
          supabase.from('asistencias').select('estudiante_id, estado').eq('sesion_id', sesion.id),
          supabase.from('estado_maquinas_sesion').select('maquina_id, estado, observaciones').eq('sesion_id', sesion.id),
        ]);
        asisMap = new Map((asis ?? []).map(a => [a.estudiante_id, a.estado as EstadoAsis]));
        maqMap = new Map((emaq ?? []).map(m => [m.maquina_id, { estado: m.estado as EstadoMaq, observaciones: m.observaciones ?? '' }]));
      }
      setAsistencia(ests.map(e => ({ estudiante_id: e.id, nombre: e.nombre, estado: asisMap.get(e.id) ?? 'presente' })));

      // machines
      const { data: maqs } = await supabase.from('maquinas').select('id, codigo').eq('curso_id', cursoId).order('codigo');
      setMaquinas((maqs ?? []).map(m => ({
        maquina_id: m.id, codigo: m.codigo,
        estado: maqMap.get(m.id)?.estado ?? 'operativa',
        observaciones: maqMap.get(m.id)?.observaciones ?? '',
      })));
    })();
  }, [cursoId, fecha]);

  const cycleAsis = (id: string) => {
    setAsistencia(prev => prev.map(a => a.estudiante_id !== id ? a : { ...a, estado: a.estado === 'presente' ? 'tardanza' : a.estado === 'tardanza' ? 'ausente' : 'presente' }));
  };

  const guardar = async () => {
    if (!user || !cursoId) return;
    setBusy(true);
    try {
      // upsert sesion
      const { data: sesion, error: sErr } = await supabase.from('sesiones_clase').upsert({ curso_id: cursoId, fecha, created_by: user.id }, { onConflict: 'curso_id,fecha' }).select('id').single();
      if (sErr) throw sErr;
      const sesionId = sesion.id;
      // upsert asistencias
      const { error: aErr } = await supabase.from('asistencias').upsert(asistencia.map(a => ({ sesion_id: sesionId, estudiante_id: a.estudiante_id, estado: a.estado })), { onConflict: 'sesion_id,estudiante_id' });
      if (aErr) throw aErr;
      // upsert máquinas
      const { error: mErr } = await supabase.from('estado_maquinas_sesion').upsert(maquinas.map(m => ({ sesion_id: sesionId, maquina_id: m.maquina_id, estado: m.estado, observaciones: m.observaciones || null })), { onConflict: 'sesion_id,maquina_id' });
      if (mErr) throw mErr;
      toast.success('Asistencia y estado de máquinas guardados');
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Error al guardar');
    } finally { setBusy(false); }
  };

  const colorAsis: Record<EstadoAsis,string> = { presente: 'bg-emerald-100 text-emerald-700', tardanza: 'bg-amber-100 text-amber-700', ausente: 'bg-rose-100 text-rose-700' };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Lista de Asistencia + Estado de Máquinas</h1>
      <Card className="border-0 shadow-md mb-6">
        <CardHeader>
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
            <CardTitle className="text-base">Sesión</CardTitle>
            <div className="flex gap-2 items-center flex-wrap">
              <Select value={cursoId} onValueChange={setCursoId}>
                <SelectTrigger className="w-[240px]"><SelectValue placeholder="Curso" /></SelectTrigger>
                <SelectContent>{cursos.map(c => <SelectItem key={c.id} value={c.id}>{c.nombre}</SelectItem>)}</SelectContent>
              </Select>
              <Input type="date" value={fecha} onChange={e => setFecha(e.target.value)} className="w-[160px]" />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <h3 className="text-sm font-semibold mb-2">Estudiantes</h3>
          <Table>
            <TableHeader><TableRow><TableHead>Estudiante</TableHead><TableHead className="text-center">Estado (clic para cambiar)</TableHead></TableRow></TableHeader>
            <TableBody>
              {asistencia.map(a => (
                <TableRow key={a.estudiante_id}>
                  <TableCell className="font-medium">{a.nombre}</TableCell>
                  <TableCell className="text-center">
                    <button onClick={() => cycleAsis(a.estudiante_id)} className={`px-3 py-1 rounded-full text-xs font-medium cursor-pointer ${colorAsis[a.estado]}`}>{a.estado}</button>
                  </TableCell>
                </TableRow>
              ))}
              {!asistencia.length && <TableRow><TableCell colSpan={2} className="text-center text-muted-foreground text-sm">Sin estudiantes matriculados</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-md mb-4">
        <CardHeader><CardTitle className="text-base flex items-center gap-2"><Cpu className="h-4 w-4" />Estado de máquinas en esta sesión</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>Máquina</TableHead><TableHead>Estado</TableHead><TableHead>Observaciones</TableHead></TableRow></TableHeader>
            <TableBody>
              {maquinas.map((m, idx) => (
                <TableRow key={m.maquina_id}>
                  <TableCell className="font-mono">{m.codigo}</TableCell>
                  <TableCell>
                    <Select value={m.estado} onValueChange={(v) => setMaquinas(prev => prev.map((x,i) => i === idx ? { ...x, estado: v as EstadoMaq } : x))}>
                      <SelectTrigger className="w-[160px] h-8"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="operativa">Operativa</SelectItem>
                        <SelectItem value="dañada">Dañada</SelectItem>
                        <SelectItem value="mantenimiento">Mantenimiento</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell><Input value={m.observaciones} onChange={e => setMaquinas(prev => prev.map((x,i) => i === idx ? { ...x, observaciones: e.target.value } : x))} placeholder="Opcional" className="h-8" /></TableCell>
                </TableRow>
              ))}
              {!maquinas.length && <TableRow><TableCell colSpan={3} className="text-center text-muted-foreground text-sm">Sin máquinas en este curso</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={guardar} className="gradient-primary text-white" disabled={busy || !cursoId}><Save className="h-4 w-4 mr-1" />{busy ? 'Guardando…' : 'Guardar sesión'}</Button>
      </div>
    </div>
  );
};

export default ListaAsistencia;
