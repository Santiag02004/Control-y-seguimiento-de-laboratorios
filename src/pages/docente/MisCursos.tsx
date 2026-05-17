import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { BookOpen, Users } from 'lucide-react';

interface Curso { id: string; nombre: string; codigo: string; semestre: number; horario: string | null; estudiantes: { id: string; nombre: string; codigo: string | null; email: string }[] }

const MisCursos = () => {
  const { user } = useAuth();
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: cs } = await supabase.from('cursos').select('id, nombre, codigo, semestre, horario').eq('docente_id', user.id);
      const cursosFull: Curso[] = await Promise.all((cs ?? []).map(async (c) => {
        const { data: ms } = await supabase.from('matriculas').select('estudiante:profiles(id, nombre, codigo, email)').eq('curso_id', c.id);
        const estudiantes = (ms ?? []).map(m => m.estudiante).filter(Boolean) as Curso['estudiantes'];
        return { ...c, estudiantes };
      }));
      setCursos(cursosFull);
      setLoading(false);
    })();
  }, [user]);

  if (loading) return <p className="text-muted-foreground">Cargando…</p>;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Mis Cursos</h1>
      {cursos.length === 0 ? <p className="text-muted-foreground">No tienes cursos asignados.</p> : (
        <div className="space-y-6">
          {cursos.map(c => (
            <Card key={c.id} className="border-0 shadow-md">
              <CardHeader>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <CardTitle className="text-lg flex items-center gap-2"><BookOpen className="h-5 w-5 text-primary" />{c.nombre}</CardTitle>
                  <div className="flex gap-2">
                    {c.horario && <Badge variant="secondary">{c.horario}</Badge>}
                    <Badge variant="outline"><Users className="h-3 w-3 mr-1" />{c.estudiantes.length}</Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {c.estudiantes.length === 0 ? <p className="text-sm text-muted-foreground">Sin estudiantes matriculados.</p> : (
                  <Table>
                    <TableHeader><TableRow><TableHead>Código</TableHead><TableHead>Nombre</TableHead><TableHead>Email</TableHead></TableRow></TableHeader>
                    <TableBody>
                      {c.estudiantes.map(e => (
                        <TableRow key={e.id}>
                          <TableCell className="font-mono text-sm">{e.codigo ?? '—'}</TableCell>
                          <TableCell className="font-medium">{e.nombre}</TableCell>
                          <TableCell className="text-sm text-muted-foreground">{e.email}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default MisCursos;
