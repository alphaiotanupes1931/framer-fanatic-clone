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
      activation_rsvps: {
        Row: {
          activation_id: string
          created_at: string
          event_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activation_id: string
          created_at?: string
          event_id: string
          id?: string
          user_id: string
        }
        Update: {
          activation_id?: string
          created_at?: string
          event_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "activation_rsvps_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activation_rsvps_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activation_rsvps_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
        ]
      }
      artist_inquiries: {
        Row: {
          artist_id: string
          created_at: string
          id: string
          intent: string
          message: string
          sender_email: string
          sender_id: string | null
          sender_name: string
        }
        ComputedFields: never
        Insert: {
          artist_id: string
          created_at?: string
          id?: string
          intent: string
          message: string
          sender_email: string
          sender_id?: string | null
          sender_name: string
        }
        Update: {
          artist_id?: string
          created_at?: string
          id?: string
          intent?: string
          message?: string
          sender_email?: string
          sender_id?: string | null
          sender_name?: string
        }
        Relationships: []
      }
      attendance_visibility: {
        Row: {
          event_id: string
          user_id: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          event_id: string
          user_id: string
          visibility?: string
        }
        Update: {
          event_id?: string
          user_id?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_visibility_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      close_friends: {
        Row: {
          created_at: string
          friend_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          friend_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          friend_id?: string
          user_id?: string
        }
        Relationships: []
      }
      content_reports: {
        Row: {
          content_id: string
          content_type: string
          created_at: string
          details: string | null
          id: string
          reason: string
          reporter_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          content_id: string
          content_type: string
          created_at?: string
          details?: string | null
          id?: string
          reason: string
          reporter_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Update: {
          content_id?: string
          content_type?: string
          created_at?: string
          details?: string | null
          id?: string
          reason?: string
          reporter_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Relationships: []
      }
      conversation_members: {
        Row: {
          cleared_at: string | null
          conversation_id: string
          joined_at: string
          last_read_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cleared_at?: string | null
          conversation_id: string
          joined_at?: string
          last_read_at?: string
          user_id: string
        }
        Update: {
          cleared_at?: string | null
          conversation_id?: string
          joined_at?: string
          last_read_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_members_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          cleared_at_a: string | null
          cleared_at_b: string | null
          created_at: string
          created_by: string | null
          id: string
          image_url: string | null
          is_group: boolean
          last_message_at: string
          last_message_preview: string | null
          last_read_at_a: string
          last_read_at_b: string
          title: string | null
          user_a: string | null
          user_b: string | null
        }
        ComputedFields: never
        Insert: {
          cleared_at_a?: string | null
          cleared_at_b?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          image_url?: string | null
          is_group?: boolean
          last_message_at?: string
          last_message_preview?: string | null
          last_read_at_a?: string
          last_read_at_b?: string
          title?: string | null
          user_a?: string | null
          user_b?: string | null
        }
        Update: {
          cleared_at_a?: string | null
          cleared_at_b?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          image_url?: string | null
          is_group?: boolean
          last_message_at?: string
          last_message_preview?: string | null
          last_read_at_a?: string
          last_read_at_b?: string
          title?: string | null
          user_a?: string | null
          user_b?: string | null
        }
        Relationships: []
      }
      email_audience_contacts: {
        Row: {
          audience_id: string
          created_at: string
          email: string
          id: string
          name: string | null
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          audience_id: string
          created_at?: string
          email: string
          id?: string
          name?: string | null
          owner_id: string
        }
        Update: {
          audience_id?: string
          created_at?: string
          email?: string
          id?: string
          name?: string | null
          owner_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_audience_contacts_audience_id_fkey"
            columns: ["audience_id"]
            isOneToOne: false
            referencedRelation: "email_audiences"
            referencedColumns: ["id"]
          },
        ]
      }
      email_audiences: {
        Row: {
          created_at: string
          id: string
          owner_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          owner_id: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          owner_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      ephemeral_stories: {
        Row: {
          caption: string | null
          created_at: string
          expires_at: string
          id: string
          media_type: string
          media_url: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          media_type?: string
          media_url: string
          user_id: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          media_type?: string
          media_url?: string
          user_id?: string
        }
        Relationships: []
      }
      event_comments: {
        Row: {
          content: string
          created_at: string
          event_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          event_id: string
          id?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          event_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_comments_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_likes: {
        Row: {
          created_at: string
          event_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          event_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_likes_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_promoters: {
        Row: {
          commission_rate: number
          created_at: string
          email: string
          event_id: string
          id: string
          name: string
          organizer_id: string
          promoter_user_id: string | null
          referral_code: string
          status: string
        }
        ComputedFields: never
        Insert: {
          commission_rate?: number
          created_at?: string
          email: string
          event_id: string
          id?: string
          name: string
          organizer_id: string
          promoter_user_id?: string | null
          referral_code?: string
          status?: string
        }
        Update: {
          commission_rate?: number
          created_at?: string
          email?: string
          event_id?: string
          id?: string
          name?: string
          organizer_id?: string
          promoter_user_id?: string | null
          referral_code?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_promoters_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_saves: {
        Row: {
          created_at: string
          event_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          event_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_saves_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          address: string | null
          also_public: boolean
          capacity: number | null
          category: string | null
          created_at: string
          deleted_at: string | null
          description: string | null
          donations_enabled: boolean
          ends_at: string | null
          festival_activation_label: string | null
          festival_activation_section: string | null
          gallery_urls: string[]
          id: string
          image_url: string | null
          is_exhibition: boolean
          is_private_org: boolean
          is_published: boolean
          latitude: number | null
          location: string | null
          longitude: number | null
          max_tickets_per_buyer: number | null
          neighborhood: string | null
          organization_id: string | null
          parent_festival_id: string | null
          price_cents: number
          pricing_mode: string | null
          programs: NonNullable<Json>
          show_tickets_remaining: boolean
          starts_at: string
          status: string
          title: string
          updated_at: string
          user_id: string
          venue_name: string | null
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          also_public?: boolean
          capacity?: number | null
          category?: string | null
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          donations_enabled?: boolean
          ends_at?: string | null
          festival_activation_label?: string | null
          festival_activation_section?: string | null
          gallery_urls?: string[]
          id?: string
          image_url?: string | null
          is_exhibition?: boolean
          is_private_org?: boolean
          is_published?: boolean
          latitude?: number | null
          location?: string | null
          longitude?: number | null
          max_tickets_per_buyer?: number | null
          neighborhood?: string | null
          organization_id?: string | null
          parent_festival_id?: string | null
          price_cents?: number
          pricing_mode?: string | null
          programs?: NonNullable<Json>
          show_tickets_remaining?: boolean
          starts_at: string
          status?: string
          title: string
          updated_at?: string
          user_id: string
          venue_name?: string | null
          video_url?: string | null
        }
        Update: {
          address?: string | null
          also_public?: boolean
          capacity?: number | null
          category?: string | null
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          donations_enabled?: boolean
          ends_at?: string | null
          festival_activation_label?: string | null
          festival_activation_section?: string | null
          gallery_urls?: string[]
          id?: string
          image_url?: string | null
          is_exhibition?: boolean
          is_private_org?: boolean
          is_published?: boolean
          latitude?: number | null
          location?: string | null
          longitude?: number | null
          max_tickets_per_buyer?: number | null
          neighborhood?: string | null
          organization_id?: string | null
          parent_festival_id?: string | null
          price_cents?: number
          pricing_mode?: string | null
          programs?: NonNullable<Json>
          show_tickets_remaining?: boolean
          starts_at?: string
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
          venue_name?: string | null
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_parent_festival_id_fkey"
            columns: ["parent_festival_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      festival_details: {
        Row: {
          accessibility: string[]
          admission_type: string | null
          age_range: string | null
          audience: string | null
          badges: string[]
          categories: string[]
          event_id: string
          expected_attendance: string | null
          experiences: NonNullable<Json>
          facebook: string | null
          faqs: NonNullable<Json>
          featured: boolean
          food: NonNullable<Json>
          footprint: string | null
          format: string | null
          garages: NonNullable<Json>
          highlights: NonNullable<Json>
          hours: string | null
          instagram: string | null
          organizer_description: string | null
          organizer_name: string | null
          organizer_website: string | null
          performers: NonNullable<Json>
          pet_policy: string | null
          price_label: string | null
          rain_or_shine: string | null
          rules: NonNullable<Json>
          schedule: NonNullable<Json>
          tagline: string | null
          tags: string[]
          ticket_url: string | null
          transit: NonNullable<Json>
          updated_at: string
          updates: NonNullable<Json>
          vendors: NonNullable<Json>
          website: string | null
        }
        ComputedFields: never
        Insert: {
          accessibility?: string[]
          admission_type?: string | null
          age_range?: string | null
          audience?: string | null
          badges?: string[]
          categories?: string[]
          event_id: string
          expected_attendance?: string | null
          experiences?: NonNullable<Json>
          facebook?: string | null
          faqs?: NonNullable<Json>
          featured?: boolean
          food?: NonNullable<Json>
          footprint?: string | null
          format?: string | null
          garages?: NonNullable<Json>
          highlights?: NonNullable<Json>
          hours?: string | null
          instagram?: string | null
          organizer_description?: string | null
          organizer_name?: string | null
          organizer_website?: string | null
          performers?: NonNullable<Json>
          pet_policy?: string | null
          price_label?: string | null
          rain_or_shine?: string | null
          rules?: NonNullable<Json>
          schedule?: NonNullable<Json>
          tagline?: string | null
          tags?: string[]
          ticket_url?: string | null
          transit?: NonNullable<Json>
          updated_at?: string
          updates?: NonNullable<Json>
          vendors?: NonNullable<Json>
          website?: string | null
        }
        Update: {
          accessibility?: string[]
          admission_type?: string | null
          age_range?: string | null
          audience?: string | null
          badges?: string[]
          categories?: string[]
          event_id?: string
          expected_attendance?: string | null
          experiences?: NonNullable<Json>
          facebook?: string | null
          faqs?: NonNullable<Json>
          featured?: boolean
          food?: NonNullable<Json>
          footprint?: string | null
          format?: string | null
          garages?: NonNullable<Json>
          highlights?: NonNullable<Json>
          hours?: string | null
          instagram?: string | null
          organizer_description?: string | null
          organizer_name?: string | null
          organizer_website?: string | null
          performers?: NonNullable<Json>
          pet_policy?: string | null
          price_label?: string | null
          rain_or_shine?: string | null
          rules?: NonNullable<Json>
          schedule?: NonNullable<Json>
          tagline?: string | null
          tags?: string[]
          ticket_url?: string | null
          transit?: NonNullable<Json>
          updated_at?: string
          updates?: NonNullable<Json>
          vendors?: NonNullable<Json>
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "festival_details_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: true
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      festival_follows: {
        Row: {
          created_at: string
          event_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          event_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "festival_follows_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "festival_follows_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "festival_follows_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
        ]
      }
      follows: {
        Row: {
          allow_dms: boolean
          created_at: string
          follower_id: string
          following_id: string
        }
        ComputedFields: never
        Insert: {
          allow_dms?: boolean
          created_at?: string
          follower_id: string
          following_id: string
        }
        Update: {
          allow_dms?: boolean
          created_at?: string
          follower_id?: string
          following_id?: string
        }
        Relationships: []
      }
      invites: {
        Row: {
          accepted_at: string | null
          accepted_user_id: string | null
          click_count: number
          clicked_at: string | null
          created_at: string
          email: string
          id: string
          invite_url: string | null
          invited_by: string | null
          token: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          accepted_user_id?: string | null
          click_count?: number
          clicked_at?: string | null
          created_at?: string
          email: string
          id?: string
          invite_url?: string | null
          invited_by?: string | null
          token?: string | null
        }
        Update: {
          accepted_at?: string | null
          accepted_user_id?: string | null
          click_count?: number
          clicked_at?: string | null
          created_at?: string
          email?: string
          id?: string
          invite_url?: string | null
          invited_by?: string | null
          token?: string | null
        }
        Relationships: []
      }
      marketplace_listings: {
        Row: {
          category: string
          condition: string
          created_at: string
          description: string | null
          id: string
          location: string | null
          neighborhood: string | null
          photos: string[]
          price_cents: number
          seller_id: string
          status: string
          title: string
          updated_at: string
          views_count: number
        }
        ComputedFields: never
        Insert: {
          category?: string
          condition?: string
          created_at?: string
          description?: string | null
          id?: string
          location?: string | null
          neighborhood?: string | null
          photos?: string[]
          price_cents?: number
          seller_id: string
          status?: string
          title: string
          updated_at?: string
          views_count?: number
        }
        Update: {
          category?: string
          condition?: string
          created_at?: string
          description?: string | null
          id?: string
          location?: string | null
          neighborhood?: string | null
          photos?: string[]
          price_cents?: number
          seller_id?: string
          status?: string
          title?: string
          updated_at?: string
          views_count?: number
        }
        Relationships: []
      }
      messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          deleted_for: string[]
          id: string
          image_url: string | null
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          deleted_for?: string[]
          id?: string
          image_url?: string | null
          sender_id: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          deleted_for?: string[]
          id?: string
          image_url?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      neighborhood_follows: {
        Row: {
          created_at: string
          id: string
          neighborhood: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          neighborhood: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          neighborhood?: string
          user_id?: string
        }
        Relationships: []
      }
      neighborhoods: {
        Row: {
          created_at: string
          id: string
          latitude: number | null
          longitude: number | null
          name: string
          region: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          name: string
          region: string
        }
        Update: {
          created_at?: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          name?: string
          region?: string
        }
        Relationships: []
      }
      notification_preferences: {
        Row: {
          email_digest: boolean
          event_reminders: boolean
          new_follower: boolean
          new_message: boolean
          post_comments: boolean
          post_likes: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          email_digest?: boolean
          event_reminders?: boolean
          new_follower?: boolean
          new_message?: boolean
          post_comments?: boolean
          post_likes?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          email_digest?: boolean
          event_reminders?: boolean
          new_follower?: boolean
          new_message?: boolean
          post_comments?: boolean
          post_likes?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          actor_id: string | null
          created_at: string
          id: string
          is_read: boolean
          message: string | null
          metadata: Json | null
          target_id: string | null
          target_type: string | null
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string | null
          metadata?: Json | null
          target_id?: string | null
          target_type?: string | null
          type: string
          user_id: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string | null
          metadata?: Json | null
          target_id?: string | null
          target_type?: string | null
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      org_visibility_audit: {
        Row: {
          actor_id: string
          created_at: string
          id: string
          new_is_public: boolean
          note: string | null
          organization_id: string
          previous_is_public: boolean | null
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          created_at?: string
          id?: string
          new_is_public: boolean
          note?: string | null
          organization_id: string
          previous_is_public?: boolean | null
        }
        Update: {
          actor_id?: string
          created_at?: string
          id?: string
          new_is_public?: boolean
          note?: string | null
          organization_id?: string
          previous_is_public?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "org_visibility_audit_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_artists: {
        Row: {
          bio: string | null
          created_at: string
          id: string
          name: string
          org_id: string
          photo_url: string | null
          portfolio_url: string | null
          sort_order: number
          updated_at: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          bio?: string | null
          created_at?: string
          id?: string
          name: string
          org_id: string
          photo_url?: string | null
          portfolio_url?: string | null
          sort_order?: number
          updated_at?: string
          website?: string | null
        }
        Update: {
          bio?: string | null
          created_at?: string
          id?: string
          name?: string
          org_id?: string
          photo_url?: string | null
          portfolio_url?: string | null
          sort_order?: number
          updated_at?: string
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organization_artists_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_artworks: {
        Row: {
          album: string | null
          album_cover: string | null
          created_at: string
          description: string | null
          dimensions: string | null
          id: string
          media_url: string
          medium: string | null
          order_index: number
          org_id: string
          product_category_id: string | null
          section: string | null
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          album?: string | null
          album_cover?: string | null
          created_at?: string
          description?: string | null
          dimensions?: string | null
          id?: string
          media_url: string
          medium?: string | null
          order_index?: number
          org_id: string
          product_category_id?: string | null
          section?: string | null
          title?: string | null
          updated_at?: string
        }
        Update: {
          album?: string | null
          album_cover?: string | null
          created_at?: string
          description?: string | null
          dimensions?: string | null
          id?: string
          media_url?: string
          medium?: string | null
          order_index?: number
          org_id?: string
          product_category_id?: string | null
          section?: string | null
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_artworks_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_artworks_product_category_id_fkey"
            columns: ["product_category_id"]
            isOneToOne: false
            referencedRelation: "organization_product_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_board_members: {
        Row: {
          bio: string | null
          created_at: string
          email: string | null
          id: string
          name: string
          org_id: string
          photo_url: string | null
          sort_order: number
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bio?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name: string
          org_id: string
          photo_url?: string | null
          sort_order?: number
          title?: string | null
          updated_at?: string
        }
        Update: {
          bio?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name?: string
          org_id?: string
          photo_url?: string | null
          sort_order?: number
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_board_members_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_comment_likes: {
        Row: {
          comment_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          comment_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_comment_likes_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "organization_comments"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_comments: {
        Row: {
          body: string
          created_at: string
          id: string
          is_muted: boolean
          media_urls: NonNullable<Json>
          org_id: string
          parent_id: string | null
          post_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          is_muted?: boolean
          media_urls?: NonNullable<Json>
          org_id: string
          parent_id?: string | null
          post_id?: string | null
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          is_muted?: boolean
          media_urls?: NonNullable<Json>
          org_id?: string
          parent_id?: string | null
          post_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_comments_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "organization_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "organization_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_documents: {
        Row: {
          created_at: string
          description: string | null
          doc_type: string
          file_name: string | null
          file_url: string
          id: string
          name: string
          org_id: string
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          doc_type?: string
          file_name?: string | null
          file_url: string
          id?: string
          name: string
          org_id: string
          uploaded_by: string
        }
        Update: {
          created_at?: string
          description?: string | null
          doc_type?: string
          file_name?: string | null
          file_url?: string
          id?: string
          name?: string
          org_id?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_documents_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_dues_payments: {
        Row: {
          amount_cents: number
          buyer_total_cents: number
          created_at: string
          id: string
          interval: string
          member_id: string
          org_id: string
          owner_id: string
          owner_net_cents: number
          period_end: string | null
          period_start: string | null
          platform_fee_cents: number
          status: string
          stripe_checkout_session_id: string | null
          stripe_fee_cents: number
          stripe_payment_intent_id: string | null
          tier_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          buyer_total_cents: number
          created_at?: string
          id?: string
          interval: string
          member_id: string
          org_id: string
          owner_id: string
          owner_net_cents: number
          period_end?: string | null
          period_start?: string | null
          platform_fee_cents: number
          status?: string
          stripe_checkout_session_id?: string | null
          stripe_fee_cents: number
          stripe_payment_intent_id?: string | null
          tier_id?: string | null
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          buyer_total_cents?: number
          created_at?: string
          id?: string
          interval?: string
          member_id?: string
          org_id?: string
          owner_id?: string
          owner_net_cents?: number
          period_end?: string | null
          period_start?: string | null
          platform_fee_cents?: number
          status?: string
          stripe_checkout_session_id?: string | null
          stripe_fee_cents?: number
          stripe_payment_intent_id?: string | null
          tier_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_dues_payments_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_dues_payments_tier_id_fkey"
            columns: ["tier_id"]
            isOneToOne: false
            referencedRelation: "organization_dues_tiers"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_dues_tiers: {
        Row: {
          amount_cents: number
          created_at: string
          description: string | null
          id: string
          interval: string
          is_active: boolean
          name: string
          org_id: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          created_at?: string
          description?: string | null
          id?: string
          interval?: string
          is_active?: boolean
          name: string
          org_id: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          description?: string | null
          id?: string
          interval?: string
          is_active?: boolean
          name?: string
          org_id?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_dues_tiers_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_exhibition_images: {
        Row: {
          caption: string | null
          created_at: string
          dimensions: string | null
          exhibition_id: string
          id: string
          media_url: string
          medium: string | null
          order_index: number
          org_id: string
          title: string | null
          updated_at: string
          year: number | null
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          created_at?: string
          dimensions?: string | null
          exhibition_id: string
          id?: string
          media_url: string
          medium?: string | null
          order_index?: number
          org_id: string
          title?: string | null
          updated_at?: string
          year?: number | null
        }
        Update: {
          caption?: string | null
          created_at?: string
          dimensions?: string | null
          exhibition_id?: string
          id?: string
          media_url?: string
          medium?: string | null
          order_index?: number
          org_id?: string
          title?: string | null
          updated_at?: string
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "organization_exhibition_images_exhibition_id_fkey"
            columns: ["exhibition_id"]
            isOneToOne: false
            referencedRelation: "organization_exhibitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_exhibition_images_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_exhibitions: {
        Row: {
          cover_url: string | null
          created_at: string
          id: string
          location: string | null
          order_index: number
          org_id: string
          statement: string | null
          subtitle: string | null
          title: string
          updated_at: string
          venue: string | null
          year_end: number | null
          year_start: number | null
        }
        ComputedFields: never
        Insert: {
          cover_url?: string | null
          created_at?: string
          id?: string
          location?: string | null
          order_index?: number
          org_id: string
          statement?: string | null
          subtitle?: string | null
          title: string
          updated_at?: string
          venue?: string | null
          year_end?: number | null
          year_start?: number | null
        }
        Update: {
          cover_url?: string | null
          created_at?: string
          id?: string
          location?: string | null
          order_index?: number
          org_id?: string
          statement?: string | null
          subtitle?: string | null
          title?: string
          updated_at?: string
          venue?: string | null
          year_end?: number | null
          year_start?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "organization_exhibitions_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_followers: {
        Row: {
          allow_dms: boolean
          created_at: string
          organization_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          allow_dms?: boolean
          created_at?: string
          organization_id: string
          user_id: string
        }
        Update: {
          allow_dms?: boolean
          created_at?: string
          organization_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_followers_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_members: {
        Row: {
          allow_dms: boolean
          created_at: string
          is_public: boolean
          organization_id: string
          requested_at: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          allow_dms?: boolean
          created_at?: string
          is_public?: boolean
          organization_id: string
          requested_at?: string
          status?: string
          user_id: string
        }
        Update: {
          allow_dms?: boolean
          created_at?: string
          is_public?: boolean
          organization_id?: string
          requested_at?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_patrons: {
        Row: {
          amount_cents: number
          canceled_at: string | null
          created_at: string
          current_period_end: string | null
          id: string
          interval: string
          organization_id: string
          patron_id: string
          started_at: string
          status: string
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          canceled_at?: string | null
          created_at?: string
          current_period_end?: string | null
          id?: string
          interval: string
          organization_id: string
          patron_id: string
          started_at?: string
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          canceled_at?: string | null
          created_at?: string
          current_period_end?: string | null
          id?: string
          interval?: string
          organization_id?: string
          patron_id?: string
          started_at?: string
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_patrons_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_patrons_patron_id_fkey"
            columns: ["patron_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_patrons_patron_id_fkey"
            columns: ["patron_id"]
            isOneToOne: false
            referencedRelation: "profiles_public"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_poll_options: {
        Row: {
          created_at: string
          id: string
          label: string
          poll_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          label: string
          poll_id: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          label?: string
          poll_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "organization_poll_options_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "organization_polls"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_poll_votes: {
        Row: {
          created_at: string
          option_id: string
          poll_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          option_id: string
          poll_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          option_id?: string
          poll_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_poll_votes_option_id_fkey"
            columns: ["option_id"]
            isOneToOne: false
            referencedRelation: "organization_poll_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_poll_votes_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "organization_polls"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_polls: {
        Row: {
          created_at: string
          created_by: string
          id: string
          is_closed: boolean
          org_id: string
          question: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          is_closed?: boolean
          org_id: string
          question: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          is_closed?: boolean
          org_id?: string
          question?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_polls_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_posts: {
        Row: {
          author_id: string
          availability: string | null
          bg_color: string | null
          body: string | null
          created_at: string
          deadline: string | null
          font_size: string | null
          id: string
          kind: string
          link_url: string | null
          media_url: string | null
          media_urls: NonNullable<Json>
          opportunity_type: string | null
          org_id: string
          tags: string[]
          text_color: string | null
          title: string
          updated_at: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          author_id: string
          availability?: string | null
          bg_color?: string | null
          body?: string | null
          created_at?: string
          deadline?: string | null
          font_size?: string | null
          id?: string
          kind: string
          link_url?: string | null
          media_url?: string | null
          media_urls?: NonNullable<Json>
          opportunity_type?: string | null
          org_id: string
          tags?: string[]
          text_color?: string | null
          title: string
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          author_id?: string
          availability?: string | null
          bg_color?: string | null
          body?: string | null
          created_at?: string
          deadline?: string | null
          font_size?: string | null
          id?: string
          kind?: string
          link_url?: string | null
          media_url?: string | null
          media_urls?: NonNullable<Json>
          opportunity_type?: string | null
          org_id?: string
          tags?: string[]
          text_color?: string | null
          title?: string
          updated_at?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organization_posts_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_price_items: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          organization_id: string
          price_cents: number | null
          price_label: string | null
          section: string | null
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          organization_id: string
          price_cents?: number | null
          price_label?: string | null
          section?: string | null
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          organization_id?: string
          price_cents?: number | null
          price_label?: string | null
          section?: string | null
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_price_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_product_categories: {
        Row: {
          cover_url: string | null
          created_at: string
          id: string
          name: string
          org_id: string
        }
        ComputedFields: never
        Insert: {
          cover_url?: string | null
          created_at?: string
          id?: string
          name: string
          org_id: string
        }
        Update: {
          cover_url?: string | null
          created_at?: string
          id?: string
          name?: string
          org_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_product_categories_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_products: {
        Row: {
          category: string | null
          contact_email: string | null
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          images: string[]
          inventory: number | null
          is_active: boolean
          name: string
          org_id: string
          pickup_address: string | null
          price_cents: number
          requires_shipping: boolean
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          contact_email?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          images?: string[]
          inventory?: number | null
          is_active?: boolean
          name: string
          org_id: string
          pickup_address?: string | null
          price_cents?: number
          requires_shipping?: boolean
          sort_order?: number
          updated_at?: string
        }
        Update: {
          category?: string | null
          contact_email?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          images?: string[]
          inventory?: number | null
          is_active?: boolean
          name?: string
          org_id?: string
          pickup_address?: string | null
          price_cents?: number
          requires_shipping?: boolean
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_products_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_releases: {
        Row: {
          cover_url: string | null
          created_at: string
          description: string | null
          id: string
          kind: string
          org_id: string
          release_date: string | null
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cover_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          kind?: string
          org_id: string
          release_date?: string | null
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          cover_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          kind?: string
          org_id?: string
          release_date?: string | null
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_releases_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_slug_aliases: {
        Row: {
          created_at: string
          old_slug: string
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          old_slug: string
          organization_id: string
        }
        Update: {
          created_at?: string
          old_slug?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_slug_aliases_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_sponsors: {
        Row: {
          blurb: string | null
          created_at: string
          id: string
          logo_url: string | null
          name: string
          org_id: string
          sort_order: number
          tier: string | null
          updated_at: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          blurb?: string | null
          created_at?: string
          id?: string
          logo_url?: string | null
          name: string
          org_id: string
          sort_order?: number
          tier?: string | null
          updated_at?: string
          website?: string | null
        }
        Update: {
          blurb?: string | null
          created_at?: string
          id?: string
          logo_url?: string | null
          name?: string
          org_id?: string
          sort_order?: number
          tier?: string | null
          updated_at?: string
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organization_sponsors_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_staff_logins: {
        Row: {
          created_at: string
          created_by: string | null
          email_verified: boolean
          id: string
          last_login_at: string | null
          organization_id: string
          password_hash: string
          password_salt: string
          staff_user_id: string | null
          updated_at: string
          username: string
          verification_code: string | null
          verification_expires_at: string | null
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          email_verified?: boolean
          id?: string
          last_login_at?: string | null
          organization_id: string
          password_hash: string
          password_salt: string
          staff_user_id?: string | null
          updated_at?: string
          username: string
          verification_code?: string | null
          verification_expires_at?: string | null
          verified_at?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          email_verified?: boolean
          id?: string
          last_login_at?: string | null
          organization_id?: string
          password_hash?: string
          password_salt?: string
          staff_user_id?: string | null
          updated_at?: string
          username?: string
          verification_code?: string | null
          verification_expires_at?: string | null
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organization_staff_logins_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_support_tiers: {
        Row: {
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          interval: string
          join_url: string | null
          name: string
          organization_id: string
          price_cents: number | null
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          interval?: string
          join_url?: string | null
          name: string
          organization_id: string
          price_cents?: number | null
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          interval?: string
          join_url?: string | null
          name?: string
          organization_id?: string
          price_cents?: number | null
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_support_tiers_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_tracks: {
        Row: {
          audio_url: string
          cover_url: string | null
          created_at: string
          duration_seconds: number | null
          id: string
          org_id: string
          release_id: string | null
          title: string
          track_number: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          audio_url: string
          cover_url?: string | null
          created_at?: string
          duration_seconds?: number | null
          id?: string
          org_id: string
          release_id?: string | null
          title: string
          track_number?: number
          updated_at?: string
        }
        Update: {
          audio_url?: string
          cover_url?: string | null
          created_at?: string
          duration_seconds?: number | null
          id?: string
          org_id?: string
          release_id?: string | null
          title?: string
          track_number?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_tracks_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_tracks_release_id_fkey"
            columns: ["release_id"]
            isOneToOne: false
            referencedRelation: "organization_releases"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_videos: {
        Row: {
          created_at: string
          description: string | null
          id: string
          org_id: string
          sort_order: number
          thumbnail_url: string | null
          title: string
          updated_at: string
          video_url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          org_id: string
          sort_order?: number
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          video_url: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          org_id?: string
          sort_order?: number
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          video_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_videos_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_vote_ballots: {
        Row: {
          choice: string
          created_at: string
          user_id: string
          vote_id: string
        }
        ComputedFields: never
        Insert: {
          choice: string
          created_at?: string
          user_id: string
          vote_id: string
        }
        Update: {
          choice?: string
          created_at?: string
          user_id?: string
          vote_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_vote_ballots_vote_id_fkey"
            columns: ["vote_id"]
            isOneToOne: false
            referencedRelation: "organization_votes"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_votes: {
        Row: {
          created_at: string
          created_by: string
          description: string | null
          ends_at: string
          id: string
          org_id: string
          starts_at: string
          title: string
          vote_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          description?: string | null
          ends_at: string
          id?: string
          org_id: string
          starts_at?: string
          title: string
          vote_type?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string | null
          ends_at?: string
          id?: string
          org_id?: string
          starts_at?: string
          title?: string
          vote_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_votes_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          access_code_hash: string | null
          address: string | null
          avatar_url: string | null
          banner_url: string | null
          bio: string | null
          business_offer: string | null
          bylaws: string | null
          created_at: string
          cv: NonNullable<Json>
          deleted_at: string | null
          email: string | null
          hidden_from_showcase: boolean
          hours: Json | null
          id: string
          is_public: boolean
          mission: string | null
          name: string
          neighborhood: string | null
          owner_id: string
          patron_monthly_cents: number | null
          patron_yearly_cents: number | null
          phone: string | null
          pinned: boolean
          pinned_at: string | null
          rules: string | null
          show_comments: boolean
          slug: string
          subcategory: string | null
          subtype: string | null
          tagline: string | null
          type: string
          updated_at: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          access_code_hash?: string | null
          address?: string | null
          avatar_url?: string | null
          banner_url?: string | null
          bio?: string | null
          business_offer?: string | null
          bylaws?: string | null
          created_at?: string
          cv?: NonNullable<Json>
          deleted_at?: string | null
          email?: string | null
          hidden_from_showcase?: boolean
          hours?: Json | null
          id?: string
          is_public?: boolean
          mission?: string | null
          name: string
          neighborhood?: string | null
          owner_id: string
          patron_monthly_cents?: number | null
          patron_yearly_cents?: number | null
          phone?: string | null
          pinned?: boolean
          pinned_at?: string | null
          rules?: string | null
          show_comments?: boolean
          slug: string
          subcategory?: string | null
          subtype?: string | null
          tagline?: string | null
          type: string
          updated_at?: string
          website?: string | null
        }
        Update: {
          access_code_hash?: string | null
          address?: string | null
          avatar_url?: string | null
          banner_url?: string | null
          bio?: string | null
          business_offer?: string | null
          bylaws?: string | null
          created_at?: string
          cv?: NonNullable<Json>
          deleted_at?: string | null
          email?: string | null
          hidden_from_showcase?: boolean
          hours?: Json | null
          id?: string
          is_public?: boolean
          mission?: string | null
          name?: string
          neighborhood?: string | null
          owner_id?: string
          patron_monthly_cents?: number | null
          patron_yearly_cents?: number | null
          phone?: string | null
          pinned?: boolean
          pinned_at?: string | null
          rules?: string | null
          show_comments?: boolean
          slug?: string
          subcategory?: string | null
          subtype?: string | null
          tagline?: string | null
          type?: string
          updated_at?: string
          website?: string | null
        }
        Relationships: []
      }
      podcast_episodes: {
        Row: {
          audio_url: string | null
          cover_url: string | null
          created_at: string
          description: string | null
          duration_seconds: number | null
          episode_number: number | null
          id: string
          published_at: string | null
          title: string
          updated_at: string
          user_id: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          audio_url?: string | null
          cover_url?: string | null
          created_at?: string
          description?: string | null
          duration_seconds?: number | null
          episode_number?: number | null
          id?: string
          published_at?: string | null
          title: string
          updated_at?: string
          user_id: string
          video_url?: string | null
        }
        Update: {
          audio_url?: string | null
          cover_url?: string | null
          created_at?: string
          description?: string | null
          duration_seconds?: number | null
          episode_number?: number | null
          id?: string
          published_at?: string | null
          title?: string
          updated_at?: string
          user_id?: string
          video_url?: string | null
        }
        Relationships: []
      }
      post_comments: {
        Row: {
          body: string
          created_at: string
          id: string
          post_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          post_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          post_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_likes: {
        Row: {
          created_at: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_saves: {
        Row: {
          created_at: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_saves_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          also_public: boolean
          bg_color: string | null
          category: string | null
          comments_count: number
          content: string
          created_at: string
          deleted_at: string | null
          excluded_user_ids: string[]
          featured: boolean
          featured_at: string | null
          font_size: string | null
          id: string
          image_url: string | null
          is_deleted: boolean
          is_pinned: boolean
          likes_count: number
          link_description: string | null
          link_image: string | null
          link_title: string | null
          link_url: string | null
          media_urls: string[]
          music_url: string | null
          neighborhood: string | null
          organization_id: string | null
          pin_order: number | null
          post_type: string
          repost_of_event_id: string | null
          repost_of_post_id: string | null
          tag: string | null
          text_color: string | null
          user_id: string
          video_url: string | null
          visibility: string
        }
        ComputedFields: never
        Insert: {
          also_public?: boolean
          bg_color?: string | null
          category?: string | null
          comments_count?: number
          content: string
          created_at?: string
          deleted_at?: string | null
          excluded_user_ids?: string[]
          featured?: boolean
          featured_at?: string | null
          font_size?: string | null
          id?: string
          image_url?: string | null
          is_deleted?: boolean
          is_pinned?: boolean
          likes_count?: number
          link_description?: string | null
          link_image?: string | null
          link_title?: string | null
          link_url?: string | null
          media_urls?: string[]
          music_url?: string | null
          neighborhood?: string | null
          organization_id?: string | null
          pin_order?: number | null
          post_type?: string
          repost_of_event_id?: string | null
          repost_of_post_id?: string | null
          tag?: string | null
          text_color?: string | null
          user_id: string
          video_url?: string | null
          visibility?: string
        }
        Update: {
          also_public?: boolean
          bg_color?: string | null
          category?: string | null
          comments_count?: number
          content?: string
          created_at?: string
          deleted_at?: string | null
          excluded_user_ids?: string[]
          featured?: boolean
          featured_at?: string | null
          font_size?: string | null
          id?: string
          image_url?: string | null
          is_deleted?: boolean
          is_pinned?: boolean
          likes_count?: number
          link_description?: string | null
          link_image?: string | null
          link_title?: string | null
          link_url?: string | null
          media_urls?: string[]
          music_url?: string | null
          neighborhood?: string | null
          organization_id?: string | null
          pin_order?: number | null
          post_type?: string
          repost_of_event_id?: string | null
          repost_of_post_id?: string | null
          tag?: string | null
          text_color?: string | null
          user_id?: string
          video_url?: string | null
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "posts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_repost_of_event_id_fkey"
            columns: ["repost_of_event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_repost_of_post_id_fkey"
            columns: ["repost_of_post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      product_orders: {
        Row: {
          buyer_id: string | null
          buyer_note: string | null
          buyer_total_cents: number
          created_at: string
          fulfillment: string
          id: string
          org_id: string
          platform_fee_cents: number
          product_id: string
          quantity: number
          seller_id: string
          seller_net_cents: number
          ship_address: Json | null
          ship_email: string | null
          ship_name: string | null
          ship_phone: string | null
          status: string
          stripe_checkout_session_id: string | null
          stripe_fee_cents: number
          stripe_payment_intent_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          buyer_id?: string | null
          buyer_note?: string | null
          buyer_total_cents?: number
          created_at?: string
          fulfillment?: string
          id?: string
          org_id: string
          platform_fee_cents?: number
          product_id: string
          quantity?: number
          seller_id: string
          seller_net_cents?: number
          ship_address?: Json | null
          ship_email?: string | null
          ship_name?: string | null
          ship_phone?: string | null
          status?: string
          stripe_checkout_session_id?: string | null
          stripe_fee_cents?: number
          stripe_payment_intent_id?: string | null
          updated_at?: string
        }
        Update: {
          buyer_id?: string | null
          buyer_note?: string | null
          buyer_total_cents?: number
          created_at?: string
          fulfillment?: string
          id?: string
          org_id?: string
          platform_fee_cents?: number
          product_id?: string
          quantity?: number
          seller_id?: string
          seller_net_cents?: number
          ship_address?: Json | null
          ship_email?: string | null
          ship_name?: string | null
          ship_phone?: string | null
          status?: string
          stripe_checkout_session_id?: string | null
          stripe_fee_cents?: number
          stripe_payment_intent_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_orders_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_orders_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "organization_products"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_sections: {
        Row: {
          body: string | null
          created_at: string
          id: string
          kind: string
          link_url: string | null
          media_url: string | null
          order_index: number
          parent_id: string | null
          subtitle: string | null
          title: string | null
          updated_at: string
          user_id: string
          year: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          kind: string
          link_url?: string | null
          media_url?: string | null
          order_index?: number
          parent_id?: string | null
          subtitle?: string | null
          title?: string | null
          updated_at?: string
          user_id: string
          year?: string | null
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          kind?: string
          link_url?: string | null
          media_url?: string | null
          order_index?: number
          parent_id?: string | null
          subtitle?: string | null
          title?: string | null
          updated_at?: string
          user_id?: string
          year?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profile_sections_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "profile_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_wall_comments: {
        Row: {
          author_id: string
          content: string
          created_at: string
          id: string
          profile_id: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          content: string
          created_at?: string
          id?: string
          profile_id: string
        }
        Update: {
          author_id?: string
          content?: string
          created_at?: string
          id?: string
          profile_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          banned: boolean
          banner_url: string | null
          bio: string | null
          category: string | null
          city: string | null
          created_at: string
          deleted_at: string | null
          display_name: string | null
          email: string | null
          geo_lat: number | null
          geo_lng: number | null
          hidden_from_showcase: boolean
          id: string
          in_baltimore: boolean
          is_baltimore_verified: boolean
          is_founder: boolean
          last_seen_at: string | null
          latitude: number | null
          longitude: number | null
          must_reset_password: boolean
          neighborhood: string | null
          neighborhood_names: string[]
          onboarded: boolean
          referred_by: string | null
          role: string
          stripe_account_id: string | null
          stripe_account_status: string | null
          stripe_charges_enabled: boolean
          updated_at: string
          username: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          banned?: boolean
          banner_url?: string | null
          bio?: string | null
          category?: string | null
          city?: string | null
          created_at?: string
          deleted_at?: string | null
          display_name?: string | null
          email?: string | null
          geo_lat?: number | null
          geo_lng?: number | null
          hidden_from_showcase?: boolean
          id: string
          in_baltimore?: boolean
          is_baltimore_verified?: boolean
          is_founder?: boolean
          last_seen_at?: string | null
          latitude?: number | null
          longitude?: number | null
          must_reset_password?: boolean
          neighborhood?: string | null
          neighborhood_names?: string[]
          onboarded?: boolean
          referred_by?: string | null
          role?: string
          stripe_account_id?: string | null
          stripe_account_status?: string | null
          stripe_charges_enabled?: boolean
          updated_at?: string
          username?: string | null
          website?: string | null
        }
        Update: {
          avatar_url?: string | null
          banned?: boolean
          banner_url?: string | null
          bio?: string | null
          category?: string | null
          city?: string | null
          created_at?: string
          deleted_at?: string | null
          display_name?: string | null
          email?: string | null
          geo_lat?: number | null
          geo_lng?: number | null
          hidden_from_showcase?: boolean
          id?: string
          in_baltimore?: boolean
          is_baltimore_verified?: boolean
          is_founder?: boolean
          last_seen_at?: string | null
          latitude?: number | null
          longitude?: number | null
          must_reset_password?: boolean
          neighborhood?: string | null
          neighborhood_names?: string[]
          onboarded?: boolean
          referred_by?: string | null
          role?: string
          stripe_account_id?: string | null
          stripe_account_status?: string | null
          stripe_charges_enabled?: boolean
          updated_at?: string
          username?: string | null
          website?: string | null
        }
        Relationships: []
      }
      referral_rewards: {
        Row: {
          contact_note: string | null
          created_at: string
          id: string
          points_spent: number
          reward_key: string
          reward_name: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          contact_note?: string | null
          created_at?: string
          id?: string
          points_spent?: number
          reward_key: string
          reward_name: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          contact_note?: string | null
          created_at?: string
          id?: string
          points_spent?: number
          reward_key?: string
          reward_name?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      share_events: {
        Row: {
          actor_id: string
          created_at: string
          failure_count: number
          failure_reasons: string[]
          id: string
          is_retry: boolean
          outcome: string
          recipient_count: number
          share_kind: string | null
          share_title: string | null
          share_url: string | null
          success_count: number
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          created_at?: string
          failure_count?: number
          failure_reasons?: string[]
          id?: string
          is_retry?: boolean
          outcome?: string
          recipient_count?: number
          share_kind?: string | null
          share_title?: string | null
          share_url?: string | null
          success_count?: number
        }
        Update: {
          actor_id?: string
          created_at?: string
          failure_count?: number
          failure_reasons?: string[]
          id?: string
          is_retry?: boolean
          outcome?: string
          recipient_count?: number
          share_kind?: string | null
          share_title?: string | null
          share_url?: string | null
          success_count?: number
        }
        Relationships: []
      }
      site_content: {
        Row: {
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      staff_email_verifications: {
        Row: {
          code: string | null
          created_at: string
          email: string
          expires_at: string | null
          id: string
          updated_at: string
          user_id: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          code?: string | null
          created_at?: string
          email: string
          expires_at?: string | null
          id?: string
          updated_at?: string
          user_id: string
          verified_at?: string | null
        }
        Update: {
          code?: string | null
          created_at?: string
          email?: string
          expires_at?: string | null
          id?: string
          updated_at?: string
          user_id?: string
          verified_at?: string | null
        }
        Relationships: []
      }
      stories: {
        Row: {
          comments_count: number
          content: string | null
          cover_url: string | null
          created_at: string
          deleted_at: string | null
          excerpt: string | null
          featured: boolean
          featured_at: string | null
          format: string
          id: string
          likes_count: number
          link_description: string | null
          link_title: string | null
          link_url: string | null
          read_minutes: number | null
          status: string
          tags: string[]
          title: string
          updated_at: string
          user_id: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          comments_count?: number
          content?: string | null
          cover_url?: string | null
          created_at?: string
          deleted_at?: string | null
          excerpt?: string | null
          featured?: boolean
          featured_at?: string | null
          format?: string
          id?: string
          likes_count?: number
          link_description?: string | null
          link_title?: string | null
          link_url?: string | null
          read_minutes?: number | null
          status?: string
          tags?: string[]
          title: string
          updated_at?: string
          user_id: string
          visibility?: string
        }
        Update: {
          comments_count?: number
          content?: string | null
          cover_url?: string | null
          created_at?: string
          deleted_at?: string | null
          excerpt?: string | null
          featured?: boolean
          featured_at?: string | null
          format?: string
          id?: string
          likes_count?: number
          link_description?: string | null
          link_title?: string | null
          link_url?: string | null
          read_minutes?: number | null
          status?: string
          tags?: string[]
          title?: string
          updated_at?: string
          user_id?: string
          visibility?: string
        }
        Relationships: []
      }
      story_comments: {
        Row: {
          body: string
          created_at: string
          id: string
          story_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          story_id: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          story_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "story_comments_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      story_likes: {
        Row: {
          created_at: string
          story_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          story_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          story_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "story_likes_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      story_saves: {
        Row: {
          created_at: string
          story_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          story_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          story_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "story_saves_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      stripe_event_logs: {
        Row: {
          created_at: string
          details: Json | null
          event_id: string | null
          event_type: string
          id: string
          message: string | null
          source: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: Json | null
          event_id?: string | null
          event_type: string
          id?: string
          message?: string | null
          source?: string
          status?: string
        }
        Update: {
          created_at?: string
          details?: Json | null
          event_id?: string | null
          event_type?: string
          id?: string
          message?: string | null
          source?: string
          status?: string
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      ticket_types: {
        Row: {
          category: string
          created_at: string
          description: string | null
          event_id: string
          id: string
          max_per_buyer: number | null
          name: string
          perks: string[]
          price_cents: number
          quantity: number | null
          sale_ends_at: string | null
          sale_starts_at: string | null
          shipping_cents: number
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          description?: string | null
          event_id: string
          id?: string
          max_per_buyer?: number | null
          name: string
          perks?: string[]
          price_cents?: number
          quantity?: number | null
          sale_ends_at?: string | null
          sale_starts_at?: string | null
          shipping_cents?: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          event_id?: string
          id?: string
          max_per_buyer?: number | null
          name?: string
          perks?: string[]
          price_cents?: number
          quantity?: number | null
          sale_ends_at?: string | null
          sale_starts_at?: string | null
          shipping_cents?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticket_types_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      tickets: {
        Row: {
          activation_id: string | null
          artist_id: string
          artist_net_cents: number
          buyer_id: string | null
          buyer_total_cents: number
          checked_in_at: string | null
          checked_in_by: string | null
          created_at: string
          event_id: string
          guest_email: string | null
          guest_name: string | null
          id: string
          is_comp: boolean
          platform_tax_cents: number
          refunded_at: string | null
          refunded_cents: number | null
          status: string
          stripe_checkout_session_id: string | null
          stripe_fee_cents: number
          stripe_payment_intent_id: string | null
          ticket_sent_at: string | null
          ticket_type_id: string | null
          ticket_type_name: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activation_id?: string | null
          artist_id: string
          artist_net_cents: number
          buyer_id?: string | null
          buyer_total_cents: number
          checked_in_at?: string | null
          checked_in_by?: string | null
          created_at?: string
          event_id: string
          guest_email?: string | null
          guest_name?: string | null
          id?: string
          is_comp?: boolean
          platform_tax_cents: number
          refunded_at?: string | null
          refunded_cents?: number | null
          status?: string
          stripe_checkout_session_id?: string | null
          stripe_fee_cents?: number
          stripe_payment_intent_id?: string | null
          ticket_sent_at?: string | null
          ticket_type_id?: string | null
          ticket_type_name?: string | null
          updated_at?: string
        }
        Update: {
          activation_id?: string | null
          artist_id?: string
          artist_net_cents?: number
          buyer_id?: string | null
          buyer_total_cents?: number
          checked_in_at?: string | null
          checked_in_by?: string | null
          created_at?: string
          event_id?: string
          guest_email?: string | null
          guest_name?: string | null
          id?: string
          is_comp?: boolean
          platform_tax_cents?: number
          refunded_at?: string | null
          refunded_cents?: number | null
          status?: string
          stripe_checkout_session_id?: string | null
          stripe_fee_cents?: number
          stripe_payment_intent_id?: string | null
          ticket_sent_at?: string | null
          ticket_type_id?: string | null
          ticket_type_name?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tickets_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_ticket_type_id_fkey"
            columns: ["ticket_type_id"]
            isOneToOne: false
            referencedRelation: "ticket_types"
            referencedColumns: ["id"]
          },
        ]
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
      user_ui_prefs: {
        Row: {
          onboarding_dismissed: boolean
          referral_email_message: string | null
          referral_email_subject: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          onboarding_dismissed?: boolean
          referral_email_message?: string | null
          referral_email_subject?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          onboarding_dismissed?: boolean
          referral_email_message?: string | null
          referral_email_subject?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      video_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          user_id: string
          video_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          user_id: string
          video_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          user_id?: string
          video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_comments_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      video_likes: {
        Row: {
          created_at: string
          user_id: string
          video_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
          video_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
          video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_likes_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      video_saves: {
        Row: {
          created_at: string
          id: string
          user_id: string
          video_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          user_id: string
          video_id: string
        }
        Update: {
          created_at?: string
          id?: string
          user_id?: string
          video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_saves_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      video_shapes: {
        Row: {
          created_at: string
          media_key: string
          orientation: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          media_key: string
          orientation: string
        }
        Update: {
          created_at?: string
          media_key?: string
          orientation?: string
        }
        Relationships: []
      }
      videos: {
        Row: {
          aspect_ratio: number | null
          category: string | null
          comments_muted: boolean
          created_at: string
          deleted_at: string | null
          description: string | null
          featured: boolean
          id: string
          orientation: string | null
          thumbnail_url: string | null
          title: string
          user_id: string
          video_url: string
        }
        ComputedFields: never
        Insert: {
          aspect_ratio?: number | null
          category?: string | null
          comments_muted?: boolean
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          featured?: boolean
          id?: string
          orientation?: string | null
          thumbnail_url?: string | null
          title: string
          user_id: string
          video_url: string
        }
        Update: {
          aspect_ratio?: number | null
          category?: string | null
          comments_muted?: boolean
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          featured?: boolean
          id?: string
          orientation?: string | null
          thumbnail_url?: string | null
          title?: string
          user_id?: string
          video_url?: string
        }
        Relationships: []
      }
    }
    Views: {
      browse_videos: {
        Row: {
          aspect_ratio: number | null
          category: string | null
          created_at: string | null
          description: string | null
          featured: boolean | null
          id: string | null
          org_slug: string | null
          org_type: string | null
          orientation: string | null
          source: string | null
          thumbnail_url: string | null
          title: string | null
          user_id: string | null
          video_url: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      profiles_public: {
        Row: {
          avatar_url: string | null
          banner_url: string | null
          bio: string | null
          category: string | null
          created_at: string | null
          display_name: string | null
          id: string | null
          in_baltimore: boolean | null
          is_baltimore_verified: boolean | null
          is_founder: boolean | null
          last_seen_at: string | null
          neighborhood: string | null
          neighborhood_names: string[] | null
          role: string | null
          username: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          banner_url?: string | null
          bio?: string | null
          category?: string | null
          created_at?: string | null
          display_name?: string | null
          id?: string | null
          in_baltimore?: boolean | null
          is_baltimore_verified?: boolean | null
          is_founder?: boolean | null
          last_seen_at?: string | null
          neighborhood?: string | null
          neighborhood_names?: string[] | null
          role?: string | null
          username?: string | null
          website?: string | null
        }
        Update: {
          avatar_url?: string | null
          banner_url?: string | null
          bio?: string | null
          category?: string | null
          created_at?: string | null
          display_name?: string | null
          id?: string | null
          in_baltimore?: boolean | null
          is_baltimore_verified?: boolean | null
          is_founder?: boolean | null
          last_seen_at?: string | null
          neighborhood?: string | null
          neighborhood_names?: string[] | null
          role?: string | null
          username?: string | null
          website?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      activation_rsvp_status: {
        Args: { _activation_id: string; _event_id: string }
        Returns: Json
      }
      admin_clear_stripe_logs: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      admin_delete_event: { Args: { _id: string }; Returns: undefined }
      admin_delete_organization: { Args: { _id: string }; Returns: undefined }
      admin_delete_profile: { Args: { _id: string }; Returns: undefined }
      admin_email_log: {
        Args: {
          _end: string
          _limit?: number
          _offset?: number
          _start: string
          _status?: string
          _template?: string
        }
        Returns: {
          created_at: string
          error_message: string
          message_id: string
          recipient_email: string
          status: string
          template_name: string
          total: number
        }[]
      }
      admin_email_stats: {
        Args: { _end: string; _start: string; _template?: string }
        Returns: {
          day: string
          emails: number
          status: string
          template_name: string
        }[]
      }
      admin_email_templates: {
        Args: Record<PropertyKey, never>
        Returns: {
          template_name: string
        }[]
      }
      admin_list_events: {
        Args: Record<PropertyKey, never>
        Returns: {
          host_name: string
          id: string
          starts_at: string
          title: string
          user_id: string
        }[]
      }
      admin_list_organizations: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          name: string
          slug: string
          type: string
        }[]
      }
      admin_list_stripe_logs: {
        Args: { _limit?: number; _status?: string }
        Returns: {
          created_at: string
          details: Json
          event_id: string
          event_type: string
          id: string
          message: string
          source: string
          status: string
        }[]
      }
      admin_list_suppressed_emails: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          email: string
          id: string
          metadata: Json
          reason: string
        }[]
      }
      admin_list_trash: {
        Args: Record<PropertyKey, never>
        Returns: {
          deleted_at: string
          id: string
          kind: string
          owner_id: string
          owner_name: string
          title: string
        }[]
      }
      admin_list_users: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_url: string
          banned: boolean
          created_at: string
          display_name: string
          email: string
          email_confirmed_at: string
          hidden_from_showcase: boolean
          id: string
          in_baltimore: boolean
          is_admin: boolean
          is_founder: boolean
          last_seen_at: string
          neighborhood: string
          role: string
          username: string
        }[]
      }
      admin_location_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          kind: string
          label: string
          total: number
        }[]
      }
      admin_purge_content: {
        Args: { _id: string; _kind: string }
        Returns: undefined
      }
      admin_restore_content: {
        Args: { _id: string; _kind: string }
        Returns: undefined
      }
      admin_set_banned: {
        Args: { _banned: boolean; _user_id: string }
        Returns: undefined
      }
      admin_set_founder: {
        Args: { _is_founder: boolean; _user_id: string }
        Returns: undefined
      }
      admin_set_org_pinned: {
        Args: { _org_id: string; _pinned: boolean }
        Returns: undefined
      }
      admin_set_showcase_hidden: {
        Args: { _hidden: boolean; _user_id: string }
        Returns: undefined
      }
      admin_soft_delete: {
        Args: { _id: string; _kind: string }
        Returns: undefined
      }
      admin_storage_daily: {
        Args: { _days?: number }
        Returns: {
          bytes: number
          day: string
          files: number
        }[]
      }
      admin_storage_monthly: {
        Args: Record<PropertyKey, never>
        Returns: {
          added_bytes: number
          end_bytes: number
          gb_hours: number
          month: string
        }[]
      }
      admin_storage_summary: {
        Args: Record<PropertyKey, never>
        Returns: {
          bucket: string
          bytes: number
          files: number
          kind: string
        }[]
      }
      admin_storage_top_uploaders: {
        Args: { _limit?: number }
        Returns: {
          bytes: number
          display_name: string
          files: number
          user_id: string
          username: string
        }[]
      }
      admin_toggle_content_pin: {
        Args: { _content_id: string; _content_type: string; _pinned: boolean }
        Returns: undefined
      }
      admin_update_profile: {
        Args: {
          _avatar_url?: string
          _bio?: string
          _display_name?: string
          _neighborhood?: string
          _user_id: string
          _username?: string
        }
        Returns: undefined
      }
      admin_upsert_site_content: { Args: { _rows: Json }; Returns: number }
      can_view_org: { Args: { _org: string }; Returns: boolean }
      can_view_org_post: {
        Args: { _also_public: boolean; _org: string }
        Returns: boolean
      }
      can_view_post_media: { Args: { _object_name: string }; Returns: boolean }
      cancel_my_rsvp: { Args: { _ticket_id: string }; Returns: Json }
      check_in_ticket: {
        Args: { _ticket_id: string }
        Returns: {
          checked_in_at: string
          message: string
          ok: boolean
        }[]
      }
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      email_queue_dispatch: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      enqueue_email_delayed: {
        Args: { delay_seconds: number; payload: Json; queue_name: string }
        Returns: number
      }
      event_activation_definition: {
        Args: { _activation_id: string; _event_id: string }
        Returns: Json
      }
      event_buyer_contacts: {
        Args: { _event_id: string }
        Returns: {
          avatar_url: string
          display_name: string
          email: string
          id: string
          username: string
        }[]
      }
      event_capacity_status: {
        Args: { _event_id: string }
        Returns: {
          capacity: number
          remaining: number
          sold: number
        }[]
      }
      festival_activation_start: {
        Args: { _fallback: string; _label: string }
        Returns: string
      }
      generate_unique_username: {
        Args: { _base: string; _self: string }
        Returns: string
      }
      get_actors_minimal: {
        Args: { _ids: string[] }
        Returns: {
          avatar_url: string
          display_name: string
          id: string
          username: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin_caller: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_conversation_member: {
        Args: { _conv: string; _uid: string }
        Returns: boolean
      }
      is_founder_visible: { Args: { _user_id: string }; Returns: boolean }
      is_org_follower: {
        Args: { _org: string; _uid: string }
        Returns: boolean
      }
      is_org_member: { Args: { _org: string; _uid: string }; Returns: boolean }
      is_org_staff: { Args: { _organization_id: string }; Returns: boolean }
      link_first_friends: { Args: Record<PropertyKey, never>; Returns: number }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      my_profile: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_url: string
          banner_url: string
          bio: string
          category: string
          display_name: string
          email: string
          id: string
          is_founder: boolean
          must_reset_password: boolean
          neighborhood: string
          neighborhood_names: string[]
          onboarded: boolean
          role: string
          stripe_account_id: string
          stripe_account_status: string
          stripe_charges_enabled: boolean
          username: string
          website: string
        }[]
      }
      organization_owner_id: {
        Args: { _organization_id: string }
        Returns: string
      }
      payouts_ready: { Args: { _user_id: string }; Returns: boolean }
      post_media_artwork_uploader_matches_org: {
        Args: { _org: string; _uploader: string }
        Returns: boolean
      }
      public_artists: {
        Args: { lim?: number; search?: string; sort_by?: string }
        Returns: {
          avatar_url: string
          bio: string
          category: string
          created_at: string
          display_name: string
          follower_count: number
          id: string
          in_baltimore: boolean
          last_active_at: string
          neighborhood: string
          role: string
          username: string
        }[]
      }
      public_attending_events: {
        Args: { _user_id: string; lim?: number }
        Returns: {
          id: string
          image_url: string
          location: string
          starts_at: string
          title: string
          venue_name: string
        }[]
      }
      public_creators: {
        Args: { lim?: number }
        Returns: {
          avatar_url: string
          category: string
          display_name: string
          id: string
          role: string
          username: string
        }[]
      }
      public_follow_counts: {
        Args: { _user_id: string }
        Returns: {
          followers: number
          following: number
        }[]
      }
      public_org_stats: {
        Args: { _type?: string }
        Returns: {
          follower_count: number
          last_active_at: string
          org_id: string
        }[]
      }
      public_patron_count: { Args: { _org_id: string }; Returns: number }
      public_profile_by_username: {
        Args: { _username: string }
        Returns: {
          avatar_url: string
          banner_url: string
          bio: string
          category: string
          display_name: string
          id: string
          neighborhood: string
          role: string
          username: string
          website: string
        }[]
      }
      public_profiles_by_ids: {
        Args: { _ids: string[] }
        Returns: {
          avatar_url: string
          display_name: string
          id: string
          is_founder: boolean
          neighborhood: string
          username: string
        }[]
      }
      public_rotating_stories: {
        Args: { lim?: number }
        Returns: {
          author_avatar: string
          author_name: string
          author_username: string
          cover_url: string
          created_at: string
          excerpt: string
          id: string
          title: string
        }[]
      }
      public_saved_posts: {
        Args: { _user_id: string; lim?: number }
        Returns: {
          author_name: string
          author_username: string
          content: string
          created_at: string
          id: string
          media_urls: string[]
          post_type: string
        }[]
      }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
      record_invite_click: { Args: { _token: string }; Returns: string }
      record_video_shape: {
        Args: { p_orientation: string; p_url: string }
        Returns: undefined
      }
      referral_network_stats: {
        Args: { _user_id: string }
        Returns: {
          level1: number
          level2: number
          level3: number
          points: number
        }[]
      }
      resolve_handle: {
        Args: { _handle: string }
        Returns: {
          kind: string
          slug: string
        }[]
      }
      resolve_referrer: { Args: { _username: string }; Returns: string }
      rsvp_event_activation: {
        Args: { _activation_id: string; _event_id: string }
        Returns: Json
      }
      rsvp_festival_activation: {
        Args: { _activation_id: string; _quantity?: number }
        Returns: Json
      }
      rsvp_free_event: {
        Args: {
          _event_id: string
          _quantity?: number
          _ticket_type_id?: string
        }
        Returns: Json
      }
      search_all_users: {
        Args: { lim?: number; q?: string }
        Returns: {
          avatar_url: string
          display_name: string
          id: string
          username: string
        }[]
      }
      search_creators: {
        Args: { lim?: number; q?: string }
        Returns: {
          avatar_url: string
          bio: string
          display_name: string
          id: string
          in_baltimore: boolean
          neighborhood: string
          role: string
          username: string
        }[]
      }
      search_mentionables: {
        Args: { lim?: number; q: string }
        Returns: {
          avatar_url: string
          handle: string
          id: string
          kind: string
          name: string
          subtype: string
        }[]
      }
      search_my_connections: {
        Args: { _cursor?: string; _limit?: number; _q?: string }
        Returns: {
          avatar_url: string
          display_name: string
          id: string
          sort_key: string
          username: string
        }[]
      }
      set_my_profile_kind: { Args: { _kind: string }; Returns: undefined }
      slugify_username: { Args: { s: string }; Returns: string }
      storage_media_is_referenced: { Args: { _name: string }; Returns: boolean }
      titlecase_name: { Args: { s: string }; Returns: string }
      top_creators: {
        Args: { lim?: number }
        Returns: {
          avatar_url: string
          category: string
          display_name: string
          id: string
          is_founder: boolean
          role: string
          score: number
          username: string
        }[]
      }
      touch_last_seen: { Args: Record<PropertyKey, never>; Returns: undefined }
      validate_share_recipients: {
        Args: { _ids: string[] }
        Returns: {
          display_name: string
          id: string
          status: string
          username: string
        }[]
      }
      verify_ticket: {
        Args: { _ticket_id: string }
        Returns: {
          address: string
          checked_in_at: string
          created_at: string
          ends_at: string
          event_id: string
          event_title: string
          holder_email: string
          holder_name: string
          image_url: string
          location: string
          paid_cents: number
          starts_at: string
          status: string
          ticket_id: string
          venue_name: string
        }[]
      }
      video_media_key: { Args: { u: string }; Returns: string }
    }
    Enums: {
      app_role: "attendee" | "artist" | "admin" | "resident" | "visitor"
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
      app_role: ["attendee", "artist", "admin", "resident", "visitor"],
    },
  },
} as const
