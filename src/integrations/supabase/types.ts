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
      account_cleanup_registry: {
        Row: {
          checked_at: string
          leased_until: string
          registered_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          checked_at?: string
          leased_until?: string
          registered_at?: string
          user_id: string
        }
        Update: {
          checked_at?: string
          leased_until?: string
          registered_at?: string
          user_id?: string
        }
        Relationships: []
      }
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
          bill_type: string
          created_at: string
          due_date: string
          due_day: number | null
          id: string
          name: string
          paid: boolean
          push_reminded_on: string | null
          reminders_enabled: boolean
          repeats_monthly: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          bill_type?: string
          created_at?: string
          due_date: string
          due_day?: number | null
          id?: string
          name: string
          paid?: boolean
          push_reminded_on?: string | null
          reminders_enabled?: boolean
          repeats_monthly?: boolean
          user_id?: string
        }
        Update: {
          amount?: number
          bill_type?: string
          created_at?: string
          due_date?: string
          due_day?: number | null
          id?: string
          name?: string
          paid?: boolean
          push_reminded_on?: string | null
          reminders_enabled?: boolean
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
      consent_events: {
        Row: {
          created_at: string
          data_type: string
          granted: boolean
          id: string
          policy_version: string
          purpose: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_type: string
          granted: boolean
          id?: string
          policy_version?: string
          purpose: string
          user_id: string
        }
        Update: {
          created_at?: string
          data_type?: string
          granted?: boolean
          id?: string
          policy_version?: string
          purpose?: string
          user_id?: string
        }
        Relationships: []
      }
      data_access_events: {
        Row: {
          action: string
          created_at: string
          data_type: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          data_type: string
          id?: string
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string
          data_type?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      data_consents: {
        Row: {
          data_type: string
          granted: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          data_type: string
          granted?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          data_type?: string
          granted?: boolean
          updated_at?: string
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
          assumed_return: number
          created_at: string
          id: string
          name: string
          planned_monthly: number
          saved_amount: number
          target_amount: number
          target_date: string | null
          term: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assumed_return?: number
          created_at?: string
          id?: string
          name: string
          planned_monthly?: number
          saved_amount?: number
          target_amount: number
          target_date?: string | null
          term?: string | null
          user_id?: string
        }
        Update: {
          assumed_return?: number
          created_at?: string
          id?: string
          name?: string
          planned_monthly?: number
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
      market_commentary: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          as_of: string
          body: string
          created_at: string
          created_by: string
          id: string
          source: string
          source_url: string
          status: string
          topic: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          as_of: string
          body: string
          created_at?: string
          created_by: string
          id?: string
          source: string
          source_url: string
          status?: string
          topic: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          as_of?: string
          body?: string
          created_at?: string
          created_by?: string
          id?: string
          source?: string
          source_url?: string
          status?: string
          topic?: string
        }
        Relationships: []
      }
      market_observations: {
        Row: {
          id: string
          observed_on: string
          sample: boolean
          series: string
          source: string
          source_url: string | null
          value: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          observed_on: string
          sample?: boolean
          series: string
          source: string
          source_url?: string | null
          value: number
        }
        Update: {
          id?: string
          observed_on?: string
          sample?: boolean
          series?: string
          source?: string
          source_url?: string | null
          value?: number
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
      planning_settings: {
        Row: {
          emergency_months: number
          target_mix: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          emergency_months?: number
          target_mix?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Update: {
          emergency_months?: number
          target_mix?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      portfolio_holdings: {
        Row: {
          asset_type: string
          created_at: string
          id: string
          invested: number
          name_enc: string
          price: number
          price_date: string
          price_source: string
          units: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          asset_type: string
          created_at?: string
          id?: string
          invested: number
          name_enc: string
          price: number
          price_date: string
          price_source: string
          units: number
          user_id?: string
        }
        Update: {
          asset_type?: string
          created_at?: string
          id?: string
          invested?: number
          name_enc?: string
          price?: number
          price_date?: string
          price_source?: string
          units?: number
          user_id?: string
        }
        Relationships: []
      }
      practice_workspaces: {
        Row: {
          anchor_date: string
          generator_version: number
          record_count: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          anchor_date?: string
          generator_version?: number
          record_count: number
          user_id: string
        }
        Update: {
          anchor_date?: string
          generator_version?: number
          record_count?: number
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
      push_devices: {
        Row: {
          created_at: string
          id: string
          session_key: string | null
          token_enc: string
          token_hash: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          session_key?: string | null
          token_enc: string
          token_hash?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          session_key?: string | null
          token_enc?: string
          token_hash?: string | null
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
          due_day: number | null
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
          due_day?: number | null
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
          due_day?: number | null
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
      saving_challenges: {
        Row: {
          created_at: string
          id: string
          month: string
          target: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          month: string
          target: number
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          month?: string
          target?: number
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
      [_ in never]: never
    }
    Functions: {
      apply_due_recurring: { Args: { _today: string }; Returns: undefined }
      claim_account_cleanup: {
        Args: Record<PropertyKey, never>
        Returns: {
          user_id: string
        }[]
      }
      contribute_goal: {
        Args: { _amount: number; _id: string }
        Returns: undefined
      }
      erase_app_data: { Args: { _user_id: string }; Returns: undefined }
      erase_deleted_account: { Args: { _user_id: string }; Returns: undefined }
      has_data_consent: { Args: { _type: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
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
      next_month_date: {
        Args: { _day: number; _from: string; _months: number }
        Returns: string
      }
      set_data_consent: {
        Args: { _granted: boolean; _purpose: string; _type: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
