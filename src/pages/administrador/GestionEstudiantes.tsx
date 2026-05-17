import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { GraduationCap, Pencil, Trash2, UserPlus, Eye } from 'lucide-react';
import { toast } from 'sonner';

interface Estudiante { id: string; nombre: string; email: string; codigo: string | null; semestre: number | null; }

const empty = { nombre: '', email: '', codigo: '', semestre: '5', password: '1234567Edu' };

const GestionEstudiantes = () => {
  const [list, setList] = useState<Estudiante[]>([]);
  const [search, setSearch] = useState('');
  const [openCreate, setOpenCreate] = useState(false);
  const [openEdit, setOpenEdit] = useState<Estudiante | null>(null);
  const [openView, setOpenView] = useState<Estudiante | null>(null);
  const [openDelete, setOpenDelete] = useState<Estudiante | null>(null);
  const [form, setForm] = useState({ ...empty });
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const { data: roles } = await supabase.from('user_roles').select('user_id').eq('role', 'estudiante');
    const ids = (roles ?? []).map(r => r.user_id);
    if (!ids.length) return setList([]);
    const { data: profs } = await supabase.from('profiles').select('id, nombre, email, codigo, semestre').in('id', ids).order('nombre');
    setList((profs ?? []) as Estudiante[]);
  };
  useEffect(() => { load(); }, []);

  const crear = async () => {
    if (!form.nombre || !form.email || !form.password) return toast.error('Complete nombre, email y contraseña');
    setBusy(true);
    const { error } = await supabase.auth.signUp({
      email: form.email, password: form.password,
      options: {
        emailRedirectTo: `${window.location.origin}/`,
        data: { nombre: form.nombre, role: 'estudiante', codigo: form.codigo, semestre: form.semestre },
      },
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success('Estudiante creado');
    setForm({ ...empty }); setOpenCreate(false);
    setTimeout(load, 800);
  };

  const editar = async () => {
    if (!openEdit) return;
    setBusy(true);
    const { error } = await supabase.from('profiles')
      .update({ nombre: form.nombre, codigo: form.codigo || null, semestre: Number(form.semestre) || null })
      .eq('id', openEdit.id);
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success('Estudiante actualizado');
    setOpenEdit(null); load();
  };

  const eliminar = async () => {
    if (!openDelete) return;
    setBusy(true);
    // Borrar dependencias y luego el perfil + rol (la cuenta auth queda huérfana sin acceso)
    await supabase.from('matriculas').delete().eq('estudiante_id', openDelete.id);
    await supabase.from('asistencias').delete().eq('estudiante_id', openDelete.id);
    await supabase.from('entregas').delete().eq('estudiante_id', openDelete.id);
    await supabase.from('user_roles').delete().eq('user_id', openDelete.id);
    const { error } = await supabase.from('profiles').delete().eq('id', openDelete.id);
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success('Estudiante eliminado');
    setOpenDelete(null); load();
  };

  const filtered = list.filter(e =>
    [e.nombre, e.email, e.codigo].some(v => v?.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold flex items-center gap-2"><GraduationCap className="h-6 w-6 text-primary" />Gestión de Estudiantes</h1>
        <Dialog open={openCreate} onOpenChange={(o) => { setOpenCreate(o); if (o) setForm({ ...empty }); }}>
          <DialogTrigger asChild>
            <Button className="gradient-primary text-white"><UserPlus className="h-4 w-4 mr-2" />Nuevo estudiante</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Crear estudiante</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div className="space-y-1.5"><Label>Nombre completo</Label><Input value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} /></div>
              <div className="space-y-1.5"><Label>Email</Label><Input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
              <div className="space-y-1.5"><Label>Código universitario</Label><Input value={form.codigo} onChange={e => setForm({ ...form, codigo: e.target.value })} /></div>
              <div className="space-y-1.5"><Label>Semestre</Label><Input type="number" value={form.semestre} onChange={e => setForm({ ...form, semestre: e.target.value })} /></div>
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
            <TableHeader><TableRow><TableHead>Nombre</TableHead><TableHead>Email</TableHead><TableHead>Código</TableHead><TableHead>Semestre</TableHead><TableHead className="text-right">Acciones</TableHead></TableRow></TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow><TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-8">No hay estudiantes registrados</TableCell></TableRow>
              ) : filtered.map(e => (
                <TableRow key={e.id}>
                  <TableCell className="font-medium">{e.nombre}</TableCell>
                  <TableCell className="text-sm">{e.email}</TableCell>
                  <TableCell className="text-sm font-mono">{e.codigo ?? '—'}</TableCell>
                  <TableCell className="text-sm">{e.semestre ?? '—'}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => setOpenView(e)}><Eye className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => { setOpenEdit(e); setForm({ nombre: e.nombre, email: e.email, codigo: e.codigo ?? '', semestre: String(e.semestre ?? ''), password: '' }); }}><Pencil className="h-4 w-4 text-blue-600" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => setOpenDelete(e)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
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
          <DialogHeader><DialogTitle>Datos del estudiante</DialogTitle></DialogHeader>
          {openView && (
            <div className="space-y-2 text-sm">
              <p><span className="font-semibold">Nombre:</span> {openView.nombre}</p>
              <p><span className="font-semibold">Email:</span> {openView.email}</p>
              <p><span className="font-semibold">Código:</span> {openView.codigo ?? '—'}</p>
              <p><span className="font-semibold">Semestre:</span> {openView.semestre ?? '—'}</p>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Editar */}
      <Dialog open={!!openEdit} onOpenChange={(o) => !o && setOpenEdit(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Editar estudiante</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5"><Label>Nombre completo</Label><Input value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} /></div>
            <div className="space-y-1.5"><Label>Email (no editable)</Label><Input value={form.email} disabled /></div>
            <div className="space-y-1.5"><Label>Código</Label><Input value={form.codigo} onChange={e => setForm({ ...form, codigo: e.target.value })} /></div>
            <div className="space-y-1.5"><Label>Semestre</Label><Input type="number" value={form.semestre} onChange={e => setForm({ ...form, semestre: e.target.value })} /></div>
          </div>
          <DialogFooter><Button onClick={editar} disabled={busy} className="gradient-primary text-white">{busy ? 'Guardando…' : 'Guardar cambios'}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Eliminar */}
      <AlertDialog open={!!openDelete} onOpenChange={(o) => !o && setOpenDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar estudiante?</AlertDialogTitle>
            <AlertDialogDescription>
              Esto borrará a <b>{openDelete?.nombre}</b> junto con sus matrículas, asistencias y entregas. Esta acción no se puede deshacer.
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

export default GestionEstudiantes;
