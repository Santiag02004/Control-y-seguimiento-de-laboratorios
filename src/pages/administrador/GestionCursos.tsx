import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2, UserPlus2 } from 'lucide-react';
import { toast } from 'sonner';

interface Curso { id: string; nombre: string; codigo: string; semestre: number; horario: string | null; docente_id: string | null; docente?: { nombre: string } | null }
interface User { id: string; nombre: string; role: string }

const GestionCursos = () => {
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [docentes, setDocentes] = useState<User[]>([]);
  const [estudiantes, setEstudiantes] = useState<User[]>([]);
  const [matriculas, setMatriculas] = useState<Record<string, { id: string; nombre: string }[]>>({});

  const [nombre, setNombre] = useState(''); const [codigo, setCodigo] = useState('');
  const [semestre, setSemestre] = useState('5'); const [horario, setHorario] = useState('');
  const [docenteId, setDocenteId] = useState<string>('');

  const [matCurso, setMatCurso] = useState(''); const [matEst, setMatEst] = useState('');

  const load = async () => {
    const [{ data: cs }, { data: rs }, { data: profs }] = await Promise.all([
      supabase.from('cursos').select('*, docente:profiles!cursos_docente_id_fkey(nombre)').order('nombre'),
      supabase.from('user_roles').select('user_id, role'),
      supabase.from('profiles').select('id, nombre'),
    ]);
    const roleMap = new Map((rs ?? []).map(r => [r.user_id, r.role]));
    const users = (profs ?? []).map(p => ({ ...p, role: roleMap.get(p.id) ?? '—' }));
    setDocentes(users.filter(u => u.role === 'docente'));
    setEstudiantes(users.filter(u => u.role === 'estudiante'));
    setCursos((cs ?? []) as Curso[]);

    const map: Record<string, { id: string; nombre: string }[]> = {};
    for (const c of (cs ?? [])) {
      const { data: ms } = await supabase.from('matriculas').select('id, estudiante:profiles(id, nombre)').eq('curso_id', c.id);
      map[c.id] = (ms ?? []).map(m => ({ id: m.id, nombre: m.estudiante?.nombre ?? '—' }));
    }
    setMatriculas(map);
  };
  useEffect(() => { load(); }, []);

  const crearCurso = async () => {
    if (!nombre || !codigo || !semestre) return toast.error('Complete los campos');
    const { error } = await supabase.from('cursos').insert({ nombre, codigo, semestre: Number(semestre), horario: horario || null, docente_id: docenteId || null });
    if (error) return toast.error(error.message);
    toast.success('Curso creado');
    setNombre(''); setCodigo(''); setHorario(''); setDocenteId('');
    load();
  };

  const eliminarCurso = async (id: string) => {
    if (!confirm('¿Eliminar este curso? Se borrarán tareas, entregas y asistencias asociadas.')) return;
    const { error } = await supabase.from('cursos').delete().eq('id', id);
    if (error) return toast.error(error.message);
    toast.success('Curso eliminado');
    load();
  };

  const matricular = async () => {
    if (!matCurso || !matEst) return toast.error('Selecciona curso y estudiante');
    const { error } = await supabase.from('matriculas').insert({ curso_id: matCurso, estudiante_id: matEst });
    if (error) return toast.error(error.message);
    toast.success('Estudiante matriculado');
    setMatEst('');
    load();
  };

  const desmatricular = async (id: string) => {
    const { error } = await supabase.from('matriculas').delete().eq('id', id);
    if (error) return toast.error(error.message);
    load();
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Cursos y Matrículas</h1>

      <Card className="border-0 shadow-md mb-6">
        <CardHeader><CardTitle className="text-base flex items-center gap-2"><Plus className="h-4 w-4" />Crear curso</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label>Nombre</Label><Input value={nombre} onChange={e => setNombre(e.target.value)} /></div>
            <div className="space-y-1.5"><Label>Código</Label><Input value={codigo} onChange={e => setCodigo(e.target.value)} /></div>
            <div className="space-y-1.5"><Label>Semestre</Label><Input type="number" value={semestre} onChange={e => setSemestre(e.target.value)} /></div>
            <div className="space-y-1.5"><Label>Horario</Label><Input value={horario} onChange={e => setHorario(e.target.value)} placeholder="Lun-Mié 08:00-10:00" /></div>
            <div className="space-y-1.5 md:col-span-2">
              <Label>Docente asignado</Label>
              <Select value={docenteId} onValueChange={setDocenteId}>
                <SelectTrigger><SelectValue placeholder="Sin asignar" /></SelectTrigger>
                <SelectContent>{docentes.map(d => <SelectItem key={d.id} value={d.id}>{d.nombre}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <Button onClick={crearCurso} className="gradient-primary text-white">Crear curso</Button>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-md mb-6">
        <CardHeader><CardTitle className="text-base flex items-center gap-2"><UserPlus2 className="h-4 w-4" />Matricular estudiante</CardTitle></CardHeader>
        <CardContent className="flex gap-2 flex-wrap">
          <Select value={matCurso} onValueChange={setMatCurso}>
            <SelectTrigger className="w-[240px]"><SelectValue placeholder="Curso" /></SelectTrigger>
            <SelectContent>{cursos.map(c => <SelectItem key={c.id} value={c.id}>{c.nombre}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={matEst} onValueChange={setMatEst}>
            <SelectTrigger className="w-[240px]"><SelectValue placeholder="Estudiante" /></SelectTrigger>
            <SelectContent>{estudiantes.map(e => <SelectItem key={e.id} value={e.id}>{e.nombre}</SelectItem>)}</SelectContent>
          </Select>
          <Button onClick={matricular} className="gradient-primary text-white">Matricular</Button>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-md">
        <CardHeader><CardTitle className="text-base">Listado de cursos</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>Curso</TableHead><TableHead>Docente</TableHead><TableHead>Matrículas</TableHead><TableHead className="text-right">Acción</TableHead></TableRow></TableHeader>
            <TableBody>
              {cursos.map(c => (
                <TableRow key={c.id}>
                  <TableCell>
                    <div className="font-medium">{c.nombre}</div>
                    <div className="text-xs text-muted-foreground">{c.codigo} · {c.horario}</div>
                  </TableCell>
                  <TableCell>{c.docente?.nombre ?? <span className="text-muted-foreground italic">Sin asignar</span>}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {(matriculas[c.id] ?? []).map(m => (
                        <Badge key={m.id} variant="secondary" className="cursor-pointer" onClick={() => desmatricular(m.id)} title="Clic para desmatricular">
                          {m.nombre} ✕
                        </Badge>
                      ))}
                      {!matriculas[c.id]?.length && <span className="text-xs text-muted-foreground">Sin estudiantes</span>}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" onClick={() => eliminarCurso(c.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default GestionCursos;
