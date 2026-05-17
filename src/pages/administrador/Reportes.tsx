import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { ChartPie } from 'lucide-react';

interface Curso { id: string; nombre: string; codigo: string }

const COLORS_ASIST = ['hsl(142 76% 45%)', 'hsl(38 92% 55%)', 'hsl(0 84% 60%)'];
const COLORS_NOTAS = ['hsl(142 76% 45%)', 'hsl(217 91% 60%)', 'hsl(38 92% 55%)', 'hsl(0 84% 60%)'];
const COLORS_MAQ = ['hsl(142 76% 45%)', 'hsl(0 84% 60%)', 'hsl(38 92% 55%)'];

const ReportesAdmin = () => {
  const [asistencias, setAsistencias] = useState<{ name: string; value: number }[]>([]);
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [notasPorCurso, setNotasPorCurso] = useState<Record<string, { name: string; value: number }[]>>({});
  const [maqPorCurso, setMaqPorCurso] = useState<Record<string, { name: string; value: number }[]>>({});

  useEffect(() => {
    (async () => {
      // 1) Asistencias globales
      const { data: asis } = await supabase.from('asistencias').select('estado');
      const counts = { presente: 0, tardanza: 0, ausente: 0 } as Record<string, number>;
      (asis ?? []).forEach(a => { counts[a.estado] = (counts[a.estado] ?? 0) + 1; });
      setAsistencias([
        { name: 'Presente', value: counts.presente },
        { name: 'Tardanza', value: counts.tardanza },
        { name: 'Ausente', value: counts.ausente },
      ]);

      // 2) Cursos
      const { data: cs } = await supabase.from('cursos').select('id, nombre, codigo').order('nombre');
      setCursos(cs ?? []);

      // 3) Rendimiento por curso (notas de entregas calificadas)
      const { data: tareas } = await supabase.from('tareas').select('id, curso_id');
      const tareaCurso = new Map((tareas ?? []).map(t => [t.id, t.curso_id]));
      const { data: ent } = await supabase.from('entregas').select('tarea_id, nota').not('nota', 'is', null);
      const notasMap: Record<string, { excelente: number; bueno: number; regular: number; insuficiente: number }> = {};
      (ent ?? []).forEach(e => {
        const cid = tareaCurso.get(e.tarea_id);
        if (!cid) return;
        const n = Number(e.nota);
        notasMap[cid] = notasMap[cid] ?? { excelente: 0, bueno: 0, regular: 0, insuficiente: 0 };
        if (n >= 18) notasMap[cid].excelente++;
        else if (n >= 14) notasMap[cid].bueno++;
        else if (n >= 11) notasMap[cid].regular++;
        else notasMap[cid].insuficiente++;
      });
      const notasResult: Record<string, { name: string; value: number }[]> = {};
      Object.entries(notasMap).forEach(([cid, v]) => {
        notasResult[cid] = [
          { name: 'Excelente (18-20)', value: v.excelente },
          { name: 'Bueno (14-17)', value: v.bueno },
          { name: 'Regular (11-13)', value: v.regular },
          { name: 'Insuficiente (<11)', value: v.insuficiente },
        ];
      });
      setNotasPorCurso(notasResult);

      // 4) Estado máquinas por curso (último estado registrado por máquina)
      const { data: maquinas } = await supabase.from('maquinas').select('id, curso_id');
      const maqCurso = new Map((maquinas ?? []).map(m => [m.id, m.curso_id]));
      const { data: emaq } = await supabase
        .from('estado_maquinas_sesion')
        .select('maquina_id, estado, created_at')
        .order('created_at', { ascending: false });
      const seen = new Set<string>();
      const maqMap: Record<string, { operativa: number; dañada: number; mantenimiento: number }> = {};
      (emaq ?? []).forEach(r => {
        if (seen.has(r.maquina_id)) return;
        seen.add(r.maquina_id);
        const cid = maqCurso.get(r.maquina_id);
        if (!cid) return;
        maqMap[cid] = maqMap[cid] ?? { operativa: 0, dañada: 0, mantenimiento: 0 };
        maqMap[cid][r.estado as 'operativa' | 'dañada' | 'mantenimiento']++;
      });
      // Máquinas sin registro = operativas por defecto
      (maquinas ?? []).forEach(m => {
        if (!seen.has(m.id)) {
          maqMap[m.curso_id] = maqMap[m.curso_id] ?? { operativa: 0, dañada: 0, mantenimiento: 0 };
          maqMap[m.curso_id].operativa++;
        }
      });
      const maqResult: Record<string, { name: string; value: number }[]> = {};
      Object.entries(maqMap).forEach(([cid, v]) => {
        maqResult[cid] = [
          { name: 'Operativa', value: v.operativa },
          { name: 'Dañada', value: v.dañada },
          { name: 'Mantenimiento', value: v.mantenimiento },
        ];
      });
      setMaqPorCurso(maqResult);
    })();
  }, []);

  const Chart = ({ data, colors }: { data: { name: string; value: number }[]; colors: string[] }) => {
    const total = data.reduce((s, d) => s + d.value, 0);
    if (total === 0) return <p className="text-sm text-muted-foreground text-center py-8">Sin datos registrados</p>;
    return (
      <ResponsiveContainer width="100%" height={260}>
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" outerRadius={90} label={(e) => `${e.value}`}>
            {data.map((_, i) => <Cell key={i} fill={colors[i % colors.length]} />)}
          </Pie>
          <Tooltip />
          <Legend wrapperStyle={{ fontSize: '12px' }} />
        </PieChart>
      </ResponsiveContainer>
    );
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6 flex items-center gap-2">
        <ChartPie className="h-6 w-6 text-primary" />
        Reportes Estadísticos
      </h1>

      <Card className="border-0 shadow-md mb-6">
        <CardHeader><CardTitle className="text-base">1. Cantidad de Asistencias (Global)</CardTitle></CardHeader>
        <CardContent><Chart data={asistencias} colors={COLORS_ASIST} /></CardContent>
      </Card>

      <h2 className="text-lg font-semibold mb-3 mt-8">2. Rendimiento Estudiantil por Laboratorio</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        {cursos.map(c => (
          <Card key={c.id} className="border-0 shadow-md">
            <CardHeader className="pb-2"><CardTitle className="text-sm">{c.codigo} — {c.nombre}</CardTitle></CardHeader>
            <CardContent><Chart data={notasPorCurso[c.id] ?? []} colors={COLORS_NOTAS} /></CardContent>
          </Card>
        ))}
      </div>

      <h2 className="text-lg font-semibold mb-3">3. Estado de Máquinas por Laboratorio</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {cursos.map(c => (
          <Card key={c.id} className="border-0 shadow-md">
            <CardHeader className="pb-2"><CardTitle className="text-sm">{c.codigo} — {c.nombre}</CardTitle></CardHeader>
            <CardContent><Chart data={maqPorCurso[c.id] ?? []} colors={COLORS_MAQ} /></CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default ReportesAdmin;
