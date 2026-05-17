
-- ============ ENUMS ============
CREATE TYPE public.app_role AS ENUM ('estudiante', 'docente', 'administrador');
CREATE TYPE public.estado_entrega AS ENUM ('pendiente', 'entregada', 'calificada');
CREATE TYPE public.estado_asistencia AS ENUM ('presente', 'tardanza', 'ausente');
CREATE TYPE public.estado_maquina AS ENUM ('operativa', 'dañada', 'mantenimiento');

-- ============ FUNCTIONS ============
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

-- ============ PROFILES ============
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nombre TEXT NOT NULL,
  codigo TEXT UNIQUE,
  email TEXT NOT NULL,
  semestre INT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- ============ USER ROLES ============
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;

CREATE OR REPLACE FUNCTION public.get_user_role(_user_id UUID)
RETURNS app_role LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT role FROM public.user_roles WHERE user_id = _user_id LIMIT 1;
$$;

-- ============ CURSOS ============
CREATE TABLE public.cursos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre TEXT NOT NULL,
  codigo TEXT NOT NULL UNIQUE,
  semestre INT NOT NULL,
  horario TEXT,
  docente_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.cursos ENABLE ROW LEVEL SECURITY;

-- ============ MATRICULAS ============
CREATE TABLE public.matriculas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  curso_id UUID NOT NULL REFERENCES public.cursos(id) ON DELETE CASCADE,
  estudiante_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(curso_id, estudiante_id)
);
ALTER TABLE public.matriculas ENABLE ROW LEVEL SECURITY;

-- ============ TAREAS ============
CREATE TABLE public.tareas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  curso_id UUID NOT NULL REFERENCES public.cursos(id) ON DELETE CASCADE,
  titulo TEXT NOT NULL,
  descripcion TEXT,
  fecha_limite DATE NOT NULL,
  archivo_url TEXT,
  archivo_nombre TEXT,
  created_by UUID NOT NULL REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.tareas ENABLE ROW LEVEL SECURITY;

-- ============ ENTREGAS ============
CREATE TABLE public.entregas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tarea_id UUID NOT NULL REFERENCES public.tareas(id) ON DELETE CASCADE,
  estudiante_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  archivo_url TEXT,
  archivo_nombre TEXT,
  fecha_entrega TIMESTAMPTZ,
  estado estado_entrega NOT NULL DEFAULT 'pendiente',
  nota NUMERIC(5,2),
  observaciones TEXT,
  calificada_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(tarea_id, estudiante_id)
);
ALTER TABLE public.entregas ENABLE ROW LEVEL SECURITY;

-- ============ SESIONES DE CLASE ============
CREATE TABLE public.sesiones_clase (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  curso_id UUID NOT NULL REFERENCES public.cursos(id) ON DELETE CASCADE,
  fecha DATE NOT NULL,
  observaciones TEXT,
  created_by UUID NOT NULL REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(curso_id, fecha)
);
ALTER TABLE public.sesiones_clase ENABLE ROW LEVEL SECURITY;

-- ============ ASISTENCIAS ============
CREATE TABLE public.asistencias (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sesion_id UUID NOT NULL REFERENCES public.sesiones_clase(id) ON DELETE CASCADE,
  estudiante_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  estado estado_asistencia NOT NULL DEFAULT 'presente',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(sesion_id, estudiante_id)
);
ALTER TABLE public.asistencias ENABLE ROW LEVEL SECURITY;

-- ============ MAQUINAS ============
CREATE TABLE public.maquinas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  curso_id UUID NOT NULL REFERENCES public.cursos(id) ON DELETE CASCADE,
  codigo TEXT NOT NULL,
  descripcion TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(curso_id, codigo)
);
ALTER TABLE public.maquinas ENABLE ROW LEVEL SECURITY;

-- ============ ESTADO MAQUINAS POR SESION ============
CREATE TABLE public.estado_maquinas_sesion (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sesion_id UUID NOT NULL REFERENCES public.sesiones_clase(id) ON DELETE CASCADE,
  maquina_id UUID NOT NULL REFERENCES public.maquinas(id) ON DELETE CASCADE,
  estado estado_maquina NOT NULL DEFAULT 'operativa',
  observaciones TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(sesion_id, maquina_id)
);
ALTER TABLE public.estado_maquinas_sesion ENABLE ROW LEVEL SECURITY;

-- ============ REPORTES ============
CREATE TABLE public.reportes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  curso_id UUID NOT NULL REFERENCES public.cursos(id) ON DELETE CASCADE,
  generado_por UUID NOT NULL REFERENCES public.profiles(id),
  archivo_url TEXT NOT NULL,
  archivo_nombre TEXT NOT NULL,
  tipo TEXT NOT NULL DEFAULT 'rendimiento',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.reportes ENABLE ROW LEVEL SECURITY;

