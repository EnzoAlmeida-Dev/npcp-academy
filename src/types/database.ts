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
      account_events: {
        Row: {
          actor_id: string | null
          created_at: string
          event_type: string
          id: string
          new_value: string | null
          old_value: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          created_at?: string
          event_type: string
          id?: string
          new_value?: string | null
          old_value?: string | null
          user_id: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          event_type?: string
          id?: string
          new_value?: string | null
          old_value?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      blocks: {
        Row: {
          competency_description: string
          competency_title: string
          created_at: string
          created_by: string | null
          description: string
          id: string
          learning_path_id: string
          published_at: string | null
          sort_order: number
          status: Database["public"]["Enums"]["content_status"]
          title: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          competency_description?: string
          competency_title: string
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          learning_path_id: string
          published_at?: string | null
          sort_order?: number
          status?: Database["public"]["Enums"]["content_status"]
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          competency_description?: string
          competency_title?: string
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          learning_path_id?: string
          published_at?: string | null
          sort_order?: number
          status?: Database["public"]["Enums"]["content_status"]
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "blocks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blocks_learning_path_id_fkey"
            columns: ["learning_path_id"]
            isOneToOne: false
            referencedRelation: "learning_paths"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blocks_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      invitations: {
        Row: {
          created_at: string
          created_by: string | null
          email_normalized: string
          expires_at: string
          id: string
          membership: Database["public"]["Enums"]["membership"]
          revoked_at: string | null
          role: Database["public"]["Enums"]["user_role"]
          token_hash: string
          used_at: string | null
          used_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          email_normalized: string
          expires_at: string
          id?: string
          membership?: Database["public"]["Enums"]["membership"]
          revoked_at?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          token_hash: string
          used_at?: string | null
          used_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          email_normalized?: string
          expires_at?: string
          id?: string
          membership?: Database["public"]["Enums"]["membership"]
          revoked_at?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          token_hash?: string
          used_at?: string | null
          used_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invitations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitations_used_by_fkey"
            columns: ["used_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      items: {
        Row: {
          approval_criteria: string | null
          block_id: string | null
          created_at: string
          created_by: string | null
          id: string
          instructions: string
          item_type: Database["public"]["Enums"]["item_type"]
          learning_path_id: string | null
          module_id: string | null
          published_at: string | null
          sort_order: number
          status: Database["public"]["Enums"]["content_status"]
          title: string
          updated_at: string
          updated_by: string | null
          url: string | null
        }
        ComputedFields: never
        Insert: {
          approval_criteria?: string | null
          block_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          instructions?: string
          item_type: Database["public"]["Enums"]["item_type"]
          learning_path_id?: string | null
          module_id?: string | null
          published_at?: string | null
          sort_order?: number
          status?: Database["public"]["Enums"]["content_status"]
          title: string
          updated_at?: string
          updated_by?: string | null
          url?: string | null
        }
        Update: {
          approval_criteria?: string | null
          block_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          instructions?: string
          item_type?: Database["public"]["Enums"]["item_type"]
          learning_path_id?: string | null
          module_id?: string | null
          published_at?: string | null
          sort_order?: number
          status?: Database["public"]["Enums"]["content_status"]
          title?: string
          updated_at?: string
          updated_by?: string | null
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "items_block_id_fkey"
            columns: ["block_id"]
            isOneToOne: false
            referencedRelation: "blocks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "items_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "items_learning_path_id_fkey"
            columns: ["learning_path_id"]
            isOneToOne: false
            referencedRelation: "learning_paths"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "items_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "modules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "items_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_path_prerequisites: {
        Row: {
          applies_to: Database["public"]["Enums"]["membership"]
          created_at: string
          learning_path_id: string
          required_path_id: string
        }
        ComputedFields: never
        Insert: {
          applies_to?: Database["public"]["Enums"]["membership"]
          created_at?: string
          learning_path_id: string
          required_path_id: string
        }
        Update: {
          applies_to?: Database["public"]["Enums"]["membership"]
          created_at?: string
          learning_path_id?: string
          required_path_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_path_prerequisites_learning_path_id_fkey"
            columns: ["learning_path_id"]
            isOneToOne: false
            referencedRelation: "learning_paths"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_path_prerequisites_required_path_id_fkey"
            columns: ["required_path_id"]
            isOneToOne: false
            referencedRelation: "learning_paths"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_paths: {
        Row: {
          allowed_memberships: Database["public"]["Enums"]["membership"][]
          created_at: string
          created_by: string | null
          description: string
          id: string
          published_at: string | null
          slug: string
          sort_order: number
          status: Database["public"]["Enums"]["content_status"]
          title: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          allowed_memberships?: Database["public"]["Enums"]["membership"][]
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          published_at?: string | null
          slug: string
          sort_order?: number
          status?: Database["public"]["Enums"]["content_status"]
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          allowed_memberships?: Database["public"]["Enums"]["membership"][]
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          published_at?: string | null
          slug?: string
          sort_order?: number
          status?: Database["public"]["Enums"]["content_status"]
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "learning_paths_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_paths_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      modules: {
        Row: {
          block_id: string
          created_at: string
          created_by: string | null
          description: string
          id: string
          published_at: string | null
          sort_order: number
          status: Database["public"]["Enums"]["content_status"]
          title: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          block_id: string
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          published_at?: string | null
          sort_order?: number
          status?: Database["public"]["Enums"]["content_status"]
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          block_id?: string
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          published_at?: string | null
          sort_order?: number
          status?: Database["public"]["Enums"]["content_status"]
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "modules_block_id_fkey"
            columns: ["block_id"]
            isOneToOne: false
            referencedRelation: "blocks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "modules_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "modules_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      path_event_blocks: {
        Row: {
          block_id: string
          due_on: string
          event_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          block_id: string
          due_on: string
          event_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          block_id?: string
          due_on?: string
          event_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "path_event_blocks_block_id_fkey"
            columns: ["block_id"]
            isOneToOne: false
            referencedRelation: "blocks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "path_event_blocks_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "path_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "path_event_blocks_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      path_event_members: {
        Row: {
          added_at: string
          added_by: string | null
          event_id: string
          removed_at: string | null
          removed_by: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          added_by?: string | null
          event_id: string
          removed_at?: string | null
          removed_by?: string | null
          user_id: string
        }
        Update: {
          added_at?: string
          added_by?: string | null
          event_id?: string
          removed_at?: string | null
          removed_by?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "path_event_members_added_by_fkey"
            columns: ["added_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "path_event_members_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "path_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "path_event_members_removed_by_fkey"
            columns: ["removed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "path_event_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      path_events: {
        Row: {
          closed_on: string | null
          created_at: string
          created_by: string | null
          ends_on: string
          id: string
          learning_path_id: string
          name: string
          starts_on: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          closed_on?: string | null
          created_at?: string
          created_by?: string | null
          ends_on: string
          id?: string
          learning_path_id: string
          name: string
          starts_on: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          closed_on?: string | null
          created_at?: string
          created_by?: string | null
          ends_on?: string
          id?: string
          learning_path_id?: string
          name?: string
          starts_on?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "path_events_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "path_events_learning_path_id_fkey"
            columns: ["learning_path_id"]
            isOneToOne: false
            referencedRelation: "learning_paths"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "path_events_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          activated_at: string | null
          created_at: string
          disabled_at: string | null
          display_name: string | null
          id: string
          membership: Database["public"]["Enums"]["membership"]
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activated_at?: string | null
          created_at?: string
          disabled_at?: string | null
          display_name?: string | null
          id: string
          membership?: Database["public"]["Enums"]["membership"]
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Update: {
          activated_at?: string | null
          created_at?: string
          disabled_at?: string | null
          display_name?: string | null
          id?: string
          membership?: Database["public"]["Enums"]["membership"]
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_access_path: { Args: { p_path_id: string }; Returns: boolean }
      can_be_designated: {
        Args: { p_path_id: string; p_user_id: string }
        Returns: boolean
      }
      change_user_role: {
        Args: {
          p_role: Database["public"]["Enums"]["user_role"]
          p_user_id: string
        }
        Returns: Database["public"]["Enums"]["user_role"]
      }
      consume_invitation: {
        Args: { p_token_hash: string; p_user_id: string }
        Returns: {
          activated: boolean
          role: Database["public"]["Enums"]["user_role"]
        }[]
      }
      content_drafts_under: {
        Args: { p_id: string; p_kind: string }
        Returns: {
          id: string
          item_type: Database["public"]["Enums"]["item_type"]
          kind: string
          title: string
        }[]
      }
      current_membership: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["membership"]
      }
      current_profile_role: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["user_role"]
      }
      event_last_day: {
        Args: { p_closed_on: string; p_ends_on: string }
        Returns: string
      }
      event_overlap_name: {
        Args: {
          p_event_id: string
          p_last_day: string
          p_path_id: string
          p_starts_on: string
          p_user_id: string
        }
        Returns: string
      }
      get_invitation_info: {
        Args: { p_token_hash: string }
        Returns: {
          email_normalized: string
          is_expired: boolean
          is_revoked: boolean
          is_used: boolean
          role: Database["public"]["Enums"]["user_role"]
        }[]
      }
      get_my_account_status: {
        Args: Record<PropertyKey, never>
        Returns: {
          activated: boolean
          disabled: boolean
        }[]
      }
      has_role_at_least: {
        Args: { p_required: Database["public"]["Enums"]["user_role"] }
        Returns: boolean
      }
      is_content_editor: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_path_completed: {
        Args: { p_path_id: string; p_user_id: string }
        Returns: boolean
      }
      is_user_active: { Args: { p_user_id: string }; Returns: boolean }
      item_parent_visible: {
        Args: { p_block_id: string; p_module_id: string; p_path_id: string }
        Returns: boolean
      }
      list_catalog: {
        Args: Record<PropertyKey, never>
        Returns: {
          accessible: boolean
          description: string
          id: string
          missing_prerequisites: string[]
          slug: string
          title: string
        }[]
      }
      list_event_people: {
        Args: { p_event_id: string }
        Returns: {
          added_at: string
          conflict_event: string
          designated: boolean
          display_name: string
          eligible: boolean
          email: string
          membership: Database["public"]["Enums"]["membership"]
          removed_at: string
          role: Database["public"]["Enums"]["user_role"]
          user_id: string
        }[]
      }
      list_users_for_admin: {
        Args: Record<PropertyKey, never>
        Returns: {
          activated_at: string
          disabled_at: string
          display_name: string
          email: string
          id: string
          membership: Database["public"]["Enums"]["membership"]
          role: Database["public"]["Enums"]["user_role"]
        }[]
      }
      lock_managers_and_authorize: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      lock_path_events: { Args: { p_path_id: string }; Returns: undefined }
      my_current_events: {
        Args: Record<PropertyKey, never>
        Returns: {
          block_dues: Json
          ends_on: string
          event_id: string
          learning_path_id: string
          name: string
          starts_on: string
        }[]
      }
      other_active_managers: { Args: { p_user_id: string }; Returns: number }
      publish_content: {
        Args: { p_id: string; p_kind: string }
        Returns: number
      }
      revoke_invitation: { Args: { p_invitation_id: string }; Returns: boolean }
      role_rank: {
        Args: { p_role: Database["public"]["Enums"]["user_role"] }
        Returns: number
      }
      set_display_name: { Args: { p_display_name: string }; Returns: string }
      set_user_disabled: {
        Args: { p_disabled: boolean; p_user_id: string }
        Returns: boolean
      }
      set_user_membership: {
        Args: {
          p_membership: Database["public"]["Enums"]["membership"]
          p_user_id: string
        }
        Returns: Database["public"]["Enums"]["membership"]
      }
      today_sao_paulo: { Args: Record<PropertyKey, never>; Returns: string }
      user_can_access_path: {
        Args: { p_path_id: string; p_user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      content_status: "draft" | "published" | "archived"
      item_type:
        | "video"
        | "open_question"
        | "link_submission"
        | "block_final"
        | "path_final"
      membership: "trainee" | "efetivado"
      user_role: "member" | "reviewer" | "manager"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      content_status: ["draft", "published", "archived"],
      item_type: [
        "video",
        "open_question",
        "link_submission",
        "block_final",
        "path_final",
      ],
      membership: ["trainee", "efetivado"],
      user_role: ["member", "reviewer", "manager"],
    },
  },
} as const
