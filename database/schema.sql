-- ============================================================
-- Sistema de Control y Seguimiento Académico de Laboratorios
-- Base de datos: SQLite
-- Carrera: Ingeniería de Sistemas e Informática
-- ============================================================
-- Uso:
--   sqlite3 academico.db < schema.sql
-- ============================================================

PRAGMA foreign_keys = ON;

-- ----------- LIMPIEZA (opcional) -----------
DROP TABLE IF EXISTS entregas;
DROP TABLE IF EXISTS asistencias;
DROP TABLE IF EXISTS notas;
DROP TABLE IF EXISTS tareas;
DROP TABLE IF EXISTS horarios;
DROP TABLE IF EXISTS grupo_estudiante;
DROP TABLE IF EXISTS grupos;
DROP TABLE IF EXISTS materias;
DROP TABLE IF EXISTS estudiantes;
DROP TABLE IF EXISTS docentes;
DROP TABLE IF EXISTS usuarios;

-- ============================================================
-- TABLAS
-- ============================================================

CREATE TABLE usuarios (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    username    TEXT NOT NULL UNIQUE,
    password    TEXT NOT NULL,
    rol         TEXT NOT NULL CHECK (rol IN ('estudiante','docente','administrador')),
    creado_en   DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE docentes (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_id   INTEGER UNIQUE,
    nombre       TEXT NOT NULL,
    email        TEXT NOT NULL UNIQUE,
    especialidad TEXT,
    telefono     TEXT,
    estado       TEXT NOT NULL DEFAULT 'activo' CHECK (estado IN ('activo','inactivo')),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL
);

CREATE TABLE estudiantes (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_id  INTEGER UNIQUE,
    codigo      TEXT NOT NULL UNIQUE,
    nombre      TEXT NOT NULL,
    email       TEXT NOT NULL UNIQUE,
    semestre    INTEGER NOT NULL,
    grupo       TEXT,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL
);

CREATE TABLE materias (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    codigo     TEXT NOT NULL UNIQUE,
    nombre     TEXT NOT NULL,
    semestre   INTEGER NOT NULL,
    docente_id INTEGER,
    FOREIGN KEY (docente_id) REFERENCES docentes(id) ON DELETE SET NULL
);

CREATE TABLE grupos (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre     TEXT NOT NULL,
    materia_id INTEGER NOT NULL,
    horario    TEXT,
    FOREIGN KEY (materia_id) REFERENCES materias(id) ON DELETE CASCADE
);

CREATE TABLE grupo_estudiante (
    grupo_id      INTEGER NOT NULL,
    estudiante_id INTEGER NOT NULL,
    PRIMARY KEY (grupo_id, estudiante_id),
    FOREIGN KEY (grupo_id) REFERENCES grupos(id) ON DELETE CASCADE,
    FOREIGN KEY (estudiante_id) REFERENCES estudiantes(id) ON DELETE CASCADE
);

CREATE TABLE horarios (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    docente_id  INTEGER NOT NULL,
    materia_id  INTEGER NOT NULL,
    aula        TEXT NOT NULL,
    dia         TEXT NOT NULL CHECK (dia IN ('Lunes','Martes','Miércoles','Jueves','Viernes','Sábado')),
    hora_inicio TEXT NOT NULL,
    hora_fin    TEXT NOT NULL,
    FOREIGN KEY (docente_id) REFERENCES docentes(id) ON DELETE CASCADE,
    FOREIGN KEY (materia_id) REFERENCES materias(id) ON DELETE CASCADE
);

CREATE TABLE tareas (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    titulo       TEXT NOT NULL,
    descripcion  TEXT,
    materia_id   INTEGER NOT NULL,
    docente_id   INTEGER NOT NULL,
    fecha_limite DATE NOT NULL,
    archivo_pdf  TEXT,
    creado_en    DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (materia_id) REFERENCES materias(id) ON DELETE CASCADE,
    FOREIGN KEY (docente_id) REFERENCES docentes(id) ON DELETE CASCADE
);

CREATE TABLE entregas (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    tarea_id       INTEGER NOT NULL,
    estudiante_id  INTEGER NOT NULL,
    fecha_entrega  DATETIME DEFAULT CURRENT_TIMESTAMP,
    archivo        TEXT,
    estado         TEXT NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente','calificada')),
    nota           REAL,
    observaciones  TEXT,
    UNIQUE (tarea_id, estudiante_id),
    FOREIGN KEY (tarea_id) REFERENCES tareas(id) ON DELETE CASCADE,
    FOREIGN KEY (estudiante_id) REFERENCES estudiantes(id) ON DELETE CASCADE
);

CREATE TABLE notas (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    estudiante_id INTEGER NOT NULL,
    materia_id    INTEGER NOT NULL,
    parcial1      REAL DEFAULT 0,
    parcial2      REAL DEFAULT 0,
    practicas     REAL DEFAULT 0,
    final         REAL DEFAULT 0,
    promedio      REAL GENERATED ALWAYS AS ((parcial1 + parcial2 + practicas + final)/4.0) VIRTUAL,
    UNIQUE (estudiante_id, materia_id),
    FOREIGN KEY (estudiante_id) REFERENCES estudiantes(id) ON DELETE CASCADE,
    FOREIGN KEY (materia_id) REFERENCES materias(id) ON DELETE CASCADE
);

CREATE TABLE asistencias (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    grupo_id      INTEGER NOT NULL,
    estudiante_id INTEGER NOT NULL,
    fecha         DATE NOT NULL,
    estado        TEXT NOT NULL CHECK (estado IN ('presente','ausente','tardanza')),
    UNIQUE (grupo_id, estudiante_id, fecha),
    FOREIGN KEY (grupo_id) REFERENCES grupos(id) ON DELETE CASCADE,
    FOREIGN KEY (estudiante_id) REFERENCES estudiantes(id) ON DELETE CASCADE
);

-- ============================================================
-- DATOS DE EJEMPLO
-- ============================================================

-- Usuarios (contraseña demo: 123456)
INSERT INTO usuarios (username, password, rol) VALUES
('cmendoza',  '123456', 'estudiante'),
('mfernandez','123456', 'estudiante'),
('jperez',    '123456', 'estudiante'),
('agarcia',   '123456', 'estudiante'),
('lrodriguez','123456', 'estudiante'),
('rdiaz',     '123456', 'estudiante'),
('psanchez',  '123456', 'estudiante'),
('lmorales',  '123456', 'estudiante'),
('rgutierrez','123456', 'docente'),
('psalazar',  '123456', 'docente'),
('frios',     '123456', 'docente'),
('cvega',     '123456', 'docente'),
('admin',     'admin',  'administrador');

-- Docentes
INSERT INTO docentes (usuario_id, nombre, email, especialidad, telefono, estado) VALUES
(9,  'Dr. Roberto Gutiérrez', 'rgutierrez@uni.edu', 'Programación',           '999-111-222', 'activo'),
(10, 'Ing. Patricia Salazar', 'psalazar@uni.edu',   'Base de Datos',          '999-333-444', 'activo'),
(11, 'Mg. Fernando Ríos',     'frios@uni.edu',      'Redes',                  '999-555-666', 'activo'),
(12, 'Dra. Carmen Vega',      'cvega@uni.edu',      'Inteligencia Artificial','999-777-888', 'inactivo');

-- Estudiantes
INSERT INTO estudiantes (usuario_id, codigo, nombre, email, semestre, grupo) VALUES
(1, '2021-001', 'Carlos Mendoza López',     'cmendoza@uni.edu',  5, 'A'),
(2, '2021-002', 'María Fernández Quispe',   'mfernandez@uni.edu',5, 'A'),
(3, '2021-003', 'Juan Pérez Huamán',        'jperez@uni.edu',    5, 'A'),
(4, '2021-004', 'Ana García Torres',        'agarcia@uni.edu',   5, 'B'),
(5, '2021-005', 'Luis Rodríguez Vargas',    'lrodriguez@uni.edu',5, 'B'),
(6, '2021-006', 'Rosa Díaz Castillo',       'rdiaz@uni.edu',     5, 'B'),
(7, '2021-007', 'Pedro Sánchez Ruiz',       'psanchez@uni.edu',  3, 'C'),
(8, '2021-008', 'Lucía Morales Flores',     'lmorales@uni.edu',  3, 'C');

-- Materias
INSERT INTO materias (codigo, nombre, semestre, docente_id) VALUES
('IS-501', 'Programación Avanzada',    5, 1),
('IS-502', 'Base de Datos II',         5, 2),
('IS-503', 'Redes de Computadoras',    5, 3),
('IS-301', 'Algoritmos y Estructuras', 3, 1);

-- Grupos
INSERT INTO grupos (nombre, materia_id, horario) VALUES
('Grupo A - Prog. Avanzada', 1, 'Lun/Mié 08:00-10:00'),
('Grupo B - Prog. Avanzada', 1, 'Mar/Jue 08:00-10:00'),
('Grupo C - Algoritmos',     4, 'Lun/Mié 14:00-16:00');

INSERT INTO grupo_estudiante (grupo_id, estudiante_id) VALUES
(1,1),(1,2),(1,3),
(2,4),(2,5),(2,6),
(3,7),(3,8);

-- Horarios
INSERT INTO horarios (docente_id, materia_id, aula, dia, hora_inicio, hora_fin) VALUES
(1,1,'Lab. 201','Lunes',    '08:00','10:00'),
(2,2,'Lab. 301','Lunes',    '10:00','12:00'),
(3,3,'Lab. 102','Martes',   '14:00','16:00'),
(1,1,'Lab. 201','Miércoles','08:00','10:00'),
(2,2,'Lab. 301','Jueves',   '10:00','12:00'),
(3,3,'Lab. 102','Viernes',  '08:00','10:00'),
(1,4,'Lab. 203','Lunes',    '14:00','16:00');

-- Tareas
INSERT INTO tareas (titulo, descripcion, materia_id, docente_id, fecha_limite, archivo_pdf) VALUES
('Implementar patrón MVC',  'Desarrollar una aplicación que implemente el patrón MVC usando Java.', 1, 1, '2026-02-20', 'tarea_mvc.pdf'),
('API REST con Spring Boot','Crear una API REST completa con operaciones CRUD.',                    1, 1, '2026-03-01', 'tarea_api.pdf'),
('Normalización de BD',     'Normalizar la base de datos del caso de estudio hasta 3FN.',           2, 2, '2026-02-18', NULL),
('Configurar red LAN',      'Configurar una red LAN con al menos 3 subredes con Packet Tracer.',   3, 3, '2026-02-15', NULL);

-- Entregas
INSERT INTO entregas (tarea_id, estudiante_id, fecha_entrega, estado, nota, observaciones) VALUES
(1, 1, '2026-02-19', 'pendiente',  NULL, NULL),
(1, 2, '2026-02-18', 'calificada', 88,   'Buen trabajo, faltó documentación'),
(1, 3, '2026-02-20', 'pendiente',  NULL, NULL),
(2, 4, '2026-02-28', 'pendiente',  NULL, NULL),
(3, 1, '2026-02-17', 'calificada', 81,   'Correcto'),
(4, 1, '2026-02-14', 'calificada', 95,   'Excelente trabajo');

-- Notas
INSERT INTO notas (estudiante_id, materia_id, parcial1, parcial2, practicas, final) VALUES
(1, 1, 85, 90, 88, 92),
(1, 2, 78, 82, 80, 85),
(1, 3, 92, 88, 90, 87),
(2, 1, 80, 85, 82, 88),
(3, 1, 75, 78, 80, 82);

-- Asistencias (ejemplo)
INSERT INTO asistencias (grupo_id, estudiante_id, fecha, estado) VALUES
(1, 1, '2026-02-10', 'presente'),
(1, 2, '2026-02-10', 'presente'),
(1, 3, '2026-02-10', 'tardanza'),
(1, 1, '2026-02-12', 'presente'),
(1, 2, '2026-02-12', 'ausente'),
(1, 3, '2026-02-12', 'presente');

-- ============================================================
-- VISTAS ÚTILES
-- ============================================================

CREATE VIEW IF NOT EXISTS v_promedio_estudiante AS
SELECT e.id AS estudiante_id, e.nombre, m.nombre AS materia,
       n.parcial1, n.parcial2, n.practicas, n.final, n.promedio
FROM notas n
JOIN estudiantes e ON e.id = n.estudiante_id
JOIN materias m   ON m.id = n.materia_id;

CREATE VIEW IF NOT EXISTS v_resumen_asistencia AS
SELECT d.nombre AS docente,
       SUM(CASE WHEN a.estado='presente' THEN 1 ELSE 0 END) AS presentes,
       SUM(CASE WHEN a.estado='ausente'  THEN 1 ELSE 0 END) AS ausentes,
       SUM(CASE WHEN a.estado='tardanza' THEN 1 ELSE 0 END) AS tardanzas
FROM asistencias a
JOIN grupos g   ON g.id = a.grupo_id
JOIN materias m ON m.id = g.materia_id
JOIN docentes d ON d.id = m.docente_id
GROUP BY d.nombre;
