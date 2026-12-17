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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      admins_campeonato: {
        Row: {
          campeonato_id: string
          created_at: string
          id: string
          tipo: Database["public"]["Enums"]["admin_tipo"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          campeonato_id: string
          created_at?: string
          id?: string
          tipo?: Database["public"]["Enums"]["admin_tipo"]
          updated_at?: string
          user_id: string
        }
        Update: {
          campeonato_id?: string
          created_at?: string
          id?: string
          tipo?: Database["public"]["Enums"]["admin_tipo"]
          updated_at?: string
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
          {
            foreignKeyName: "delegados_campeonato_campeonato_id_fkey"
            columns: ["campeonato_id"]
            isOneToOne: false
            referencedRelation: "campeonatos_publicos"
            referencedColumns: ["id"]
          },
        ]
      }
      arbitros: {
        Row: {
          campeonato_id: string | null
          created_at: string
          email: string | null
          estado: string
          foto_url: string | null
          funcao: string | null
          id: string
          nome: string
          telefone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          campeonato_id?: string | null
          created_at?: string
          email?: string | null
          estado?: string
          foto_url?: string | null
          funcao?: string | null
          id?: string
          nome: string
          telefone?: string | null
          updated_at?: string
        }
        Update: {
          campeonato_id?: string | null
          created_at?: string
          email?: string | null
          estado?: string
          foto_url?: string | null
          funcao?: string | null
          id?: string
          nome?: string
          telefone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "arbitros_campeonato_id_fkey"
            columns: ["campeonato_id"]
            isOneToOne: false
            referencedRelation: "campeonatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "arbitros_campeonato_id_fkey"
            columns: ["campeonato_id"]
            isOneToOne: false
            referencedRelation: "campeonatos_publicos"
            referencedColumns: ["id"]
          },
        ]
      }
      campeonato_arbitros: {
        Row: {
          arbitro_id: string
          campeonato_id: string
          created_at: string
          funcao: string | null
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          arbitro_id: string
          campeonato_id: string
          created_at?: string
          funcao?: string | null
          id?: string
          updated_at?: string
        }
        Update: {
          arbitro_id?: string
          campeonato_id?: string
          created_at?: string
          funcao?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campeonato_arbitros_arbitro_id_fkey"
            columns: ["arbitro_id"]
            isOneToOne: false
            referencedRelation: "arbitros"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campeonato_arbitros_arbitro_id_fkey"
            columns: ["arbitro_id"]
            isOneToOne: false
            referencedRelation: "arbitros_publicos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campeonato_arbitros_campeonato_id_fkey"
            columns: ["campeonato_id"]
            isOneToOne: false
            referencedRelation: "campeonatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campeonato_arbitros_campeonato_id_fkey"
            columns: ["campeonato_id"]
            isOneToOne: false
            referencedRelation: "campeonatos_publicos"
            referencedColumns: ["id"]
          },
        ]
      }
      campeonato_equipas: {
        Row: {
          campeonato_id: string
          created_at: string
          equipa_id: string
          grupo_id: string | null
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          campeonato_id: string
          created_at?: string
          equipa_id: string
          grupo_id?: string | null
          id?: string
          updated_at?: string
        }
        Update: {
          campeonato_id?: string
          created_at?: string
          equipa_id?: string
          grupo_id?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campeonato_equipas_campeonato_id_fkey"
            columns: ["campeonato_id"]
            isOneToOne: false
            referencedRelation: "campeonatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campeonato_equipas_campeonato_id_fkey"
            columns: ["campeonato_id"]
            isOneToOne: false
            referencedRelation: "campeonatos_publicos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campeonato_equipas_equipa_id_fkey"
            columns: ["equipa_id"]
            isOneToOne: false
            referencedRelation: "classificacao"
            referencedColumns: ["equipa_id"]
          },
          {
            foreignKeyName: "campeonato_equipas_equipa_id_fkey"
            columns: ["equipa_id"]
            isOneToOne: false
            referencedRelation: "equipas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campeonato_equipas_grupo_id_fkey"
            columns: ["grupo_id"]
            isOneToOne: false
            referencedRelation: "grupos"
            referencedColumns: ["id"]
          },
        ]
      }
      campeonato_jogadores: {
        Row: {
          campeonato_id: string
          created_at: string
          equipa_id: string
          id: string
          jogador_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          campeonato_id: string
          created_at?: string
          equipa_id: string
          id?: string
          jogador_id: string
          updated_at?: string
        }
        Update: {
          campeonato_id?: string
          created_at?: string
          equipa_id?: string
          id?: string
          jogador_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campeonato_jogadores_campeonato_id_fkey"
            columns: ["campeonato_id"]
            isOneToOne: false
            referencedRelation: "campeonatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campeonato_jogadores_campeonato_id_fkey"
            columns: ["campeonato_id"]
            isOneToOne: false
            referencedRelation: "campeonatos_publicos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campeonato_jogadores_equipa_id_fkey"
            columns: ["equipa_id"]
            isOneToOne: false
            referencedRelation: "classificacao"
            referencedColumns: ["equipa_id"]
          },
          {
            foreignKeyName: "campeonato_jogadores_equipa_id_fkey"
            columns: ["equipa_id"]
            isOneToOne: false
            referencedRelation: "equipas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campeonato_jogadores_jogador_id_fkey"
            columns: ["jogador_id"]
            isOneToOne: false
            referencedRelation: "jogadores"
            referencedColumns: ["id"]
          },
        ]
      }
      campeonatos: {
        Row: {
          bairro: string
          cor_primaria: string
          cor_secundaria: string
          created_at: string
          created_by: string | null
          criterios_desempate: Json | null
          descricao: string | null
          desempate_eliminatoria: string | null
          edicao: string | null
          epoca: string
          equipas_por_grupo: number | null
          estado: string
          fase_inicial_eliminatoria: string | null
          id: string
          ida_e_volta: boolean
          logotipo_url: string | null
          nome: string
          num_equipas: number | null
          num_grupos: number | null
          organizador: string | null
          patrocinadores: string | null
          qualificados_por_grupo: number | null
          tipo_competicao: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bairro: string
          cor_primaria?: string
          cor_secundaria?: string
          created_at?: string
          created_by?: string | null
          criterios_desempate?: Json | null
          descricao?: string | null
          desempate_eliminatoria?: string | null
          edicao?: string | null
          epoca?: string
          equipas_por_grupo?: number | null
          estado?: string
          fase_inicial_eliminatoria?: string | null
          id?: string
          ida_e_volta?: boolean
          logotipo_url?: string | null
          nome: string
          num_equipas?: number | null
          num_grupos?: number | null
          organizador?: string | null
          patrocinadores?: string | null
          qualificados_por_grupo?: number | null
          tipo_competicao?: string
          updated_at?: string
        }
        Update: {
          bairro?: string
          cor_primaria?: string
          cor_secundaria?: string
          created_at?: string
          created_by?: string | null
          criterios_desempate?: Json | null
          descricao?: string | null
          desempate_eliminatoria?: string | null
          edicao?: string | null
          epoca?: string
          equipas_por_grupo?: number | null
          estado?: string
          fase_inicial_eliminatoria?: string | null
          id?: string
          ida_e_volta?: boolean
          logotipo_url?: string | null
          nome?: string
          num_equipas?: number | null
          num_grupos?: number | null
          organizador?: string | null
          patrocinadores?: string | null
          qualificados_por_grupo?: number | null
          tipo_competicao?: string
          updated_at?: string
        }
        Relationships: []
      }
      cartoes: {
        Row: {
          automatico: boolean
          campeonato_id: string
          created_at: string
          equipa_id: string
          id: string
          jogador_id: string
          jogo_id: string
          minuto: number | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          automatico?: boolean
          campeonato_id: string
          created_at?: string
          equipa_id: string
          id?: string
          jogador_id: string
          jogo_id: string
          minuto?: number | null
          tipo: string
        }
        Update: {
          automatico?: boolean
          campeonato_id?: string
          created_at?: string
          equipa_id?: string
          id?: string
          jogador_id?: string
          jogo_id?: string
          minuto?: number | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "cartoes_campeonato_id_fkey"
            columns: ["campeonato_id"]
            isOneToOne: false
            referencedRelation: "campeonatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cartoes_campeonato_id_fkey"
            columns: ["campeonato_id"]
            isOneToOne: false
            referencedRelation: "campeonatos_publicos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cartoes_equipa_id_fkey"
            columns: ["equipa_id"]
            isOneToOne: false
            referencedRelation: "classificacao"
            referencedColumns: ["equipa_id"]
          },
          {
            foreignKeyName: "cartoes_equipa_id_fkey"
            columns: ["equipa_id"]
            isOneToOne: false
            referencedRelation: "equipas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cartoes_jogador_id_fkey"
            columns: ["jogador_id"]
            isOneToOne: false
            referencedRelation: "jogadores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cartoes_jogo_id_fkey"
            columns: ["jogo_id"]
            isOneToOne: false
            referencedRelation: "jogos"
            referencedColumns: ["id"]
          },
        ]
      }
      equipas: {
        Row: {
          ano_fundacao: number | null
          bairro: string
          campeonato_id: string | null
          campo: string | null
          capitao_nome: string | null
          contacto: string | null
          cor_primaria: string | null
          cor_secundaria: string | null
          created_at: string
          descricao: string | null
          facebook_url: string | null
          grupo_id: string | null
          id: string
          instagram_url: string | null
          logotipo_url: string | null
          municipio: string | null
          nome: string
          presidente: string | null
          provincia: string | null
          treinador: string | null
        }
        ComputedFields: never
        Insert: {
          ano_fundacao?: number | null
          bairro: string
          campeonato_id?: string | null
          campo?: string | null
          capitao_nome?: string | null
          contacto?: string | null
          cor_primaria?: string | null
          cor_secundaria?: string | null
          created_at?: string
          descricao?: string | null
          facebook_url?: string | null
          grupo_id?: string | null
          id?: string
          instagram_url?: string | null
          logotipo_url?: string | null
          municipio?: string | null
          nome: string
          presidente?: string | null
          provincia?: string | null
          treinador?: string | null
        }
        Update: {
          ano_fundacao?: number | null
          bairro?: string
          campeonato_id?: string | null
          campo?: string | null
          capitao_nome?: string | null
          contacto?: string | null
          cor_primaria?: string | null
          cor_secundaria?: string | null
          created_at?: string
          descricao?: string | null
          facebook_url?: string | null
          grupo_id?: string | null
          id?: string
          instagram_url?: string | null
          logotipo_url?: string | null
          municipio?: string | null
          nome?: string
          presidente?: string | null
          provincia?: string | null
          treinador?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "equipas_campeonato_id_fkey"
            columns: ["campeonato_id"]
            isOneToOne: false
            referencedRelation: "campeonatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "equipas_campeonato_id_fkey"
            columns: ["campeonato_id"]
            isOneToOne: false
            referencedRelation: "campeonatos_publicos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "equipas_grupo_id_fkey"
            columns: ["grupo_id"]
            isOneToOne: false
            referencedRelation: "grupos"
            referencedColumns: ["id"]
          },
        ]
      }
      golos: {
        Row: {
          campeonato_id: string
          created_at: string
          equipa_id: string
          id: string
          jogador_id: string | null
          jogo_id: string
          minuto: number | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          campeonato_id: string
          created_at?: string
          equipa_id: string
          id?: string
          jogador_id?: string | null
          jogo_id: string
          minuto?: number | null
          tipo?: string
        }
        Update: {
          campeonato_id?: string
          created_at?: string
          equipa_id?: string
          id?: string
          jogador_id?: string | null
          jogo_id?: string
          minuto?: number | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "golos_campeonato_id_fkey"
            columns: ["campeonato_id"]
            isOneToOne: false
            referencedRelation: "campeonatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "golos_campeonato_id_fkey"
            columns: ["campeonato_id"]
            isOneToOne: false
            referencedRelation: "campeonatos_publicos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "golos_equipa_id_fkey"
            columns: ["equipa_id"]
            isOneToOne: false
            referencedRelation: "classificacao"
            referencedColumns: ["equipa_id"]
          },
          {
            foreignKeyName: "golos_equipa_id_fkey"
            columns: ["equipa_id"]
            isOneToOne: false
            referencedRelation: "equipas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "golos_jogador_id_fkey"
            columns: ["jogador_id"]
            isOneToOne: false
            referencedRelation: "jogadores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "golos_jogo_id_fkey"
            columns: ["jogo_id"]
            isOneToOne: false
            referencedRelation: "jogos"
            referencedColumns: ["id"]
          },
        ]
      }
      grupos: {
        Row: {
          campeonato_id: string
          created_at: string
          id: string
          nome: string
          ordem: number
        }
        ComputedFields: never
        Insert: {
          campeonato_id: string
          created_at?: string
          id?: string
          nome: string
          ordem?: number
        }
        Update: {
          campeonato_id?: string
          created_at?: string
          id?: string
          nome?: string
          ordem?: number
        }
        Relationships: []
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
        ComputedFields: never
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
        ComputedFields: never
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
          bracket_slot: number | null
          campeonato_id: string
          campo: string | null
          created_at: string
          created_by: string | null
          data: string
          equipa_casa_id: string
          equipa_fora_id: string
          fase_jogo: string | null
          hora: string | null
          id: string
          jornada: number
          penaltis_casa: number | null
          penaltis_fora: number | null
          resultado_casa: number | null
          resultado_fora: number | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          arbitro_id?: string | null
          bracket_slot?: number | null
          campeonato_id: string
          campo?: string | null
          created_at?: string
          created_by?: string | null
          data: string
          equipa_casa_id: string
          equipa_fora_id: string
          fase_jogo?: string | null
          hora?: string | null
          id?: string
          jornada?: number
          penaltis_casa?: number | null
          penaltis_fora?: number | null
          resultado_casa?: number | null
          resultado_fora?: number | null
          status?: string
          updated_at?: string
        }
        Update: {
          arbitro_id?: string | null
          bracket_slot?: number | null
          campeonato_id?: string
          campo?: string | null
          created_at?: string
          created_by?: string | null
          data?: string
          equipa_casa_id?: string
          equipa_fora_id?: string
          fase_jogo?: string | null
          hora?: string | null
          id?: string
          jornada?: number
          penaltis_casa?: number | null
          penaltis_fora?: number | null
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
            foreignKeyName: "jogos_arbitro_id_fkey"
            columns: ["arbitro_id"]
            isOneToOne: false
            referencedRelation: "arbitros_publicos"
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
            foreignKeyName: "jogos_campeonato_id_fkey"
            columns: ["campeonato_id"]
            isOneToOne: false
            referencedRelation: "campeonatos_publicos"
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
      licencas: {
        Row: {
          campeonato_id: string
          created_at: string
          data_fim: string
          data_inicio: string
          id: string
          max_admins: number
          max_equipas: number
          observacoes: string | null
          plano: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          campeonato_id: string
          created_at?: string
          data_fim: string
          data_inicio?: string
          id?: string
          max_admins?: number
          max_equipas?: number
          observacoes?: string | null
          plano?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          campeonato_id?: string
          created_at?: string
          data_fim?: string
          data_inicio?: string
          id?: string
          max_admins?: number
          max_equipas?: number
          observacoes?: string | null
          plano?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "licencas_campeonato_id_fkey"
            columns: ["campeonato_id"]
            isOneToOne: false
            referencedRelation: "campeonatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "licencas_campeonato_id_fkey"
            columns: ["campeonato_id"]
            isOneToOne: false
            referencedRelation: "campeonatos_publicos"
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
        ComputedFields: never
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
      suspensoes: {
        Row: {
          ativa: boolean
          campeonato_id: string
          created_at: string
          id: string
          jogador_id: string
          jogo_origem_id: string | null
          jogos_cumpridos: number
          jogos_suspensao: number
          motivo: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          campeonato_id: string
          created_at?: string
          id?: string
          jogador_id: string
          jogo_origem_id?: string | null
          jogos_cumpridos?: number
          jogos_suspensao?: number
          motivo: string
        }
        Update: {
          ativa?: boolean
          campeonato_id?: string
          created_at?: string
          id?: string
          jogador_id?: string
          jogo_origem_id?: string | null
          jogos_cumpridos?: number
          jogos_suspensao?: number
          motivo?: string
        }
        Relationships: [
          {
            foreignKeyName: "suspensoes_campeonato_id_fkey"
            columns: ["campeonato_id"]
            isOneToOne: false
            referencedRelation: "campeonatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suspensoes_campeonato_id_fkey"
            columns: ["campeonato_id"]
            isOneToOne: false
            referencedRelation: "campeonatos_publicos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suspensoes_jogador_id_fkey"
            columns: ["jogador_id"]
            isOneToOne: false
            referencedRelation: "jogadores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suspensoes_jogo_origem_id_fkey"
            columns: ["jogo_origem_id"]
            isOneToOne: false
            referencedRelation: "jogos"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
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
      arbitros_publicos: {
        Row: {
          campeonato_id: string | null
          created_at: string | null
          edicao_id: string | null
          estado: string | null
          foto_url: string | null
          funcao: string | null
          funcao_na_edicao: string | null
          id: string | null
          nome: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "arbitros_campeonato_id_fkey"
            columns: ["campeonato_id"]
            isOneToOne: false
            referencedRelation: "campeonatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "arbitros_campeonato_id_fkey"
            columns: ["campeonato_id"]
            isOneToOne: false
            referencedRelation: "campeonatos_publicos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campeonato_arbitros_campeonato_id_fkey"
            columns: ["edicao_id"]
            isOneToOne: false
            referencedRelation: "campeonatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campeonato_arbitros_campeonato_id_fkey"
            columns: ["edicao_id"]
            isOneToOne: false
            referencedRelation: "campeonatos_publicos"
            referencedColumns: ["id"]
          },
        ]
      }
      artilharia: {
        Row: {
          campeonato_id: string | null
          equipa_id: string | null
          equipa_nome: string | null
          golos: number | null
          jogador_id: string | null
          jogador_nome: string | null
          numero: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "golos_campeonato_id_fkey"
            columns: ["campeonato_id"]
            isOneToOne: false
            referencedRelation: "campeonatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "golos_campeonato_id_fkey"
            columns: ["campeonato_id"]
            isOneToOne: false
            referencedRelation: "campeonatos_publicos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "golos_jogador_id_fkey"
            columns: ["jogador_id"]
            isOneToOne: false
            referencedRelation: "jogadores"
            referencedColumns: ["id"]
          },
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
      campeonatos_publicos: {
        Row: {
          bairro: string | null
          cor_primaria: string | null
          cor_secundaria: string | null
          created_at: string | null
          criterios_desempate: Json | null
          descricao: string | null
          desempate_eliminatoria: string | null
          edicao: string | null
          epoca: string | null
          equipas_por_grupo: number | null
          estado: string | null
          fase_inicial_eliminatoria: string | null
          id: string | null
          ida_e_volta: boolean | null
          logotipo_url: string | null
          nome: string | null
          num_equipas: number | null
          num_grupos: number | null
          organizador: string | null
          patrocinadores: string | null
          qualificados_por_grupo: number | null
          tipo_competicao: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          bairro?: string | null
          cor_primaria?: string | null
          cor_secundaria?: string | null
          created_at?: string | null
          criterios_desempate?: Json | null
          descricao?: string | null
          desempate_eliminatoria?: string | null
          edicao?: string | null
          epoca?: string | null
          equipas_por_grupo?: number | null
          estado?: string | null
          fase_inicial_eliminatoria?: string | null
          id?: string | null
          ida_e_volta?: boolean | null
          logotipo_url?: string | null
          nome?: string | null
          num_equipas?: number | null
          num_grupos?: number | null
          organizador?: string | null
          patrocinadores?: string | null
          qualificados_por_grupo?: number | null
          tipo_competicao?: string | null
          updated_at?: string | null
        }
        Update: {
          bairro?: string | null
          cor_primaria?: string | null
          cor_secundaria?: string | null
          created_at?: string | null
          criterios_desempate?: Json | null
          descricao?: string | null
          desempate_eliminatoria?: string | null
          edicao?: string | null
          epoca?: string | null
          equipas_por_grupo?: number | null
          estado?: string | null
          fase_inicial_eliminatoria?: string | null
          id?: string | null
          ida_e_volta?: boolean | null
          logotipo_url?: string | null
          nome?: string | null
          num_equipas?: number | null
          num_grupos?: number | null
          organizador?: string | null
          patrocinadores?: string | null
          qualificados_por_grupo?: number | null
          tipo_competicao?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      classificacao: {
        Row: {
          bairro: string | null
          campeonato_id: string | null
          derrotas: number | null
          empates: number | null
          equipa_id: string | null
          golos_marcados: number | null
          golos_sofridos: number | null
          grupo_id: string | null
          jogos: number | null
          nome: string | null
          pontos: number | null
          saldo_golos: number | null
          vitorias: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "campeonato_equipas_campeonato_id_fkey"
            columns: ["campeonato_id"]
            isOneToOne: false
            referencedRelation: "campeonatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campeonato_equipas_campeonato_id_fkey"
            columns: ["campeonato_id"]
            isOneToOne: false
            referencedRelation: "campeonatos_publicos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campeonato_equipas_grupo_id_fkey"
            columns: ["grupo_id"]
            isOneToOne: false
            referencedRelation: "grupos"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      eliminar_campeonato: {
        Args: { p_campeonato_id: string }
        Returns: undefined
      }
      get_admin_tipo: {
        Args: { _campeonato_id: string; _user_id: string }
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: {
        Args: { _campeonato_id: string; _user_id: string }
        Returns: boolean
      }
      is_admin_campeonato: {
        Args: { _campeonato_id: string; _user_id: string }
        Returns: boolean
      }
      is_admin_principal: {
        Args: { _campeonato_id: string; _user_id: string }
        Returns: boolean
      }
      is_licenca_ativa: { Args: { _campeonato_id: string }; Returns: boolean }
      pode_registar_resultado: {
        Args: { _campeonato_id: string; _user_id: string }
        Returns: boolean
      }
      registar_resultado_jogo: {
        Args: {
          p_arbitro_id: string
          p_cartoes: Json
          p_golos: Json
          p_jogo_id: string
          p_resultado_casa: number
          p_resultado_fora: number
        }
        Returns: undefined
      }
    }
    Enums: {
      admin_tipo: "principal" | "auxiliar" | "editor" | "arbitro" | "leitor"
      app_role: "superadmin" | "admin_campeonato"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      admin_tipo: ["principal", "auxiliar", "editor", "arbitro", "leitor"],
      app_role: ["superadmin", "admin_campeonato"],
    },
  },
} as const