-- ============ TRIGGERS ============
CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_cursos_updated BEFORE UPDATE ON public.cursos FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_tareas_updated BEFORE UPDATE ON public.tareas FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_entregas_updated BEFORE UPDATE ON public.entregas FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, nombre, email, codigo, semestre)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nombre', NEW.email),
    NEW.email,
    NEW.raw_user_meta_data->>'codigo',
    NULLIF(NEW.raw_user_meta_data->>'semestre','')::INT
  );
  IF NEW.raw_user_meta_data->>'role' IS NOT NULL THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, (NEW.raw_user_meta_data->>'role')::app_role);
  END IF;
  RETURN NEW;
END; $$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============ HELPER FUNCTIONS for RLS ============
CREATE OR REPLACE FUNCTION public.is_matriculado(_user_id UUID, _curso_id UUID)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.matriculas WHERE estudiante_id = _user_id AND curso_id = _curso_id);
$$;

CREATE OR REPLACE FUNCTION public.is_docente_de(_user_id UUID, _curso_id UUID)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.cursos WHERE id = _curso_id AND docente_id = _user_id);
$$;

-- ============ RLS POLICIES ============

-- profiles: every auth user can read all basic profile data (needed for listing students/teachers); only owner or admin can update
CREATE POLICY "profiles_select_authenticated" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "profiles_update_self" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);
CREATE POLICY "profiles_admin_all" ON public.profiles FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'administrador')) WITH CHECK (public.has_role(auth.uid(), 'administrador'));

-- user_roles: users see their own role, admins see all
CREATE POLICY "user_roles_select_self" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'administrador'));
CREATE POLICY "user_roles_admin_manage" ON public.user_roles FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'administrador')) WITH CHECK (public.has_role(auth.uid(), 'administrador'));

-- cursos: matriculados, docente del curso y admin
CREATE POLICY "cursos_select" ON public.cursos FOR SELECT TO authenticated USING (
  public.has_role(auth.uid(), 'administrador')
  OR docente_id = auth.uid()
  OR public.is_matriculado(auth.uid(), id)
);
CREATE POLICY "cursos_admin_manage" ON public.cursos FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'administrador')) WITH CHECK (public.has_role(auth.uid(), 'administrador'));

-- matriculas
CREATE POLICY "matriculas_select" ON public.matriculas FOR SELECT TO authenticated USING (
  estudiante_id = auth.uid()
  OR public.has_role(auth.uid(), 'administrador')
  OR public.is_docente_de(auth.uid(), curso_id)
);
CREATE POLICY "matriculas_admin_manage" ON public.matriculas FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'administrador')) WITH CHECK (public.has_role(auth.uid(), 'administrador'));

-- tareas
CREATE POLICY "tareas_select" ON public.tareas FOR SELECT TO authenticated USING (
  public.has_role(auth.uid(), 'administrador')
  OR public.is_docente_de(auth.uid(), curso_id)
  OR public.is_matriculado(auth.uid(), curso_id)
);
CREATE POLICY "tareas_docente_manage" ON public.tareas FOR ALL TO authenticated USING (
  public.is_docente_de(auth.uid(), curso_id) OR public.has_role(auth.uid(), 'administrador')
) WITH CHECK (
  public.is_docente_de(auth.uid(), curso_id) OR public.has_role(auth.uid(), 'administrador')
);

-- entregas
CREATE POLICY "entregas_select" ON public.entregas FOR SELECT TO authenticated USING (
  estudiante_id = auth.uid()
  OR public.has_role(auth.uid(), 'administrador')
  OR EXISTS (SELECT 1 FROM public.tareas t WHERE t.id = tarea_id AND public.is_docente_de(auth.uid(), t.curso_id))
);
CREATE POLICY "entregas_estudiante_insert" ON public.entregas FOR INSERT TO authenticated WITH CHECK (
  estudiante_id = auth.uid() AND EXISTS (SELECT 1 FROM public.tareas t WHERE t.id = tarea_id AND public.is_matriculado(auth.uid(), t.curso_id))
);
CREATE POLICY "entregas_estudiante_update" ON public.entregas FOR UPDATE TO authenticated USING (
  estudiante_id = auth.uid() AND estado IN ('pendiente','entregada')
);
CREATE POLICY "entregas_docente_calificar" ON public.entregas FOR UPDATE TO authenticated USING (
  EXISTS (SELECT 1 FROM public.tareas t WHERE t.id = tarea_id AND public.is_docente_de(auth.uid(), t.curso_id))
);

-- sesiones_clase
CREATE POLICY "sesiones_select" ON public.sesiones_clase FOR SELECT TO authenticated USING (
  public.has_role(auth.uid(), 'administrador')
  OR public.is_docente_de(auth.uid(), curso_id)
  OR public.is_matriculado(auth.uid(), curso_id)
);
CREATE POLICY "sesiones_docente_manage" ON public.sesiones_clase FOR ALL TO authenticated USING (
  public.is_docente_de(auth.uid(), curso_id) OR public.has_role(auth.uid(), 'administrador')
) WITH CHECK (
  public.is_docente_de(auth.uid(), curso_id) OR public.has_role(auth.uid(), 'administrador')
);

