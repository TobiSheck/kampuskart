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
      marketplace_settings: {
        Row: {
          account_name: string
          account_number: string
          bank_name: string
          delivery_fee: number
          fee_percent: number
          id: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_name?: string
          account_number?: string
          bank_name?: string
          delivery_fee?: number
          fee_percent?: number
          id?: number
          updated_at?: string
        }
        Update: {
          account_name?: string
          account_number?: string
          bank_name?: string
          delivery_fee?: number
          fee_percent?: number
          id?: number
          updated_at?: string
        }
        Relationships: []
      }
      order_items: {
        Row: {
          category: string
          id: string
          name: string
          order_id: string
          price: number
          product_id: string | null
          quantity: number
        }
        ComputedFields: never
        Insert: {
          category?: string
          id?: string
          name: string
          order_id: string
          price: number
          product_id?: string | null
          quantity: number
        }
        Update: {
          category?: string
          id?: string
          name?: string
          order_id?: string
          price?: number
          product_id?: string | null
          quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          buyer_id: string
          buyer_name: string
          cancelled_reason: string | null
          code: string
          completed_at: string | null
          created_at: string
          delivery_address: string | null
          delivery_fee: number
          discount: number
          fee_amount: number | null
          fulfilment: string
          id: string
          payment_note: string | null
          payment_submitted_at: string | null
          payment_verified_at: string | null
          payout_amount: number | null
          payout_recorded_at: string | null
          payout_reference: string | null
          phone: string
          pickup_point_id: string | null
          pickup_point_name: string | null
          ready_at: string | null
          rider_id: string | null
          rider_name: string | null
          rider_phone: string | null
          shop_id: string
          status: string
          subtotal: number
          total: number
          transfer_reference: string | null
          university_id: string
        }
        ComputedFields: never
        Insert: {
          buyer_id: string
          buyer_name?: string
          cancelled_reason?: string | null
          code?: string
          completed_at?: string | null
          created_at?: string
          delivery_address?: string | null
          delivery_fee?: number
          discount?: number
          fee_amount?: number | null
          fulfilment: string
          id?: string
          payment_note?: string | null
          payment_submitted_at?: string | null
          payment_verified_at?: string | null
          payout_amount?: number | null
          payout_recorded_at?: string | null
          payout_reference?: string | null
          phone?: string
          pickup_point_id?: string | null
          pickup_point_name?: string | null
          ready_at?: string | null
          rider_id?: string | null
          rider_name?: string | null
          rider_phone?: string | null
          shop_id: string
          status?: string
          subtotal: number
          total: number
          transfer_reference?: string | null
          university_id: string
        }
        Update: {
          buyer_id?: string
          buyer_name?: string
          cancelled_reason?: string | null
          code?: string
          completed_at?: string | null
          created_at?: string
          delivery_address?: string | null
          delivery_fee?: number
          discount?: number
          fee_amount?: number | null
          fulfilment?: string
          id?: string
          payment_note?: string | null
          payment_submitted_at?: string | null
          payment_verified_at?: string | null
          payout_amount?: number | null
          payout_recorded_at?: string | null
          payout_reference?: string | null
          phone?: string
          pickup_point_id?: string | null
          pickup_point_name?: string | null
          ready_at?: string | null
          rider_id?: string | null
          rider_name?: string | null
          rider_phone?: string | null
          shop_id?: string
          status?: string
          subtotal?: number
          total?: number
          transfer_reference?: string | null
          university_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_pickup_point_id_fkey"
            columns: ["pickup_point_id"]
            isOneToOne: false
            referencedRelation: "pickup_points"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_rider_id_fkey"
            columns: ["rider_id"]
            isOneToOne: false
            referencedRelation: "riders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      pickup_points: {
        Row: {
          created_at: string
          details: string
          id: string
          is_active: boolean
          name: string
          university_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: string
          id?: string
          is_active?: boolean
          name: string
          university_id: string
        }
        Update: {
          created_at?: string
          details?: string
          id?: string
          is_active?: boolean
          name?: string
          university_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pickup_points_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          badge: string | null
          category: string
          created_at: string
          description: string
          id: string
          image_url: string | null
          is_active: boolean
          is_preview: boolean
          name: string
          preview_vendor: string | null
          price: number
          shop_id: string | null
          stock: number
          unit_note: string
          university_id: string | null
        }
        ComputedFields: never
        Insert: {
          badge?: string | null
          category: string
          created_at?: string
          description?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_preview?: boolean
          name: string
          preview_vendor?: string | null
          price: number
          shop_id?: string | null
          stock?: number
          unit_note?: string
          university_id?: string | null
        }
        Update: {
          badge?: string | null
          category?: string
          created_at?: string
          description?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_preview?: boolean
          name?: string
          preview_vendor?: string | null
          price?: number
          shop_id?: string | null
          stock?: number
          unit_note?: string
          university_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "products_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          id: string
          phone: string | null
          university_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          id?: string
          phone?: string | null
          university_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          id?: string
          phone?: string | null
          university_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          buyer_id: string
          buyer_name: string
          comment: string
          created_at: string
          id: string
          order_item_id: string
          product_id: string | null
          rating: number
          shop_id: string
        }
        ComputedFields: never
        Insert: {
          buyer_id: string
          buyer_name?: string
          comment?: string
          created_at?: string
          id?: string
          order_item_id: string
          product_id?: string | null
          rating: number
          shop_id: string
        }
        Update: {
          buyer_id?: string
          buyer_name?: string
          comment?: string
          created_at?: string
          id?: string
          order_item_id?: string
          product_id?: string | null
          rating?: number
          shop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: true
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      riders: {
        Row: {
          company: string
          created_at: string
          id: string
          is_active: boolean
          name: string
          phone: string
          university_id: string
          vehicle_note: string
        }
        ComputedFields: never
        Insert: {
          company?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          phone: string
          university_id: string
          vehicle_note?: string
        }
        Update: {
          company?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          phone?: string
          university_id?: string
          vehicle_note?: string
        }
        Relationships: [
          {
            foreignKeyName: "riders_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_items: {
        Row: {
          created_at: string
          id: string
          product_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          product_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          product_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_private: {
        Row: {
          identity_ref: string
          payout_account_name: string
          payout_account_number: string
          payout_bank: string
          phone: string
          shop_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          identity_ref?: string
          payout_account_name?: string
          payout_account_number?: string
          payout_bank?: string
          phone?: string
          shop_id: string
          updated_at?: string
        }
        Update: {
          identity_ref?: string
          payout_account_name?: string
          payout_account_number?: string
          payout_bank?: string
          phone?: string
          shop_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_private_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: true
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_requests: {
        Row: {
          brands: string
          budget: number | null
          contact_name: string
          created_at: string
          id: string
          items: string
          operator_note: string | null
          phone: string
          status: string
          university_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          brands?: string
          budget?: number | null
          contact_name?: string
          created_at?: string
          id?: string
          items: string
          operator_note?: string | null
          phone: string
          status?: string
          university_id: string
          user_id: string
        }
        Update: {
          brands?: string
          budget?: number | null
          contact_name?: string
          created_at?: string
          id?: string
          items?: string
          operator_note?: string | null
          phone?: string
          status?: string
          university_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_requests_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      shops: {
        Row: {
          created_at: string
          description: string
          id: string
          name: string
          owner_id: string
          review_note: string | null
          status: string
          student_verified: boolean
          university_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          id?: string
          name: string
          owner_id: string
          review_note?: string | null
          status?: string
          student_verified?: boolean
          university_id: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          name?: string
          owner_id?: string
          review_note?: string | null
          status?: string
          student_verified?: boolean
          university_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shops_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      student_verifications: {
        Row: {
          created_at: string
          full_name: string
          id: string
          matric_number: string
          review_note: string | null
          reviewed_at: string | null
          school_email: string
          status: string
          university_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name?: string
          id?: string
          matric_number: string
          review_note?: string | null
          reviewed_at?: string | null
          school_email?: string
          status?: string
          university_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          matric_number?: string
          review_note?: string | null
          reviewed_at?: string | null
          school_email?: string
          status?: string
          university_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_verifications_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      universities: {
        Row: {
          campus: string
          city: string
          created_at: string
          id: string
          name: string
          requested_by: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          campus?: string
          city?: string
          created_at?: string
          id?: string
          name: string
          requested_by?: string | null
          status?: string
        }
        Update: {
          campus?: string
          city?: string
          created_at?: string
          id?: string
          name?: string
          requested_by?: string | null
          status?: string
        }
        Relationships: []
      }
      university_waitlist: {
        Row: {
          created_at: string
          id: string
          university_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          university_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          university_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "university_waitlist_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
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
      product_ratings: {
        Row: {
          average: number | null
          product_id: string | null
          review_count: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      decrement_stock: {
        Args: { _product: string; _qty: number }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      restore_stock: {
        Args: { _product: string; _qty: number }
        Returns: undefined
      }
      university_demand: {
        Args: Record<PropertyKey, never>
        Returns: {
          university_id: string
          waiting: number
        }[]
      }
    }
    Enums: {
      app_role: "operator"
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
      app_role: ["operator"],
    },
  },
} as const
