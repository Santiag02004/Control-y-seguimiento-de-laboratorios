# Base de datos SQLite — Sistema Académico de Laboratorios

Este directorio contiene el script SQL para crear la base de datos del sistema.

## Requisitos
Instala SQLite (https://www.sqlite.org/download.html) o cualquier visor como **DB Browser for SQLite**.

## Crear la base de datos
Desde una terminal, dentro de la carpeta `database/`:

```bash
sqlite3 academico.db < schema.sql
```

Esto generará un archivo `academico.db` con todas las tablas, vistas y datos de ejemplo.

## Verificar
```bash
sqlite3 academico.db ".tables"
sqlite3 academico.db "SELECT * FROM docentes;"
```

## Estructura
- **usuarios**: credenciales y rol (estudiante / docente / administrador)
- **docentes / estudiantes**: perfiles enlazados a `usuarios`
- **materias / grupos / grupo_estudiante**: oferta académica
- **horarios**: asignación docente–aula–día–hora
- **tareas / entregas**: gestión académica
- **notas**: calificaciones (parcial1, parcial2, prácticas, final, promedio calculado)
- **asistencias**: control de asistencia por grupo y fecha

## Usuarios demo
| Usuario      | Contraseña | Rol            |
|--------------|------------|----------------|
| cmendoza     | 123456     | estudiante     |
| rgutierrez   | 123456     | docente        |
| admin        | admin      | administrador  |

> **Nota:** El frontend React es un prototipo visual con datos simulados (mock).
> Esta base de datos SQLite está lista para ser conectada en una segunda fase
> mediante un backend (Node.js/Express, Python/FastAPI, etc.).
