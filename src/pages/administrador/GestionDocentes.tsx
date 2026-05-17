import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { User as UserIcon, Pencil, Trash2, UserPlus, Eye, BookOpen } from 'lucide-react';
import { toast } from 'sonner';

interface Docente { id: string; nombre: string; email: string; codigo: string | null; }
interface Curso { id: string; nombre: string; codigo: string; docente_id: string | null; }

const empty = { nombre: '', email: '', codigo: '', password: '1234567Doc' };

const GestionDocentes = () => {
  const [list, setList] = useState<Docente[]>([]);
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [search, setSearch] = useState('');
  const [openCreate, setOpenCreate] = useState(false);
  const [openEdit, setOpenEdit] = useState<Docente | null>(null);
  const [openView, setOpenView] = useState<Docente | null>(null);
  const [openDelete, setOpenDelete] = useState<Docente | null>(null);
  const [openLabs, setOpenLabs] = useState<Docente | null>(null);
  const [labSel, setLabSel] = useState<Set<string>>(new Set());
  const [form, setForm] = useState({ ...empty });
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const { data: roles } = await supabase.from('user_roles').select('user_id').eq('role', 'docente');
    const ids = (roles ?? []).map(r => r.user_id);
    const { data: cs } = await supabase.from('cursos').select('id, nombre, codigo, docente_id').order('nombre');
    setCursos((cs ?? []) as Curso[]);
    if (!ids.length) return setList([]);
    const { data: profs } = await supabase.from('profiles').select('id, nombre, email, codigo').in('id', ids).order('nombre');
    setList((profs ?? []) as Docente[]);
  };
  useEffect(() => { load(); }, []);

  const cursosDe = (id: string) => cursos.filter(c => c.docente_id === id);

  const crear = async () => {
    if (!form.nombre || !form.email || !form.password) return toast.error('Complete nombre, email y contraseña');
    setBusy(true);
    const { error } = await supabase.auth.signUp({
      email: form.email, password: form.password,
      options: {
        emailRedirectTo: `${window.location.origin}/`,
        data: { nombre: form.nombre, role: 'docente', codigo: form.codigo },
      },
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success('Docente creado');
    setForm({ ...empty }); setOpenCreate(false);
    setTimeout(load, 800);
  };

  const editar = async () => {
    if (!openEdit) return;
    setBusy(true);
    const { error } = await supabase.from('profiles')
      .update({ nombre: form.nombre, codigo: form.codigo || null })
      .eq('id', openEdit.id);
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success('Docente actualizado');
    setOpenEdit(null); load();
  };

  const eliminar = async () => {
    if (!openDelete) return;
    setBusy(true);
    // Liberar cursos asignados a este docente
    await supabase.from('cursos').update({ docente_id: null }).eq('docente_id', openDelete.id);
    await supabase.from('user_roles').delete().eq('user_id', openDelete.id);
    const { error } = await supabase.from('profiles').delete().eq('id', openDelete.id);
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success('Docente eliminado');
    setOpenDelete(null); load();
  };

  const abrirLabs = (d: Docente) => {
    setOpenLabs(d);
    setLabSel(new Set(cursosDe(d.id).map(c => c.id)));
  };

  const guardarLabs = async () => {
    if (!openLabs) return;
    setBusy(true);
    // Quitar al docente de cursos que ya no están seleccionados
    const actuales = new Set(cursosDe(openLabs.id).map(c => c.id));
    const aQuitar = [...actuales].filter(id => !labSel.has(id));
    const aAgregar = [...labSel].filter(id => !actuales.has(id));
    if (aQuitar.length) await supabase.from('cursos').update({ docente_id: null }).in('id', aQuitar);
    if (aAgregar.length) await supabase.from('cursos').update({ docente_id: openLabs.id }).in('id', aAgregar);
    setBusy(false);
    toast.success('Asignación de laboratorios actualizada');
    setOpenLabs(null); load();
  };

  const toggleLab = (id: string) => {
    const next = new Set(labSel);
    next.has(id) ? next.delete(id) : next.add(id);
    setLabSel(next);
  };

  const filtered = list.filter(d =>
    [d.nombre, d.email, d.codigo].some(v => v?.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold flex items-center gap-2"><UserIcon className="h-6 w-6 text-primary" />Gestión de Docentes</h1>
        <Dialog open={openCreate} onOpenChange={(o) => { setOpenCreate(o); if (o) setForm({ ...empty }); }}>
          <DialogTrigger asChild>
            <Button className="gradient-primary text-white"><UserPlus className="h-4 w-4 mr-2" />Nuevo docente</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Crear docente</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div className="space-y-1.5"><Label>Nombre completo</Label><Input value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} /></div>
              <div className="space-y-1.5"><Label>Email</Label><Input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
              <div className="space-y-1.5"><Label>Código / Identificador</Label><Input value={form.codigo} onChange={e => setForm({ ...form, codigo: e.target.value })} /></div>
              <div className="space-y-1.5"><Label>Contraseña inicial</Label><Input value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} /></div>
            </div>
            <DialogFooter><Button onClick={crear} disabled={busy} className="gradient-primary text-white">{busy ? 'Creando…' : 'Crear'}</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="border-0 shadow-md">
        <CardHeader><CardTitle className="text-base">
          <Input placeholder="Buscar por nombre, email o código…" value={search} onChange={e => setSearch(e.target.value)} className="max-w-sm" />
        </CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>Nombre</TableHead><TableHead>Email</TableHead><TableHead>Código</TableHead><TableHead>Laboratorios</TableHead><TableHead className="text-right">Acciones</TableHead></TableRow></TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow><TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-8">No hay docentes registrados</TableCell></TableRow>
              ) : filtered.map(d => (
                <TableRow key={d.id}>
                  <TableCell className="font-medium">{d.nombre}</TableCell>
                  <TableCell className="text-sm">{d.email}</TableCell>
                  <TableCell className="text-sm font-mono">{d.codigo ?? '—'}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {cursosDe(d.id).length === 0
                        ? <span className="text-xs text-muted-foreground italic">Sin asignar</span>
                        : cursosDe(d.id).map(c => <Badge key={c.id} variant="secondary">{c.nombre}</Badge>)}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => setOpenView(d)}><Eye className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => abrirLabs(d)}><BookOpen className="h-4 w-4 text-purple-600" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => { setOpenEdit(d); setForm({ nombre: d.nombre, email: d.email, codigo: d.codigo ?? '', password: '' }); }}><Pencil className="h-4 w-4 text-blue-600" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => setOpenDelete(d)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Ver */}
      <Dialog open={!!openView} onOpenChange={(o) => !o && setOpenView(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Datos del docente</DialogTitle></DialogHeader>
          {openView && (
            <div className="space-y-2 text-sm">
              <p><span className="font-semibold">Nombre:</span> {openView.nombre}</p>
              <p><span className="font-semibold">Email:</span> {openView.email}</p>
              <p><span className="font-semibold">Código:</span> {openView.codigo ?? '—'}</p>
              <div>
                <span className="font-semibold">Laboratorios asignados:</span>
                <div className="flex flex-wrap gap-1 mt-2">
                  {cursosDe(openView.id).length === 0
                    ? <span className="italic text-muted-foreground">Ninguno</span>
                    : cursosDe(openView.id).map(c => <Badge key={c.id}>{c.nombre}</Badge>)}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Editar */}
      <Dialog open={!!openEdit} onOpenChange={(o) => !o && setOpenEdit(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Editar docente</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5"><Label>Nombre completo</Label><Input value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} /></div>
            <div className="space-y-1.5"><Label>Email (no editable)</Label><Input value={form.email} disabled /></div>
            <div className="space-y-1.5"><Label>Código</Label><Input value={form.codigo} onChange={e => setForm({ ...form, codigo: e.target.value })} /></div>
          </div>
          <DialogFooter><Button onClick={editar} disabled={busy} className="gradient-primary text-white">{busy ? 'Guardando…' : 'Guardar cambios'}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Asignar laboratorios */}
      <Dialog open={!!openLabs} onOpenChange={(o) => !o && setOpenLabs(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Asignar laboratorios a {openLabs?.nombre}</DialogTitle></DialogHeader>
          <div className="space-y-2 max-h-[400px] overflow-auto">
            {cursos.length === 0 && <p className="text-sm text-muted-foreground">No hay cursos creados. Crea cursos primero en "Cursos y Matrículas".</p>}
            {cursos.map(c => {
              const ocupadoPorOtro = c.docente_id && c.docente_id !== openLabs?.id;
              return (
                <label key={c.id} className={`flex items-center gap-3 p-2 rounded border ${ocupadoPorOtro ? 'opacity-60' : 'hover:bg-accent cursor-pointer'}`}>
                  <Checkbox checked={labSel.has(c.id)} onCheckedChange={() => !ocupadoPorOtro && toggleLab(c.id)} disabled={!!ocupadoPorOtro} />
                  <div className="flex-1">
                    <div className="font-medium text-sm">{c.nombre}</div>
                    <div className="text-xs text-muted-foreground">{c.codigo}{ocupadoPorOtro ? ' · Ya asignado a otro docente' : ''}</div>
                  </div>
                </label>
              );
            })}
          </div>
          <DialogFooter><Button onClick={guardarLabs} disabled={busy} className="gradient-primary text-white">{busy ? 'Guardando…' : 'Guardar asignación'}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Eliminar */}
      <AlertDialog open={!!openDelete} onOpenChange={(o) => !o && setOpenDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar docente?</AlertDialogTitle>
            <AlertDialogDescription>
              Esto borrará a <b>{openDelete?.nombre}</b>. Sus laboratorios asignados quedarán sin docente. Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={eliminar} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Eliminar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default GestionDocentes;
