export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      asistencias: {
        Row: {
          created_at: string
          estado: Database["public"]["Enums"]["estado_asistencia"]
          estudiante_id: string
          id: string
          sesion_id: string
        }
        Insert: {
          created_at?: string
          estado?: Database["public"]["Enums"]["estado_asistencia"]
          estudiante_id: string
          id?: string
          sesion_id: string
        }
        Update: {
          created_at?: string
          estado?: Database["public"]["Enums"]["estado_asistencia"]
          estudiante_id?: string
          id?: string
          sesion_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "asistencias_estudiante_id_fkey"
            columns: ["estudiante_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asistencias_sesion_id_fkey"
            columns: ["sesion_id"]
            isOneToOne: false
            referencedRelation: "sesiones_clase"
            referencedColumns: ["id"]
          },
        ]
      }
      cursos: {
        Row: {
          codigo: string
          created_at: string
          docente_id: string | null
          horario: string | null
          id: string
          nombre: string
          semestre: number
          updated_at: string
        }
        Insert: {
          codigo: string
          created_at?: string
          docente_id?: string | null
          horario?: string | null
          id?: string
          nombre: string
          semestre: number
          updated_at?: string
        }
        Update: {
          codigo?: string
          created_at?: string
          docente_id?: string | null
          horario?: string | null
          id?: string
          nombre?: string
          semestre?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cursos_docente_id_fkey"
            columns: ["docente_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      entregas: {
        Row: {
          archivo_nombre: string | null
          archivo_url: string | null
          calificada_at: string | null
          created_at: string
          estado: Database["public"]["Enums"]["estado_entrega"]
          estudiante_id: string
          fecha_entrega: string | null
          id: string
          nota: number | null
          observaciones: string | null
          tarea_id: string
          updated_at: string
        }
        Insert: {
          archivo_nombre?: string | null
          archivo_url?: string | null
          calificada_at?: string | null
          created_at?: string
          estado?: Database["public"]["Enums"]["estado_entrega"]
          estudiante_id: string
          fecha_entrega?: string | null
          id?: string
          nota?: number | null
          observaciones?: string | null
          tarea_id: string
          updated_at?: string
        }
        Update: {
          archivo_nombre?: string | null
          archivo_url?: string | null
          calificada_at?: string | null
          created_at?: string
          estado?: Database["public"]["Enums"]["estado_entrega"]
          estudiante_id?: string
          fecha_entrega?: string | null
          id?: string
          nota?: number | null
          observaciones?: string | null
          tarea_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "entregas_estudiante_id_fkey"
            columns: ["estudiante_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entregas_tarea_id_fkey"
            columns: ["tarea_id"]
            isOneToOne: false
            referencedRelation: "tareas"
            referencedColumns: ["id"]
          },
        ]
      }
      estado_maquinas_sesion: {
        Row: {
          created_at: string
          estado: Database["public"]["Enums"]["estado_maquina"]
          id: string
          maquina_id: string
          observaciones: string | null
          sesion_id: string
        }
        Insert: {
          created_at?: string
          estado?: Database["public"]["Enums"]["estado_maquina"]
          id?: string
          maquina_id: string
          observaciones?: string | null
          sesion_id: string
        }
        Update: {
          created_at?: string
          estado?: Database["public"]["Enums"]["estado_maquina"]
          id?: string
          maquina_id?: string
          observaciones?: string | null
          sesion_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "estado_maquinas_sesion_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estado_maquinas_sesion_sesion_id_fkey"
            columns: ["sesion_id"]
            isOneToOne: false
            referencedRelation: "sesiones_clase"
            referencedColumns: ["id"]
          },
        ]
      }
      maquinas: {
        Row: {
          codigo: string
          created_at: string
          curso_id: string
          descripcion: string | null
          id: string
        }
        Insert: {
          codigo: string
          created_at?: string
          curso_id: string
          descripcion?: string | null
          id?: string
        }
        Update: {
          codigo?: string
          created_at?: string
          curso_id?: string
          descripcion?: string | null
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "maquinas_curso_id_fkey"
            columns: ["curso_id"]
            isOneToOne: false
            referencedRelation: "cursos"
            referencedColumns: ["id"]
          },
        ]
      }
      matriculas: {
        Row: {
          created_at: string
          curso_id: string
          estudiante_id: string
          id: string
        }
        Insert: {
          created_at?: string
          curso_id: string
          estudiante_id: string
          id?: string
        }
        Update: {
          created_at?: string
          curso_id?: string
          estudiante_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "matriculas_curso_id_fkey"
            columns: ["curso_id"]
            isOneToOne: false
            referencedRelation: "cursos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matriculas_estudiante_id_fkey"
            columns: ["estudiante_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          codigo: string | null
          created_at: string
          email: string
          id: string
          nombre: string
          semestre: number | null
          updated_at: string
        }
        Insert: {
          codigo?: string | null
          created_at?: string
          email: string
          id: string
          nombre: string
          semestre?: number | null
          updated_at?: string
        }
        Update: {
          codigo?: string | null
          created_at?: string
          email?: string
          id?: string
          nombre?: string
          semestre?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      reportes: {
        Row: {
          archivo_nombre: string
          archivo_url: string
          created_at: string
          curso_id: string
          generado_por: string
          id: string
          tipo: string
        }
        Insert: {
          archivo_nombre: string
          archivo_url: string
          created_at?: string
          curso_id: string
          generado_por: string
          id?: string
          tipo?: string
        }
        Update: {
          archivo_nombre?: string
          archivo_url?: string
          created_at?: string
          curso_id?: string
          generado_por?: string
          id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "reportes_curso_id_fkey"
            columns: ["curso_id"]
            isOneToOne: false
            referencedRelation: "cursos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reportes_generado_por_fkey"
            columns: ["generado_por"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      sesiones_clase: {
        Row: {
          created_at: string
          created_by: string
          curso_id: string
          fecha: string
          id: string
          observaciones: string | null
        }
        Insert: {
          created_at?: string
          created_by: string
          curso_id: string
          fecha: string
          id?: string
          observaciones?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string
          curso_id?: string
          fecha?: string
          id?: string
          observaciones?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sesiones_clase_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sesiones_clase_curso_id_fkey"
            columns: ["curso_id"]
            isOneToOne: false
            referencedRelation: "cursos"
            referencedColumns: ["id"]
          },
        ]
      }
      tareas: {
        Row: {
          archivo_nombre: string | null
          archivo_url: string | null
          created_at: string
          created_by: string
          curso_id: string
          descripcion: string | null
          fecha_limite: string
          id: string
          titulo: string
          updated_at: string
        }
        Insert: {
          archivo_nombre?: string | null
          archivo_url?: string | null
          created_at?: string
          created_by: string
          curso_id: string
          descripcion?: string | null
          fecha_limite: string
          id?: string
          titulo: string
          updated_at?: string
        }
        Update: {
          archivo_nombre?: string | null
          archivo_url?: string | null
          created_at?: string
          created_by?: string
          curso_id?: string
          descripcion?: string | null
          fecha_limite?: string
          id?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tareas_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tareas_curso_id_fkey"
            columns: ["curso_id"]
            isOneToOne: false
            referencedRelation: "cursos"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_user_role: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_docente_de: {
        Args: { _curso_id: string; _user_id: string }
        Returns: boolean
      }
      is_matriculado: {
        Args: { _curso_id: string; _user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "estudiante" | "docente" | "administrador"
      estado_asistencia: "presente" | "tardanza" | "ausente"
      estado_entrega: "pendiente" | "entregada" | "calificada"
      estado_maquina: "operativa" | "dañada" | "mantenimiento"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["estudiante", "docente", "administrador"],
      estado_asistencia: ["presente", "tardanza", "ausente"],
      estado_entrega: ["pendiente", "entregada", "calificada"],
      estado_maquina: ["operativa", "dañada", "mantenimiento"],
    },
  },
} as const
