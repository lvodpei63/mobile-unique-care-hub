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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      activity_log: {
        Row: {
          action: string
          actor_email: string | null
          actor_id: string | null
          changes: NonNullable<Json>
          created_at: string
          id: number
          record_id: string | null
          summary: string
          table_name: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_email?: string | null
          actor_id?: string | null
          changes?: NonNullable<Json>
          created_at?: string
          id?: never
          record_id?: string | null
          summary?: string
          table_name: string
        }
        Update: {
          action?: string
          actor_email?: string | null
          actor_id?: string | null
          changes?: NonNullable<Json>
          created_at?: string
          id?: never
          record_id?: string | null
          summary?: string
          table_name?: string
        }
        Relationships: []
      }
      order_costs: {
        Row: {
          created_at: string
          order_id: string
          total_cost: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          order_id: string
          total_cost?: number | null
        }
        Update: {
          created_at?: string
          order_id?: string
          total_cost?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "order_costs_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          address: string
          city: string
          created_at: string
          customer_name: string
          id: string
          items: NonNullable<Json>
          note: string
          payment_status: string
          phone: string
          shipping_status: string
          status: string
          total: number
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string
          city?: string
          created_at?: string
          customer_name: string
          id?: string
          items?: NonNullable<Json>
          note?: string
          payment_status?: string
          phone: string
          shipping_status?: string
          status?: string
          total?: number
          user_id?: string | null
        }
        Update: {
          address?: string
          city?: string
          created_at?: string
          customer_name?: string
          id?: string
          items?: NonNullable<Json>
          note?: string
          payment_status?: string
          phone?: string
          shipping_status?: string
          status?: string
          total?: number
          user_id?: string | null
        }
        Relationships: []
      }
      product_costs: {
        Row: {
          product_id: string
          purchase_price: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          product_id: string
          purchase_price?: number
          updated_at?: string
        }
        Update: {
          product_id?: string
          purchase_price?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_costs_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: true
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          active: boolean
          brand: string
          category: string
          condition: string
          created_at: string
          description: string
          featured: boolean
          id: string
          image_url: string | null
          name: string
          old_price: number | null
          price: number
          stock: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          brand?: string
          category?: string
          condition?: string
          created_at?: string
          description?: string
          featured?: boolean
          id?: string
          image_url?: string | null
          name: string
          old_price?: number | null
          price?: number
          stock?: number
        }
        Update: {
          active?: boolean
          brand?: string
          category?: string
          condition?: string
          created_at?: string
          description?: string
          featured?: boolean
          id?: string
          image_url?: string | null
          name?: string
          old_price?: number | null
          price?: number
          stock?: number
        }
        Relationships: []
      }
      repair_prices: {
        Row: {
          active: boolean
          brand: string
          created_at: string
          duration: string
          id: string
          model: string
          price: number
          service: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          brand: string
          created_at?: string
          duration?: string
          id?: string
          model: string
          price?: number
          service: string
        }
        Update: {
          active?: boolean
          brand?: string
          created_at?: string
          duration?: string
          id?: string
          model?: string
          price?: number
          service?: string
        }
        Relationships: []
      }
      repairs: {
        Row: {
          address: string
          admin_note: string
          brand: string
          created_at: string
          customer_name: string
          delivery_method: string
          estimated_price: number | null
          id: string
          issue: string
          model: string
          phone: string
          status: string
          technician_note: string
          tracking_code: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string
          admin_note?: string
          brand: string
          created_at?: string
          customer_name: string
          delivery_method?: string
          estimated_price?: number | null
          id?: string
          issue: string
          model: string
          phone: string
          status?: string
          technician_note?: string
          tracking_code: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          address?: string
          admin_note?: string
          brand?: string
          created_at?: string
          customer_name?: string
          delivery_method?: string
          estimated_price?: number | null
          id?: string
          issue?: string
          model?: string
          phone?: string
          status?: string
          technician_note?: string
          tracking_code?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      staff_permissions: {
        Row: {
          created_at: string
          granted_by: string | null
          permission: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          granted_by?: string | null
          permission: string
          user_id: string
        }
        Update: {
          created_at?: string
          granted_by?: string | null
          permission?: string
          user_id?: string
        }
        Relationships: []
      }
      store_settings: {
        Row: {
          address: string
          banners: NonNullable<Json>
          free_shipping_over: number | null
          hours: string
          id: number
          instagram: string
          order_methods: NonNullable<Json>
          phone: string
          promo_text: string
          shipping_fee: number
          shipping_note: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          banners?: NonNullable<Json>
          free_shipping_over?: number | null
          hours?: string
          id?: number
          instagram?: string
          order_methods?: NonNullable<Json>
          phone?: string
          promo_text?: string
          shipping_fee?: number
          shipping_note?: string
          updated_at?: string
        }
        Update: {
          address?: string
          banners?: NonNullable<Json>
          free_shipping_over?: number | null
          hours?: string
          id?: number
          instagram?: string
          order_methods?: NonNullable<Json>
          phone?: string
          promo_text?: string
          shipping_fee?: number
          shipping_note?: string
          updated_at?: string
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
      admin_customers: {
        Args: Record<PropertyKey, never>
        Returns: {
          history: Json
          last_activity: string
          name: string
          orders: number
          phone: string
          repairs: number
          spent: number
        }[]
      }
      create_order: {
        Args: {
          _address: string
          _city: string
          _items: Json
          _name: string
          _note: string
          _phone: string
        }
        Returns: string
      }
      create_repair: {
        Args: {
          _address: string
          _brand: string
          _issue: string
          _method: string
          _model: string
          _name: string
          _phone: string
        }
        Returns: string
      }
      has_permission: {
        Args: { _perm: string; _user_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      list_staff: {
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
          permissions: string[]
          user_id: string
        }[]
      }
      management_report: { Args: { _days: number }; Returns: Json }
      my_access: { Args: Record<PropertyKey, never>; Returns: Json }
      my_records: { Args: Record<PropertyKey, never>; Returns: Json }
      set_staff_permissions: {
        Args: { _email: string; _permissions: string[] }
        Returns: string
      }
      track_repair: {
        Args: { _code: string; _phone: string }
        Returns: {
          admin_note: string
          brand: string
          created_at: string
          delivery_method: string
          estimated_price: number
          issue: string
          model: string
          status: string
          tracking_code: string
          updated_at: string
        }[]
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
