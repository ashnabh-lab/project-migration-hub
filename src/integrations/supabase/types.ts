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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      app_sessions: {
        Row: {
          created_at: string
          id: string
          last_seen_at: string
          mfa_verified_at: string | null
          revoked_at: string | null
          session_key: string
          user_agent: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_seen_at?: string
          mfa_verified_at?: string | null
          revoked_at?: string | null
          session_key: string
          user_agent?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_seen_at?: string
          mfa_verified_at?: string | null
          revoked_at?: string | null
          session_key?: string
          user_agent?: string
          user_id?: string
        }
        Relationships: []
      }
      bills: {
        Row: {
          amount: number
          created_at: string
          due_date: string
          id: string
          name: string
          paid: boolean
          repeats_monthly: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          due_date: string
          id?: string
          name: string
          paid?: boolean
          repeats_monthly?: boolean
          user_id?: string
        }
        Update: {
          amount?: number
          created_at?: string
          due_date?: string
          id?: string
          name?: string
          paid?: boolean
          repeats_monthly?: boolean
          user_id?: string
        }
        Relationships: []
      }
      budgets: {
        Row: {
          category: string
          created_at: string
          id: string
          monthly_limit: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          id?: string
          monthly_limit: number
          user_id?: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          monthly_limit?: number
          user_id?: string
        }
        Relationships: []
      }
      family_members: {
        Row: {
          age_band: string
          created_at: string
          id: string
          relationship: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          age_band: string
          created_at?: string
          id?: string
          relationship: string
          user_id?: string
        }
        Update: {
          age_band?: string
          created_at?: string
          id?: string
          relationship?: string
          user_id?: string
        }
        Relationships: []
      }
      goals: {
        Row: {
          created_at: string
          id: string
          name: string
          saved_amount: number
          target_amount: number
          target_date: string | null
          term: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          saved_amount?: number
          target_amount: number
          target_date?: string | null
          term?: string | null
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          saved_amount?: number
          target_amount?: number
          target_date?: string | null
          term?: string | null
          user_id?: string
        }
        Relationships: []
      }
      income_sources: {
        Row: {
          amount: number
          created_at: string
          frequency: string
          id: string
          kind: string
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          frequency?: string
          id?: string
          kind?: string
          name: string
          user_id?: string
        }
        Update: {
          amount?: number
          created_at?: string
          frequency?: string
          id?: string
          kind?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      insurance_policies: {
        Row: {
          cover_amount: number | null
          created_at: string
          id: string
          kind: string
          premium: number | null
          provider: string
          renewal_date: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cover_amount?: number | null
          created_at?: string
          id?: string
          kind?: string
          premium?: number | null
          provider: string
          renewal_date?: string | null
          user_id?: string
        }
        Update: {
          cover_amount?: number | null
          created_at?: string
          id?: string
          kind?: string
          premium?: number | null
          provider?: string
          renewal_date?: string | null
          user_id?: string
        }
        Relationships: []
      }
      loans: {
        Row: {
          created_at: string
          emi_amount: number | null
          emi_day: number | null
          end_date: string | null
          id: string
          interest_rate: number | null
          lender: string | null
          name: string
          outstanding: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emi_amount?: number | null
          emi_day?: number | null
          end_date?: string | null
          id?: string
          interest_rate?: number | null
          lender?: string | null
          name: string
          outstanding?: number
          user_id?: string
        }
        Update: {
          created_at?: string
          emi_amount?: number | null
          emi_day?: number | null
          end_date?: string | null
          id?: string
          interest_rate?: number | null
          lender?: string | null
          name?: string
          outstanding?: number
          user_id?: string
        }
        Relationships: []
      }
      mfa_factors: {
        Row: {
          confirmed_at: string | null
          created_at: string
          failed_count: number
          kind: string
          last_step: number | null
          locked_until: string | null
          secret_enc: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          confirmed_at?: string | null
          created_at?: string
          failed_count?: number
          kind?: string
          last_step?: number | null
          locked_until?: string | null
          secret_enc: string
          user_id: string
        }
        Update: {
          confirmed_at?: string | null
          created_at?: string
          failed_count?: number
          kind?: string
          last_step?: number | null
          locked_until?: string | null
          secret_enc?: string
          user_id?: string
        }
        Relationships: []
      }
      mfa_recovery_codes: {
        Row: {
          code_hash: string
          created_at: string
          id: string
          used_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code_hash: string
          created_at?: string
          id?: string
          used_at?: string | null
          user_id: string
        }
        Update: {
          code_hash?: string
          created_at?: string
          id?: string
          used_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          language: string
          onboarding_done: boolean
          onboarding_step: number
          risk_comfort: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          language?: string
          onboarding_done?: boolean
          onboarding_step?: number
          risk_comfort?: string | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          language?: string
          onboarding_done?: boolean
          onboarding_step?: number
          risk_comfort?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      recurring_entries: {
        Row: {
          active: boolean
          amount: number
          category: string
          created_at: string
          frequency: string
          id: string
          kind: string
          next_date: string
          note: string | null
          payment_mode: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          amount: number
          category: string
          created_at?: string
          frequency?: string
          id?: string
          kind: string
          next_date: string
          note?: string | null
          payment_mode?: string
          user_id?: string
        }
        Update: {
          active?: boolean
          amount?: number
          category?: string
          created_at?: string
          frequency?: string
          id?: string
          kind?: string
          next_date?: string
          note?: string | null
          payment_mode?: string
          user_id?: string
        }
        Relationships: []
      }
      savings_accounts: {
        Row: {
          balance: number
          bank_name: string
          created_at: string
          id: string
          interest_rate: number | null
          kind: string
          last4: string | null
          maturity_date: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          bank_name: string
          created_at?: string
          id?: string
          interest_rate?: number | null
          kind?: string
          last4?: string | null
          maturity_date?: string | null
          user_id?: string
        }
        Update: {
          balance?: number
          bank_name?: string
          created_at?: string
          id?: string
          interest_rate?: number | null
          kind?: string
          last4?: string | null
          maturity_date?: string | null
          user_id?: string
        }
        Relationships: []
      }
      transactions: {
        Row: {
          amount: number
          category: string
          created_at: string
          id: string
          kind: string
          note: string | null
          occurred_on: string
          payment_mode: string
          recurring_id: string | null
          source: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category: string
          created_at?: string
          id?: string
          kind: string
          note?: string | null
          occurred_on?: string
          payment_mode?: string
          recurring_id?: string | null
          source?: string
          user_id?: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          id?: string
          kind?: string
          note?: string | null
          occurred_on?: string
          payment_mode?: string
          recurring_id?: string | null
          source?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_verified_second_step: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      month_summary: {
        Args: { month_start: string }
        Returns: {
          category: string
          kind: string
          total: number
        }[]
      }
      monthly_totals: {
        Args: { from_date: string }
        Returns: {
          category: string
          entries: number
          kind: string
          month: string
          total: number
        }[]
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
