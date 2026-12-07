export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      ai_calls: {
        Row: {
          action: string
          cost_usd: number
          created_at: string
          id: string
          input_tokens: number
          model: string
          output_tokens: number
          request: NonNullable<Json>
          response: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          cost_usd?: number
          created_at?: string
          id?: string
          input_tokens?: number
          model: string
          output_tokens?: number
          request?: NonNullable<Json>
          response?: NonNullable<Json>
          user_id: string
        }
        Update: {
          action?: string
          cost_usd?: number
          created_at?: string
          id?: string
          input_tokens?: number
          model?: string
          output_tokens?: number
          request?: NonNullable<Json>
          response?: NonNullable<Json>
          user_id?: string
        }
        Relationships: []
      }
      client_errors: {
        Row: {
          build: string
          created_at: string
          id: string
          message: string
          path: string
          source: string
          stack: string | null
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          build: string
          created_at?: string
          id?: string
          message: string
          path: string
          source: string
          stack?: string | null
          user_agent?: string | null
          user_id: string
        }
        Update: {
          build?: string
          created_at?: string
          id?: string
          message?: string
          path?: string
          source?: string
          stack?: string | null
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      events: {
        Row: {
          content_build: string
          context: string
          correct: boolean | null
          data: NonNullable<Json>
          duration_ms: number | null
          hints_used: number
          id: string
          item_id: string | null
          item_rev: number | null
          occurred_at: string
          received_at: string
          session_id: string
          topic_id: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content_build: string
          context: string
          correct?: boolean | null
          data?: NonNullable<Json>
          duration_ms?: number | null
          hints_used?: number
          id: string
          item_id?: string | null
          item_rev?: number | null
          occurred_at: string
          received_at?: string
          session_id: string
          topic_id: string
          type: string
          user_id: string
        }
        Update: {
          content_build?: string
          context?: string
          correct?: boolean | null
          data?: NonNullable<Json>
          duration_ms?: number | null
          hints_used?: number
          id?: string
          item_id?: string | null
          item_rev?: number | null
          occurred_at?: string
          received_at?: string
          session_id?: string
          topic_id?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      problem_reports: {
        Row: {
          created_at: string
          id: string
          item_id: string | null
          item_rev: number | null
          message: string
          status: string
          topic_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          item_id?: string | null
          item_rev?: number | null
          message: string
          status?: string
          topic_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          item_id?: string | null
          item_rev?: number | null
          message?: string
          status?: string
          topic_id?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          allowed: boolean
          created_at: string
          display_name: string | null
          id: string
          settings: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          allowed?: boolean
          created_at?: string
          display_name?: string | null
          id: string
          settings?: NonNullable<Json>
        }
        Update: {
          allowed?: boolean
          created_at?: string
          display_name?: string | null
          id?: string
          settings?: NonNullable<Json>
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      ai_spend_this_month: { Args: Record<PropertyKey, never>; Returns: number }
      erase_my_history: { Args: Record<PropertyKey, never>; Returns: number }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] &
        DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] &
        DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema['CompositeTypes']
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
