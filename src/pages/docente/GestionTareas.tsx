import { useEffect, useState, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, FileText, Calendar, Eye } from 'lucide-react';
import { uploadFile, openFile } from '@/lib/storage';
import { toast } from 'sonner';

interface Curso { id: string; nombre: string; codigo: string }
interface Tarea { id: string; titulo: string; descripcion: string | null; fecha_limite: string; archivo_url: string | null; archivo_nombre: string | null; curso_id: string }

const GestionTareas = () => {
  const { user } = useAuth();
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [cursoId, setCursoId] = useState<string>('');
  const [tareas, setTareas] = useState<Tarea[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [titulo, setTitulo] = useState('');
  const [desc, setDesc] = useState('');
  const [fecha, setFecha] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase.from('cursos').select('id, nombre, codigo').eq('docente_id', user.id);
      setCursos(data ?? []);
      if (data?.length) setCursoId(data[0].id);
    })();
  }, [user]);

  const loadTareas = async () => {
    if (!cursoId) return;
    const { data } = await supabase.from('tareas').select('*').eq('curso_id', cursoId).order('fecha_limite', { ascending: false });
    setTareas(data ?? []);
  };

  useEffect(() => { loadTareas(); }, [cursoId]);

  const crear = async () => {
    if (!user || !cursoId || !titulo || !fecha) return toast.error('Complete los campos requeridos');
    setBusy(true);
    try {
      let archivo_url: string | null = null;
      let archivo_nombre: string | null = null;
      if (file) {
        const path = `${cursoId}/${Date.now()}_${file.name}`;
        await uploadFile('tareas-pdf', path, file);
        archivo_url = path;
        archivo_nombre = file.name;
      }
      const { error } = await supabase.from('tareas').insert({ curso_id: cursoId, titulo, descripcion: desc || null, fecha_limite: fecha, archivo_url, archivo_nombre, created_by: user.id });
      if (error) throw error;
      toast.success('Tarea creada');
      setTitulo(''); setDesc(''); setFecha(''); setFile(null); setShowForm(false);
      if (fileRef.current) fileRef.current.value = '';
      await loadTareas();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Error');
    } finally { setBusy(false); }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
        <h1 className="text-2xl font-bold">Gestión de Tareas</h1>
        <div className="flex gap-2">
          <Select value={cursoId} onValueChange={setCursoId}>
            <SelectTrigger className="w-[260px]"><SelectValue placeholder="Selecciona curso" /></SelectTrigger>
            <SelectContent>{cursos.map(c => <SelectItem key={c.id} value={c.id}>{c.nombre}</SelectItem>)}</SelectContent>
          </Select>
          <Button onClick={() => setShowForm(s => !s)} className="gradient-primary text-white" disabled={!cursoId}><Plus className="h-4 w-4 mr-1" />Nueva Tarea</Button>
        </div>
      </div>

      {showForm && (
        <Card className="border-0 shadow-md mb-6">
          <CardHeader><CardTitle className="text-lg">Nueva tarea</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Título *</Label><Input value={titulo} onChange={e => setTitulo(e.target.value)} /></div>
              <div className="space-y-2"><Label>Fecha límite *</Label><Input type="date" value={fecha} onChange={e => setFecha(e.target.value)} /></div>
            </div>
            <div className="space-y-2"><Label>Descripción</Label><Textarea value={desc} onChange={e => setDesc(e.target.value)} /></div>
            <div className="space-y-2">
              <Label>Archivo adjunto (PDF, DOCX, ZIP, etc.)</Label>
              <Input ref={fileRef} type="file" onChange={e => setFile(e.target.files?.[0] ?? null)} />
              {file && <p className="text-xs text-muted-foreground">{file.name}</p>}
            </div>
            <div className="flex gap-2">
              <Button onClick={crear} className="gradient-primary text-white" disabled={busy}>{busy ? 'Creando…' : 'Crear tarea'}</Button>
              <Button variant="outline" onClick={() => setShowForm(false)}>Cancelar</Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="space-y-3">
        {tareas.length === 0 ? <p className="text-muted-foreground text-sm">No hay tareas en este curso.</p> :
          tareas.map(t => (
            <Card key={t.id} className="border-0 shadow-md">
              <CardContent className="p-5">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <h3 className="font-semibold">{t.titulo}</h3>
                      {t.archivo_url && <Badge variant="outline" className="text-purple-600 border-purple-300"><FileText className="h-3 w-3 mr-1" />{t.archivo_nombre}</Badge>}
                    </div>
                    {t.descripcion && <p className="text-sm text-muted-foreground">{t.descripcion}</p>}
                    <p className="text-xs text-muted-foreground mt-1"><Calendar className="h-3 w-3 inline mr-1" />Límite: {t.fecha_limite}</p>
                  </div>
                  {t.archivo_url && (
                    <Button variant="outline" size="sm" onClick={() => openFile('tareas-pdf', t.archivo_url!)}>
                      <Eye className="h-4 w-4 mr-1" />Ver archivo
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
      </div>
    </div>
  );
};

export default GestionTareas;
