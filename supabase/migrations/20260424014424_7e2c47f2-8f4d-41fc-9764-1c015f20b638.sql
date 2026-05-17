-- Limpiar datos dependientes
DELETE FROM public.entregas;
DELETE FROM public.tareas;
DELETE FROM public.asistencias;
DELETE FROM public.estado_maquinas_sesion;
DELETE FROM public.sesiones_clase;
DELETE FROM public.matriculas;
DELETE FROM public.maquinas;
DELETE FROM public.reportes;
DELETE FROM public.cursos;

-- Eliminar todos los usuarios (cascade limpiará profiles y user_roles)
DELETE FROM auth.users;
DELETE FROM public.user_roles;
DELETE FROM public.profiles;

-- Crear admin oficial
DO $$
DECLARE new_uid uuid := gen_random_uuid();
BEGIN
  INSERT INTO auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, created_at, updated_at,
    raw_app_meta_data, raw_user_meta_data, confirmation_token, email_change, email_change_token_new, recovery_token
  ) VALUES (
    '00000000-0000-0000-0000-000000000000', new_uid, 'authenticated', 'authenticated',
    'admin@sistemas.edu.bo', crypt('1234567SISinf', gen_salt('bf')),
    now(), now(), now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('nombre','Administrador del Sistema','role','administrador'),
    '', '', '', ''
  );
END $$;