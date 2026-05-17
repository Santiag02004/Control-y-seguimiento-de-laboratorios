import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';

interface Row { fecha: string; curso: string; estado: string }

const MisAsistencias = () => {
  const { user } = useAuth();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from('asistencias')
        .select('estado, sesion:sesiones_clase(fecha, curso:cursos(nombre))')
        .eq('estudiante_id', user.id)
        .order('created_at', { ascending: false });
      const list: Row[] = (data ?? []).map(a => ({
        fecha: a.sesion?.fecha ?? '',
        curso: a.sesion?.curso?.nombre ?? '',
        estado: a.estado,
      }));
      setRows(list);
      setLoading(false);
    })();
  }, [user]);

  const color = (e: string) => e === 'presente' ? 'bg-emerald-100 text-emerald-700' : e === 'tardanza' ? 'bg-amber-100 text-amber-700' : 'bg-rose-100 text-rose-700';

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Mis Asistencias</h1>
      <Card className="border-0 shadow-md">
        <CardHeader><CardTitle className="text-base">Historial</CardTitle></CardHeader>
        <CardContent>
          {loading ? <p className="text-sm text-muted-foreground">Cargando…</p> : rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">Aún no se han registrado asistencias.</p>
          ) : (
            <Table>
              <TableHeader><TableRow><TableHead>Fecha</TableHead><TableHead>Curso</TableHead><TableHead className="text-center">Estado</TableHead></TableRow></TableHeader>
              <TableBody>
                {rows.map((r, i) => (
                  <TableRow key={i}>
                    <TableCell>{r.fecha}</TableCell>
                    <TableCell>{r.curso}</TableCell>
                    <TableCell className="text-center">
                      <Badge className={color(r.estado)}>{r.estado}</Badge>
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

export default MisAsistencias;
