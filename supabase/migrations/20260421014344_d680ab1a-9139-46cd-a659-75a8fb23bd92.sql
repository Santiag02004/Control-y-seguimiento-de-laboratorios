
-- Make tareas-pdf bucket private; access controlled via signed URLs / RLS
UPDATE storage.buckets SET public = false WHERE id = 'tareas-pdf';