-- asistencias
CREATE POLICY "asistencias_select" ON public.asistencias FOR SELECT TO authenticated USING (
  estudiante_id = auth.uid()
  OR public.has_role(auth.uid(), 'administrador')
  OR EXISTS (SELECT 1 FROM public.sesiones_clase s WHERE s.id = sesion_id AND public.is_docente_de(auth.uid(), s.curso_id))
);
CREATE POLICY "asistencias_docente_manage" ON public.asistencias FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM public.sesiones_clase s WHERE s.id = sesion_id AND (public.is_docente_de(auth.uid(), s.curso_id) OR public.has_role(auth.uid(), 'administrador')))
) WITH CHECK (
  EXISTS (SELECT 1 FROM public.sesiones_clase s WHERE s.id = sesion_id AND (public.is_docente_de(auth.uid(), s.curso_id) OR public.has_role(auth.uid(), 'administrador')))
);

-- maquinas
CREATE POLICY "maquinas_select" ON public.maquinas FOR SELECT TO authenticated USING (
  public.has_role(auth.uid(), 'administrador')
  OR public.is_docente_de(auth.uid(), curso_id)
  OR public.is_matriculado(auth.uid(), curso_id)
);
CREATE POLICY "maquinas_docente_manage" ON public.maquinas FOR ALL TO authenticated USING (
  public.is_docente_de(auth.uid(), curso_id) OR public.has_role(auth.uid(), 'administrador')
) WITH CHECK (
  public.is_docente_de(auth.uid(), curso_id) OR public.has_role(auth.uid(), 'administrador')
);

-- estado_maquinas_sesion
CREATE POLICY "emaq_select" ON public.estado_maquinas_sesion FOR SELECT TO authenticated USING (
  public.has_role(auth.uid(), 'administrador')
  OR EXISTS (SELECT 1 FROM public.sesiones_clase s WHERE s.id = sesion_id AND (public.is_docente_de(auth.uid(), s.curso_id) OR public.is_matriculado(auth.uid(), s.curso_id)))
);
CREATE POLICY "emaq_docente_manage" ON public.estado_maquinas_sesion FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM public.sesiones_clase s WHERE s.id = sesion_id AND (public.is_docente_de(auth.uid(), s.curso_id) OR public.has_role(auth.uid(), 'administrador')))
) WITH CHECK (
  EXISTS (SELECT 1 FROM public.sesiones_clase s WHERE s.id = sesion_id AND (public.is_docente_de(auth.uid(), s.curso_id) OR public.has_role(auth.uid(), 'administrador')))
);

-- reportes
CREATE POLICY "reportes_select" ON public.reportes FOR SELECT TO authenticated USING (
  public.has_role(auth.uid(), 'administrador')
  OR public.is_docente_de(auth.uid(), curso_id)
);
CREATE POLICY "reportes_docente_manage" ON public.reportes FOR ALL TO authenticated USING (
  public.is_docente_de(auth.uid(), curso_id) OR public.has_role(auth.uid(), 'administrador')
) WITH CHECK (
  public.is_docente_de(auth.uid(), curso_id) OR public.has_role(auth.uid(), 'administrador')
);

-- ============ STORAGE BUCKETS ============
INSERT INTO storage.buckets (id, name, public) VALUES ('tareas-pdf', 'tareas-pdf', true);
INSERT INTO storage.buckets (id, name, public) VALUES ('entregas-pdf', 'entregas-pdf', false);
INSERT INTO storage.buckets (id, name, public) VALUES ('reportes-pdf', 'reportes-pdf', false);

-- tareas-pdf: lectura pública para autenticados, escritura por docente del curso
CREATE POLICY "tareas_pdf_read" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'tareas-pdf');
CREATE POLICY "tareas_pdf_write" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'tareas-pdf');
CREATE POLICY "tareas_pdf_update" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'tareas-pdf' AND owner = auth.uid());
CREATE POLICY "tareas_pdf_delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'tareas-pdf' AND owner = auth.uid());

-- entregas-pdf: estudiante sube en su carpeta {user_id}/..., docente y admin pueden leer
CREATE POLICY "entregas_pdf_select" ON storage.objects FOR SELECT TO authenticated USING (
  bucket_id = 'entregas-pdf' AND (
    auth.uid()::text = (storage.foldername(name))[1]
    OR public.has_role(auth.uid(), 'docente')
    OR public.has_role(auth.uid(), 'administrador')
  )
);
CREATE POLICY "entregas_pdf_insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK (
  bucket_id = 'entregas-pdf' AND auth.uid()::text = (storage.foldername(name))[1]
);
CREATE POLICY "entregas_pdf_update" ON storage.objects FOR UPDATE TO authenticated USING (
  bucket_id = 'entregas-pdf' AND auth.uid()::text = (storage.foldername(name))[1]
);

-- reportes-pdf: docente y admin
CREATE POLICY "reportes_pdf_select" ON storage.objects FOR SELECT TO authenticated USING (
  bucket_id = 'reportes-pdf' AND (public.has_role(auth.uid(), 'docente') OR public.has_role(auth.uid(), 'administrador'))
);
CREATE POLICY "reportes_pdf_insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK (
  bucket_id = 'reportes-pdf' AND (public.has_role(auth.uid(), 'docente') OR public.has_role(auth.uid(), 'administrador'))
);
