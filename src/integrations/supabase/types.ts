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
      affiliate_clicks: {
        Row: {
          clicked_at: string
          id: number
          product_id: string | null
          referrer: string | null
          store_id: string | null
          ua: string | null
        }
        ComputedFields: never
        Insert: {
          clicked_at?: string
          id?: number
          product_id?: string | null
          referrer?: string | null
          store_id?: string | null
          ua?: string | null
        }
        Update: {
          clicked_at?: string
          id?: number
          product_id?: string | null
          referrer?: string | null
          store_id?: string | null
          ua?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "affiliate_clicks_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "affiliate_clicks_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      banners: {
        Row: {
          active: boolean
          button_link: string | null
          button_text: string | null
          created_at: string
          device: string
          ends_at: string | null
          focal_x: number
          focal_y: number
          id: string
          image_url: string | null
          mobile_image_url: string | null
          priority: number
          starts_at: string | null
          subtitle: string | null
          title: string | null
          updated_at: string
          zoom: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          button_link?: string | null
          button_text?: string | null
          created_at?: string
          device?: string
          ends_at?: string | null
          focal_x?: number
          focal_y?: number
          id?: string
          image_url?: string | null
          mobile_image_url?: string | null
          priority?: number
          starts_at?: string | null
          subtitle?: string | null
          title?: string | null
          updated_at?: string
          zoom?: number
        }
        Update: {
          active?: boolean
          button_link?: string | null
          button_text?: string | null
          created_at?: string
          device?: string
          ends_at?: string | null
          focal_x?: number
          focal_y?: number
          id?: string
          image_url?: string | null
          mobile_image_url?: string | null
          priority?: number
          starts_at?: string | null
          subtitle?: string | null
          title?: string | null
          updated_at?: string
          zoom?: number
        }
        Relationships: []
      }
      categories: {
        Row: {
          active: boolean
          color: string | null
          created_at: string
          description: string | null
          icon: string | null
          id: string
          image_url: string | null
          name: string
          seo_description: string | null
          seo_title: string | null
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          color?: string | null
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          image_url?: string | null
          name: string
          seo_description?: string | null
          seo_title?: string | null
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          color?: string | null
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          image_url?: string | null
          name?: string
          seo_description?: string | null
          seo_title?: string | null
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      coupons: {
        Row: {
          active: boolean
          affiliate_url: string | null
          code: string
          created_at: string
          description: string | null
          discount_text: string | null
          expires_at: string | null
          id: string
          starts_at: string | null
          store_id: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          affiliate_url?: string | null
          code: string
          created_at?: string
          description?: string | null
          discount_text?: string | null
          expires_at?: string | null
          id?: string
          starts_at?: string | null
          store_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          affiliate_url?: string | null
          code?: string
          created_at?: string
          description?: string | null
          discount_text?: string | null
          expires_at?: string | null
          id?: string
          starts_at?: string | null
          store_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "coupons_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_integrations: {
        Row: {
          created_at: string
          credentials: NonNullable<Json>
          enabled: boolean
          last_checked_at: string | null
          last_error: string | null
          marketplace: string
          status: string
          updated_at: string
          webhook_url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credentials?: NonNullable<Json>
          enabled?: boolean
          last_checked_at?: string | null
          last_error?: string | null
          marketplace: string
          status?: string
          updated_at?: string
          webhook_url?: string | null
        }
        Update: {
          created_at?: string
          credentials?: NonNullable<Json>
          enabled?: boolean
          last_checked_at?: string | null
          last_error?: string | null
          marketplace?: string
          status?: string
          updated_at?: string
          webhook_url?: string | null
        }
        Relationships: []
      }
      menu_items: {
        Row: {
          created_at: string
          id: string
          label: string
          menu_id: string
          parent_id: string | null
          sort_order: number
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          label: string
          menu_id: string
          parent_id?: string | null
          sort_order?: number
          url: string
        }
        Update: {
          created_at?: string
          id?: string
          label?: string
          menu_id?: string
          parent_id?: string | null
          sort_order?: number
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "menu_items_menu_id_fkey"
            columns: ["menu_id"]
            isOneToOne: false
            referencedRelation: "menus"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "menu_items_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
        ]
      }
      menus: {
        Row: {
          created_at: string
          id: string
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          slug: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      newsletter_subscribers: {
        Row: {
          created_at: string
          email: string
          id: string
          source_page: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          source_page?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          source_page?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      pages: {
        Row: {
          content: string | null
          created_at: string
          id: string
          seo_description: string | null
          seo_title: string | null
          slug: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content?: string | null
          created_at?: string
          id?: string
          seo_description?: string | null
          seo_title?: string | null
          slug: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          content?: string | null
          created_at?: string
          id?: string
          seo_description?: string | null
          seo_title?: string | null
          slug?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      posts: {
        Row: {
          author_id: string | null
          content: string | null
          cover_url: string | null
          created_at: string
          excerpt: string | null
          id: string
          published_at: string | null
          seo_description: string | null
          seo_title: string | null
          slug: string
          status: string
          tags: NonNullable<Json>
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          content?: string | null
          cover_url?: string | null
          created_at?: string
          excerpt?: string | null
          id?: string
          published_at?: string | null
          seo_description?: string | null
          seo_title?: string | null
          slug: string
          status?: string
          tags?: NonNullable<Json>
          title: string
          updated_at?: string
        }
        Update: {
          author_id?: string | null
          content?: string | null
          cover_url?: string | null
          created_at?: string
          excerpt?: string | null
          id?: string
          published_at?: string | null
          seo_description?: string | null
          seo_title?: string | null
          slug?: string
          status?: string
          tags?: NonNullable<Json>
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      product_imports: {
        Row: {
          created_at: string
          created_by: string | null
          duration_ms: number | null
          error: string | null
          finished_at: string | null
          id: string
          marketplace: string | null
          method: string
          product_id: string | null
          status: string
          title: string | null
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          duration_ms?: number | null
          error?: string | null
          finished_at?: string | null
          id?: string
          marketplace?: string | null
          method?: string
          product_id?: string | null
          status?: string
          title?: string | null
          url: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          duration_ms?: number | null
          error?: string | null
          finished_at?: string | null
          id?: string
          marketplace?: string | null
          method?: string
          product_id?: string | null
          status?: string
          title?: string | null
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_imports_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          affiliate_url: string
          auto_sync: boolean
          availability: string | null
          badges: NonNullable<Json>
          brand: string | null
          button_color: string | null
          button_text: string | null
          category_id: string | null
          clicks_count: number
          cons: NonNullable<Json>
          coupon: string | null
          created_at: string
          description: string | null
          features: NonNullable<Json>
          gallery: NonNullable<Json>
          id: string
          image_url: string | null
          is_bestseller: boolean
          is_featured: boolean
          is_hot: boolean
          is_new: boolean
          is_trending: boolean
          last_synced_at: string | null
          marketplace: string | null
          meta_image: string | null
          name: string
          old_price: number | null
          price: number
          pros: NonNullable<Json>
          published_at: string | null
          rating: number | null
          reviews: number | null
          seller: string | null
          seo_description: string | null
          seo_title: string | null
          short_description: string | null
          slug: string
          source_url: string | null
          specs: NonNullable<Json>
          status: string
          store_id: string | null
          sync_fields: NonNullable<Json>
          sync_frequency: string
          tags: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          affiliate_url: string
          auto_sync?: boolean
          availability?: string | null
          badges?: NonNullable<Json>
          brand?: string | null
          button_color?: string | null
          button_text?: string | null
          category_id?: string | null
          clicks_count?: number
          cons?: NonNullable<Json>
          coupon?: string | null
          created_at?: string
          description?: string | null
          features?: NonNullable<Json>
          gallery?: NonNullable<Json>
          id?: string
          image_url?: string | null
          is_bestseller?: boolean
          is_featured?: boolean
          is_hot?: boolean
          is_new?: boolean
          is_trending?: boolean
          last_synced_at?: string | null
          marketplace?: string | null
          meta_image?: string | null
          name: string
          old_price?: number | null
          price?: number
          pros?: NonNullable<Json>
          published_at?: string | null
          rating?: number | null
          reviews?: number | null
          seller?: string | null
          seo_description?: string | null
          seo_title?: string | null
          short_description?: string | null
          slug: string
          source_url?: string | null
          specs?: NonNullable<Json>
          status?: string
          store_id?: string | null
          sync_fields?: NonNullable<Json>
          sync_frequency?: string
          tags?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          affiliate_url?: string
          auto_sync?: boolean
          availability?: string | null
          badges?: NonNullable<Json>
          brand?: string | null
          button_color?: string | null
          button_text?: string | null
          category_id?: string | null
          clicks_count?: number
          cons?: NonNullable<Json>
          coupon?: string | null
          created_at?: string
          description?: string | null
          features?: NonNullable<Json>
          gallery?: NonNullable<Json>
          id?: string
          image_url?: string | null
          is_bestseller?: boolean
          is_featured?: boolean
          is_hot?: boolean
          is_new?: boolean
          is_trending?: boolean
          last_synced_at?: string | null
          marketplace?: string | null
          meta_image?: string | null
          name?: string
          old_price?: number | null
          price?: number
          pros?: NonNullable<Json>
          published_at?: string | null
          rating?: number | null
          reviews?: number | null
          seller?: string | null
          seo_description?: string | null
          seo_title?: string | null
          short_description?: string | null
          slug?: string
          source_url?: string | null
          specs?: NonNullable<Json>
          status?: string
          store_id?: string | null
          sync_fields?: NonNullable<Json>
          sync_frequency?: string
          tags?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      settings: {
        Row: {
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      stores: {
        Row: {
          active: boolean
          affiliate_base_url: string | null
          brand_color: string | null
          created_at: string
          id: string
          logo_url: string | null
          name: string
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          affiliate_base_url?: string | null
          brand_color?: string | null
          created_at?: string
          id?: string
          logo_url?: string | null
          name: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          affiliate_base_url?: string | null
          brand_color?: string | null
          created_at?: string
          id?: string
          logo_url?: string | null
          name?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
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
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "editor" | "viewer"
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
      app_role: ["admin", "editor", "viewer"],
    },
  },
} as const
