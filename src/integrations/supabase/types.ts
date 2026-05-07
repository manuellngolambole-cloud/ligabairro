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
      arbitros: {
        Row: {
          created_at: string
          foto_url: string | null
          id: string
          nome: string
          telefone: string | null
        }
        Insert: {
          created_at?: string
          foto_url?: string | null
          id?: string
          nome: string
          telefone?: string | null
        }
        Update: {
          created_at?: string
          foto_url?: string | null
          id?: string
          nome?: string
          telefone?: string | null
        }
        Relationships: []
      }
      campeonatos: {
        Row: {
          bairro: string
          cor_primaria: string
          cor_secundaria: string
          created_at: string
          created_by: string | null
          epoca: string
          estado: string
          id: string
          logotipo_url: string | null
          nome: string
          patrocinadores: string | null
          updated_at: string
        }
        Insert: {
          bairro: string
          cor_primaria?: string
          cor_secundaria?: string
          created_at?: string
          created_by?: string | null
          epoca?: string
          estado?: string
          id?: string
          logotipo_url?: string | null
          nome: string
          patrocinadores?: string | null
          updated_at?: string
        }
        Update: {
          bairro?: string
          cor_primaria?: string
          cor_secundaria?: string
          created_at?: string
          created_by?: string | null
          epoca?: string
          estado?: string
          id?: string
          logotipo_url?: string | null
          nome?: string
          patrocinadores?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      delegados_campeonato: {
        Row: {
          campeonato_id: string
          id: string
          user_id: string
        }
        Insert: {
          campeonato_id: string
          id?: string
          user_id: string
        }
        Update: {
          campeonato_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "delegados_campeonato_campeonato_id_fkey"
            columns: ["campeonato_id"]
            isOneToOne: false
            referencedRelation: "campeonatos"
            referencedColumns: ["id"]
          },
        ]
      }
      equipas: {
        Row: {
          bairro: string
          campeonato_id: string
          created_at: string
          id: string
          nome: string
        }
        Insert: {
          bairro: string
          campeonato_id: string
          created_at?: string
          id?: string
          nome: string
        }
        Update: {
          bairro?: string
          campeonato_id?: string
          created_at?: string
          id?: string
          nome?: string
        }
        Relationships: [
          {
            foreignKeyName: "equipas_campeonato_id_fkey"
            columns: ["campeonato_id"]
            isOneToOne: false
            referencedRelation: "campeonatos"
            referencedColumns: ["id"]
          },
        ]
      }
      historico_resultados: {
        Row: {
          alterado_por: string
          created_at: string
          id: string
          jogo_id: string
          justificacao: string | null
          resultado_antigo_casa: number | null
          resultado_antigo_fora: number | null
          resultado_novo_casa: number
          resultado_novo_fora: number
        }
        Insert: {
          alterado_por: string
          created_at?: string
          id?: string
          jogo_id: string
          justificacao?: string | null
          resultado_antigo_casa?: number | null
          resultado_antigo_fora?: number | null
          resultado_novo_casa: number
          resultado_novo_fora: number
        }
        Update: {
          alterado_por?: string
          created_at?: string
          id?: string
          jogo_id?: string
          justificacao?: string | null
          resultado_antigo_casa?: number | null
          resultado_antigo_fora?: number | null
          resultado_novo_casa?: number
          resultado_novo_fora?: number
        }
        Relationships: [
          {
            foreignKeyName: "historico_resultados_jogo_id_fkey"
            columns: ["jogo_id"]
            isOneToOne: false
            referencedRelation: "jogos"
            referencedColumns: ["id"]
          },
        ]
      }
      jogadores: {
        Row: {
          created_at: string
          equipa_id: string
          foto_url: string | null
          id: string
          is_capitao: boolean
          nome: string
          numero: number
          posicao: string
        }
        Insert: {
          created_at?: string
          equipa_id: string
          foto_url?: string | null
          id?: string
          is_capitao?: boolean
          nome: string
          numero: number
          posicao?: string
        }
        Update: {
          created_at?: string
          equipa_id?: string
          foto_url?: string | null
          id?: string
          is_capitao?: boolean
          nome?: string
          numero?: number
          posicao?: string
        }
        Relationships: [
          {
            foreignKeyName: "jogadores_equipa_id_fkey"
            columns: ["equipa_id"]
            isOneToOne: false
            referencedRelation: "classificacao"
            referencedColumns: ["equipa_id"]
          },
          {
            foreignKeyName: "jogadores_equipa_id_fkey"
            columns: ["equipa_id"]
            isOneToOne: false
            referencedRelation: "equipas"
            referencedColumns: ["id"]
          },
        ]
      }
      jogos: {
        Row: {
          arbitro_id: string | null
          campeonato_id: string
          created_at: string
          created_by: string | null
          data: string
          equipa_casa_id: string
          equipa_fora_id: string
          id: string
          jornada: number
          resultado_casa: number | null
          resultado_fora: number | null
          status: string
          updated_at: string
        }
        Insert: {
          arbitro_id?: string | null
          campeonato_id: string
          created_at?: string
          created_by?: string | null
          data: string
          equipa_casa_id: string
          equipa_fora_id: string
          id?: string
          jornada?: number
          resultado_casa?: number | null
          resultado_fora?: number | null
          status?: string
          updated_at?: string
        }
        Update: {
          arbitro_id?: string | null
          campeonato_id?: string
          created_at?: string
          created_by?: string | null
          data?: string
          equipa_casa_id?: string
          equipa_fora_id?: string
          id?: string
          jornada?: number
          resultado_casa?: number | null
          resultado_fora?: number | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "jogos_arbitro_id_fkey"
            columns: ["arbitro_id"]
            isOneToOne: false
            referencedRelation: "arbitros"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jogos_campeonato_id_fkey"
            columns: ["campeonato_id"]
            isOneToOne: false
            referencedRelation: "campeonatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jogos_equipa_casa_id_fkey"
            columns: ["equipa_casa_id"]
            isOneToOne: false
            referencedRelation: "classificacao"
            referencedColumns: ["equipa_id"]
          },
          {
            foreignKeyName: "jogos_equipa_casa_id_fkey"
            columns: ["equipa_casa_id"]
            isOneToOne: false
            referencedRelation: "equipas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jogos_equipa_fora_id_fkey"
            columns: ["equipa_fora_id"]
            isOneToOne: false
            referencedRelation: "classificacao"
            referencedColumns: ["equipa_id"]
          },
          {
            foreignKeyName: "jogos_equipa_fora_id_fkey"
            columns: ["equipa_fora_id"]
            isOneToOne: false
            referencedRelation: "equipas"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          id: string
          nome: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          id: string
          nome: string
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          nome?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      classificacao: {
        Row: {
          bairro: string | null
          campeonato_id: string | null
          derrotas: number | null
          empates: number | null
          equipa_id: string | null
          golos_marcados: number | null
          golos_sofridos: number | null
          jogos: number | null
          nome: string | null
          pontos: number | null
          saldo_golos: number | null
          vitorias: number | null
        }
        Relationships: [
          {
            foreignKeyName: "equipas_campeonato_id_fkey"
            columns: ["campeonato_id"]
            isOneToOne: false
            referencedRelation: "campeonatos"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_delegado: {
        Args: { _campeonato_id: string; _user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "delegado"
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
      app_role: ["admin", "delegado"],
    },
  },
} as const
