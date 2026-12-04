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
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      coverage_lookup_row: {
        Row: {
          coverage_cm: number
          created_at: string
          id: string
          lamel_count: number
          orientation: string
          uchwyt_sets: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          coverage_cm: number
          created_at?: string
          id?: string
          lamel_count: number
          orientation: string
          uchwyt_sets: number
          updated_at?: string
          user_id?: string
        }
        Update: {
          coverage_cm?: number
          created_at?: string
          id?: string
          lamel_count?: number
          orientation?: string
          uchwyt_sets?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      customer: {
        Row: {
          created_at: string
          deleted_at: string | null
          email: string | null
          id: string
          kind: string
          name: string | null
          notes: string | null
          phone: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          email?: string | null
          id?: string
          kind?: string
          name?: string | null
          notes?: string | null
          phone?: string | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          email?: string | null
          id?: string
          kind?: string
          name?: string | null
          notes?: string | null
          phone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      device: {
        Row: {
          brand: string | null
          created_at: string
          deleted_at: string | null
          device_type: string
          id: string
          installed_on: string | null
          model: string | null
          notes: string | null
          serial_number: string | null
          site_id: string
          updated_at: string
          user_id: string
          warranty_until: string | null
        }
        ComputedFields: never
        Insert: {
          brand?: string | null
          created_at?: string
          deleted_at?: string | null
          device_type?: string
          id?: string
          installed_on?: string | null
          model?: string | null
          notes?: string | null
          serial_number?: string | null
          site_id: string
          updated_at?: string
          user_id?: string
          warranty_until?: string | null
        }
        Update: {
          brand?: string | null
          created_at?: string
          deleted_at?: string | null
          device_type?: string
          id?: string
          installed_on?: string | null
          model?: string | null
          notes?: string | null
          serial_number?: string | null
          site_id?: string
          updated_at?: string
          user_id?: string
          warranty_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "device_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "site"
            referencedColumns: ["id"]
          },
        ]
      }
      expense: {
        Row: {
          category: string
          created_at: string
          deleted_at: string | null
          description: string | null
          gross_gr: number
          id: string
          job_id: string | null
          net_gr: number
          spent_on: string
          updated_at: string
          user_id: string
          vat_gr: number
          vat_rate: number
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          gross_gr: number
          id?: string
          job_id?: string | null
          net_gr: number
          spent_on?: string
          updated_at?: string
          user_id?: string
          vat_gr?: number
          vat_rate?: number
        }
        Update: {
          category?: string
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          gross_gr?: number
          id?: string
          job_id?: string | null
          net_gr?: number
          spent_on?: string
          updated_at?: string
          user_id?: string
          vat_gr?: number
          vat_rate?: number
        }
        Relationships: [
          {
            foreignKeyName: "expense_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "job"
            referencedColumns: ["id"]
          },
        ]
      }
      fixed_price_part: {
        Row: {
          code: string
          created_at: string
          id: string
          label: string
          price_net_gr: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          label: string
          price_net_gr: number
          updated_at?: string
          user_id?: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          label?: string
          price_net_gr?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      job: {
        Row: {
          address: string | null
          created_at: string
          customer_id: string | null
          deleted_at: string | null
          id: string
          notes: string | null
          phone: string | null
          scheduled_at: string | null
          scheduled_until: string | null
          site_id: string | null
          status: string
          title: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          created_at?: string
          customer_id?: string | null
          deleted_at?: string | null
          id?: string
          notes?: string | null
          phone?: string | null
          scheduled_at?: string | null
          scheduled_until?: string | null
          site_id?: string | null
          status?: string
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          address?: string | null
          created_at?: string
          customer_id?: string | null
          deleted_at?: string | null
          id?: string
          notes?: string | null
          phone?: string | null
          scheduled_at?: string | null
          scheduled_until?: string | null
          site_id?: string | null
          status?: string
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customer"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "site"
            referencedColumns: ["id"]
          },
        ]
      }
      lamela_price_tier: {
        Row: {
          created_at: string
          finish: string
          id: string
          length_cm: number
          price_net_gr: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          finish: string
          id?: string
          length_cm: number
          price_net_gr: number
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          finish?: string
          id?: string
          length_cm?: number
          price_net_gr?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      okucie_set_price: {
        Row: {
          created_at: string
          id: string
          material: string
          price_net_gr: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          material: string
          price_net_gr: number
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          material?: string
          price_net_gr?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      payment: {
        Row: {
          amount_gr: number
          created_at: string
          deleted_at: string | null
          description: string | null
          id: string
          job_id: string | null
          paid_on: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_gr: number
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          id?: string
          job_id?: string | null
          paid_on?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          amount_gr?: number
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          id?: string
          job_id?: string | null
          paid_on?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "job"
            referencedColumns: ["id"]
          },
        ]
      }
      photo: {
        Row: {
          created_at: string
          description: string | null
          id: string
          job_id: string
          kind: string | null
          path: string
          taken_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          job_id: string
          kind?: string | null
          path: string
          taken_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          job_id?: string
          kind?: string | null
          path?: string
          taken_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "photo_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "job"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_price_tier: {
        Row: {
          created_at: string
          id: string
          length_cm: number
          price_net_gr: number
          profile_type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          length_cm: number
          price_net_gr: number
          profile_type: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          length_cm?: number
          price_net_gr?: number
          profile_type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      quote: {
        Row: {
          client_address: string | null
          client_email: string | null
          client_name: string | null
          client_nip: string | null
          client_phone: string | null
          created_at: string
          customer_id: string | null
          deleted_at: string | null
          discount_percent: number
          id: string
          installation_gr: number
          kind: string
          markup_percent: number
          notes: string | null
          number: string
          site_id: string | null
          status: string
          total_cost_gr: number
          total_price_gr: number
          updated_at: string
          user_id: string
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          client_address?: string | null
          client_email?: string | null
          client_name?: string | null
          client_nip?: string | null
          client_phone?: string | null
          created_at?: string
          customer_id?: string | null
          deleted_at?: string | null
          discount_percent?: number
          id?: string
          installation_gr?: number
          kind?: string
          markup_percent?: number
          notes?: string | null
          number: string
          site_id?: string | null
          status?: string
          total_cost_gr?: number
          total_price_gr?: number
          updated_at?: string
          user_id?: string
          valid_until?: string | null
        }
        Update: {
          client_address?: string | null
          client_email?: string | null
          client_name?: string | null
          client_nip?: string | null
          client_phone?: string | null
          created_at?: string
          customer_id?: string | null
          deleted_at?: string | null
          discount_percent?: number
          id?: string
          installation_gr?: number
          kind?: string
          markup_percent?: number
          notes?: string | null
          number?: string
          site_id?: string | null
          status?: string
          total_cost_gr?: number
          total_price_gr?: number
          updated_at?: string
          user_id?: string
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "quote_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customer"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "site"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_client: {
        Row: {
          address: string | null
          created_at: string
          deleted_at: string | null
          email: string | null
          id: string
          is_company: boolean
          name: string
          nip: string | null
          notes: string | null
          phone: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          created_at?: string
          deleted_at?: string | null
          email?: string | null
          id?: string
          is_company?: boolean
          name: string
          nip?: string | null
          notes?: string | null
          phone?: string | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          address?: string | null
          created_at?: string
          deleted_at?: string | null
          email?: string | null
          id?: string
          is_company?: boolean
          name?: string
          nip?: string | null
          notes?: string | null
          phone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      quote_company_settings: {
        Row: {
          address: string | null
          bank_account: string | null
          created_at: string
          default_installation_gr: number
          default_markup_percent: number
          email: string | null
          footer_terms: string | null
          id: string
          logo_url: string | null
          name: string
          nip: string | null
          phone: string | null
          quote_number_prefix: string
          quote_validity_days: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          bank_account?: string | null
          created_at?: string
          default_installation_gr?: number
          default_markup_percent?: number
          email?: string | null
          footer_terms?: string | null
          id?: string
          logo_url?: string | null
          name: string
          nip?: string | null
          phone?: string | null
          quote_number_prefix?: string
          quote_validity_days?: number
          updated_at?: string
          user_id?: string
        }
        Update: {
          address?: string | null
          bank_account?: string | null
          created_at?: string
          default_installation_gr?: number
          default_markup_percent?: number
          email?: string | null
          footer_terms?: string | null
          id?: string
          logo_url?: string | null
          name?: string
          nip?: string | null
          phone?: string | null
          quote_number_prefix?: string
          quote_validity_days?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      quote_custom_item: {
        Row: {
          created_at: string
          height_cm: number | null
          id: string
          label: string
          position: number
          quantity: number
          quote_id: string
          total_gr: number
          unit: string
          unit_price_gr: number
          updated_at: string
          user_id: string
          width_cm: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          height_cm?: number | null
          id?: string
          label: string
          position?: number
          quantity?: number
          quote_id: string
          total_gr: number
          unit?: string
          unit_price_gr: number
          updated_at?: string
          user_id?: string
          width_cm?: number | null
        }
        Update: {
          created_at?: string
          height_cm?: number | null
          id?: string
          label?: string
          position?: number
          quantity?: number
          quote_id?: string
          total_gr?: number
          unit?: string
          unit_price_gr?: number
          updated_at?: string
          user_id?: string
          width_cm?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "quote_custom_item_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quote"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_module: {
        Row: {
          actual_height_cm: number
          actual_width_cm: number
          cost_breakdown_json: NonNullable<Json>
          cost_net_gr: number
          created_at: string
          display_height_cm: number | null
          display_width_cm: number | null
          finish: string
          frame_height_profile_length_cm: number
          frame_width_profile_length_cm: number
          height_cm: number
          id: string
          lamel_count: number
          lamel_length_cm: number
          okucie_material: string
          opening_id: string
          orientation: string
          position: number
          ral_color: string | null
          type: string
          uchwyt_sets: number
          updated_at: string
          user_id: string
          width_cm: number
        }
        ComputedFields: never
        Insert: {
          actual_height_cm: number
          actual_width_cm: number
          cost_breakdown_json: NonNullable<Json>
          cost_net_gr: number
          created_at?: string
          display_height_cm?: number | null
          display_width_cm?: number | null
          finish: string
          frame_height_profile_length_cm: number
          frame_width_profile_length_cm: number
          height_cm: number
          id?: string
          lamel_count: number
          lamel_length_cm: number
          okucie_material: string
          opening_id: string
          orientation: string
          position?: number
          ral_color?: string | null
          type: string
          uchwyt_sets: number
          updated_at?: string
          user_id?: string
          width_cm: number
        }
        Update: {
          actual_height_cm?: number
          actual_width_cm?: number
          cost_breakdown_json?: NonNullable<Json>
          cost_net_gr?: number
          created_at?: string
          display_height_cm?: number | null
          display_width_cm?: number | null
          finish?: string
          frame_height_profile_length_cm?: number
          frame_width_profile_length_cm?: number
          height_cm?: number
          id?: string
          lamel_count?: number
          lamel_length_cm?: number
          okucie_material?: string
          opening_id?: string
          orientation?: string
          position?: number
          ral_color?: string | null
          type?: string
          uchwyt_sets?: number
          updated_at?: string
          user_id?: string
          width_cm?: number
        }
        Relationships: [
          {
            foreignKeyName: "quote_module_opening_id_fkey"
            columns: ["opening_id"]
            isOneToOne: false
            referencedRelation: "quote_opening"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_opening: {
        Row: {
          created_at: string
          height_cm: number
          id: string
          label: string
          position: number
          quote_id: string
          rail_breakdown_json: Json | null
          sliding_bottom_profile_length_cm: number | null
          sliding_rail_cost_gr: number
          sliding_top_profile_length_cm: number | null
          updated_at: string
          user_id: string
          width_cm: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          height_cm: number
          id?: string
          label: string
          position?: number
          quote_id: string
          rail_breakdown_json?: Json | null
          sliding_bottom_profile_length_cm?: number | null
          sliding_rail_cost_gr?: number
          sliding_top_profile_length_cm?: number | null
          updated_at?: string
          user_id?: string
          width_cm: number
        }
        Update: {
          created_at?: string
          height_cm?: number
          id?: string
          label?: string
          position?: number
          quote_id?: string
          rail_breakdown_json?: Json | null
          sliding_bottom_profile_length_cm?: number | null
          sliding_rail_cost_gr?: number
          sliding_top_profile_length_cm?: number | null
          updated_at?: string
          user_id?: string
          width_cm?: number
        }
        Relationships: [
          {
            foreignKeyName: "quote_opening_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quote"
            referencedColumns: ["id"]
          },
        ]
      }
      site: {
        Row: {
          address: string | null
          city: string | null
          created_at: string
          customer_id: string
          deleted_at: string | null
          id: string
          label: string | null
          notes: string | null
          postal_code: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          city?: string | null
          created_at?: string
          customer_id: string
          deleted_at?: string | null
          id?: string
          label?: string | null
          notes?: string | null
          postal_code?: string | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          address?: string | null
          city?: string | null
          created_at?: string
          customer_id?: string
          deleted_at?: string | null
          id?: string
          label?: string | null
          notes?: string | null
          postal_code?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "site_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customer"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const
