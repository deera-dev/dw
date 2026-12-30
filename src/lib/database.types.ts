export type Json =
  string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: '14.5'
  }
  public: {
    Tables: {
      account_transfers: {
        Row: {
          amount: number
          created_at: string
          description: string | null
          fee_transaction_id: string | null
          from_account_id: string
          id: string
          recorded_by: string
          to_account_id: string
          transfer_date: string
        }
        Insert: {
          amount: number
          created_at?: string
          description?: string | null
          fee_transaction_id?: string | null
          from_account_id: string
          id?: string
          recorded_by?: string
          to_account_id: string
          transfer_date: string
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string | null
          fee_transaction_id?: string | null
          from_account_id?: string
          id?: string
          recorded_by?: string
          to_account_id?: string
          transfer_date?: string
        }
        Relationships: [
          {
            foreignKeyName: 'account_transfers_from_account_id_fkey'
            columns: ['from_account_id']
            isOneToOne: false
            referencedRelation: 'accounts'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'account_transfers_recorded_by_fkey'
            columns: ['recorded_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'account_transfers_to_account_id_fkey'
            columns: ['to_account_id']
            isOneToOne: false
            referencedRelation: 'accounts'
            referencedColumns: ['id']
          },
        ]
      }
      accounts: {
        Row: {
          created_at: string
          created_by: string
          id: string
          initial_balance: number
          is_balance_known: boolean
          name: string
          owner_id: string | null
          type: string
        }
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          initial_balance?: number
          is_balance_known?: boolean
          name: string
          owner_id?: string | null
          type: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          initial_balance?: number
          is_balance_known?: boolean
          name?: string
          owner_id?: string | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: 'accounts_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'accounts_owner_id_fkey'
            columns: ['owner_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      activity_log: {
        Row: {
          action: string
          actor: string | null
          created_at: string
          id: string
          payload: Json
          record_id: string
          table_name: string
        }
        Insert: {
          action: string
          actor?: string | null
          created_at?: string
          id?: string
          payload: Json
          record_id: string
          table_name: string
        }
        Update: {
          action?: string
          actor?: string | null
          created_at?: string
          id?: string
          payload?: Json
          record_id?: string
          table_name?: string
        }
        Relationships: [
          {
            foreignKeyName: 'activity_log_actor_fkey'
            columns: ['actor']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      assistant_settings: {
        Row: {
          agreement_above: number | null
          exempt_categories: string[]
          id: boolean
          updated_at: string
        }
        Insert: {
          agreement_above?: number | null
          exempt_categories?: string[]
          id?: boolean
          updated_at?: string
        }
        Update: {
          agreement_above?: number | null
          exempt_categories?: string[]
          id?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      blood_pressure_logs: {
        Row: {
          created_by: string
          diastolic: number
          id: string
          pulse: number | null
          recorded_at: string
          systolic: number
        }
        Insert: {
          created_by: string
          diastolic: number
          id?: string
          pulse?: number | null
          recorded_at?: string
          systolic: number
        }
        Update: {
          created_by?: string
          diastolic?: number
          id?: string
          pulse?: number | null
          recorded_at?: string
          systolic?: number
        }
        Relationships: [
          {
            foreignKeyName: 'blood_pressure_logs_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      budget_settings: {
        Row: {
          first_month: string
          id: boolean
          month_start_day: number
          opening_amount: number
          updated_at: string
        }
        Insert: {
          first_month: string
          id?: boolean
          month_start_day?: number
          opening_amount?: number
          updated_at?: string
        }
        Update: {
          first_month?: string
          id?: boolean
          month_start_day?: number
          opening_amount?: number
          updated_at?: string
        }
        Relationships: []
      }
      category_rules: {
        Row: {
          category: string
          direction: string
          id: string
          match_key: string
          match_on: string
          updated_at: string
        }
        Insert: {
          category: string
          direction: string
          id?: string
          match_key: string
          match_on: string
          updated_at?: string
        }
        Update: {
          category?: string
          direction?: string
          id?: string
          match_key?: string
          match_on?: string
          updated_at?: string
        }
        Relationships: []
      }
      documents: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          owner_id: string | null
          paths: string[]
          title: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          owner_id?: string | null
          paths: string[]
          title: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          owner_id?: string | null
          paths?: string[]
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: 'documents_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'documents_owner_id_fkey'
            columns: ['owner_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      errands: {
        Row: {
          assigned_to: string | null
          created_at: string
          created_by: string
          done_at: string | null
          done_by: string | null
          due_on: string | null
          due_time: string | null
          id: string
          title: string
        }
        Insert: {
          assigned_to?: string | null
          created_at?: string
          created_by?: string
          done_at?: string | null
          done_by?: string | null
          due_on?: string | null
          due_time?: string | null
          id?: string
          title: string
        }
        Update: {
          assigned_to?: string | null
          created_at?: string
          created_by?: string
          done_at?: string | null
          done_by?: string | null
          due_on?: string | null
          due_time?: string | null
          id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: 'errands_assigned_to_fkey'
            columns: ['assigned_to']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'errands_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'errands_done_by_fkey'
            columns: ['done_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      exercise_logs: {
        Row: {
          activity: string
          created_by: string
          duration_minutes: number
          id: string
          recorded_at: string
        }
        Insert: {
          activity: string
          created_by: string
          duration_minutes: number
          id?: string
          recorded_at?: string
        }
        Update: {
          activity?: string
          created_by?: string
          duration_minutes?: number
          id?: string
          recorded_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'exercise_logs_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      household_facts: {
        Row: {
          created_at: string
          created_by: string
          detail: string | null
          due_on: string | null
          id: string
          kind: string
          last_done_on: string | null
          remind_days: number
          repeat_months: number | null
          title: string
        }
        Insert: {
          created_at?: string
          created_by?: string
          detail?: string | null
          due_on?: string | null
          id?: string
          kind: string
          last_done_on?: string | null
          remind_days?: number
          repeat_months?: number | null
          title: string
        }
        Update: {
          created_at?: string
          created_by?: string
          detail?: string | null
          due_on?: string | null
          id?: string
          kind?: string
          last_done_on?: string | null
          remind_days?: number
          repeat_months?: number | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: 'household_facts_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      item_prices: {
        Row: {
          bought_on: string
          created_at: string
          created_by: string
          entry_id: string
          position: number
          price: number
          title: string
          total: number
          unit: string
        }
        Insert: {
          bought_on: string
          created_at?: string
          created_by?: string
          entry_id: string
          position: number
          price: number
          title: string
          total: number
          unit: string
        }
        Update: {
          bought_on?: string
          created_at?: string
          created_by?: string
          entry_id?: string
          position?: number
          price?: number
          title?: string
          total?: number
          unit?: string
        }
        Relationships: []
      }
      known_parties: {
        Row: {
          is_own: boolean
          match_key: string
          updated_at: string
        }
        Insert: {
          is_own: boolean
          match_key: string
          updated_at?: string
        }
        Update: {
          is_own?: boolean
          match_key?: string
          updated_at?: string
        }
        Relationships: []
      }
      locations: {
        Row: {
          arrived_at: string
          is_sharing: boolean
          latitude: number
          longitude: number
          profile_id: string
          speed_mps: number | null
          updated_at: string
        }
        Insert: {
          arrived_at?: string
          is_sharing?: boolean
          latitude: number
          longitude: number
          profile_id: string
          speed_mps?: number | null
          updated_at?: string
        }
        Update: {
          arrived_at?: string
          is_sharing?: boolean
          latitude?: number
          longitude?: number
          profile_id?: string
          speed_mps?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'locations_profile_id_fkey'
            columns: ['profile_id']
            isOneToOne: true
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      mail_items: {
        Row: {
          amount: number | null
          choices: string[] | null
          created_at: string
          customer: string | null
          day: string | null
          id: string
          is_automatic: boolean
          is_estimated: boolean
          kind: string
          label: string
          part: number
          pays_cash: boolean
          period: string | null
          place: string | null
          ref: string | null
          reminder_id: string | null
          repeats: boolean
          settled_at: string | null
          starts_at: string | null
          status: string
          title: string | null
          told_at: string
        }
        Insert: {
          amount?: number | null
          choices?: string[] | null
          created_at?: string
          customer?: string | null
          day?: string | null
          id?: string
          is_automatic?: boolean
          is_estimated?: boolean
          kind: string
          label: string
          part?: number
          pays_cash?: boolean
          period?: string | null
          place?: string | null
          ref?: string | null
          reminder_id?: string | null
          repeats?: boolean
          settled_at?: string | null
          starts_at?: string | null
          status: string
          title?: string | null
          told_at: string
        }
        Update: {
          amount?: number | null
          choices?: string[] | null
          created_at?: string
          customer?: string | null
          day?: string | null
          id?: string
          is_automatic?: boolean
          is_estimated?: boolean
          kind?: string
          label?: string
          part?: number
          pays_cash?: boolean
          period?: string | null
          place?: string | null
          ref?: string | null
          reminder_id?: string | null
          repeats?: boolean
          settled_at?: string | null
          starts_at?: string | null
          status?: string
          title?: string | null
          told_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'mail_items_reminder_id_fkey'
            columns: ['reminder_id']
            isOneToOne: false
            referencedRelation: 'reminders'
            referencedColumns: ['id']
          },
        ]
      }
      mail_origins: {
        Row: {
          account_id: string | null
          bank: string
          created_at: string
          id: string
          last_mail_at: string
          mailbox: string
          person_id: string
          unread_count: number
        }
        Insert: {
          account_id?: string | null
          bank: string
          created_at?: string
          id?: string
          last_mail_at?: string
          mailbox: string
          person_id: string
          unread_count?: number
        }
        Update: {
          account_id?: string | null
          bank?: string
          created_at?: string
          id?: string
          last_mail_at?: string
          mailbox?: string
          person_id?: string
          unread_count?: number
        }
        Relationships: [
          {
            foreignKeyName: 'mail_origins_account_id_fkey'
            columns: ['account_id']
            isOneToOne: false
            referencedRelation: 'accounts'
            referencedColumns: ['id']
          },
        ]
      }
      meal_plans: {
        Row: {
          created_at: string
          created_by: string
          filled_by_dw_at: string | null
          id: string
          is_ordered: boolean
          meal_date: string
          meal_type: string
          menu_description: string
          recipe_id: string | null
        }
        Insert: {
          created_at?: string
          created_by: string
          filled_by_dw_at?: string | null
          id?: string
          is_ordered?: boolean
          meal_date: string
          meal_type: string
          menu_description: string
          recipe_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string
          filled_by_dw_at?: string | null
          id?: string
          is_ordered?: boolean
          meal_date?: string
          meal_type?: string
          menu_description?: string
          recipe_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'meal_plans_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'meal_plans_recipe_id_fkey'
            columns: ['recipe_id']
            isOneToOne: false
            referencedRelation: 'recipes'
            referencedColumns: ['id']
          },
        ]
      }
      money_day_checks: {
        Row: {
          checked_at: string
          checked_by: string
          day: string
        }
        Insert: {
          checked_at?: string
          checked_by?: string
          day: string
        }
        Update: {
          checked_at?: string
          checked_by?: string
          day?: string
        }
        Relationships: []
      }
      money_entries: {
        Row: {
          account_id: string | null
          amount: number
          category: string | null
          created_at: string
          direction: string
          id: string
          is_category_guessed: boolean
          is_other_account_guessed: boolean
          matched_transaction_id: string | null
          merchant: string | null
          note: string | null
          occurred_at: string
          origin_id: string | null
          person_id: string
          reason: string | null
          source: string
          source_key: string
          status: string
          to_account_id: string | null
          transaction_id: string | null
          transfer_id: string | null
        }
        Insert: {
          account_id?: string | null
          amount: number
          category?: string | null
          created_at?: string
          direction: string
          id?: string
          is_category_guessed?: boolean
          is_other_account_guessed?: boolean
          matched_transaction_id?: string | null
          merchant?: string | null
          note?: string | null
          occurred_at: string
          origin_id?: string | null
          person_id: string
          reason?: string | null
          source: string
          source_key: string
          status: string
          to_account_id?: string | null
          transaction_id?: string | null
          transfer_id?: string | null
        }
        Update: {
          account_id?: string | null
          amount?: number
          category?: string | null
          created_at?: string
          direction?: string
          id?: string
          is_category_guessed?: boolean
          is_other_account_guessed?: boolean
          matched_transaction_id?: string | null
          merchant?: string | null
          note?: string | null
          occurred_at?: string
          origin_id?: string | null
          person_id?: string
          reason?: string | null
          source?: string
          source_key?: string
          status?: string
          to_account_id?: string | null
          transaction_id?: string | null
          transfer_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'money_entries_account_id_fkey'
            columns: ['account_id']
            isOneToOne: false
            referencedRelation: 'accounts'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'money_entries_matched_transaction_id_fkey'
            columns: ['matched_transaction_id']
            isOneToOne: false
            referencedRelation: 'transactions'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'money_entries_person_id_fkey'
            columns: ['person_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'money_entries_to_account_id_fkey'
            columns: ['to_account_id']
            isOneToOne: false
            referencedRelation: 'accounts'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'money_entries_transaction_id_fkey'
            columns: ['transaction_id']
            isOneToOne: false
            referencedRelation: 'transactions'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'money_entries_transfer_id_fkey'
            columns: ['transfer_id']
            isOneToOne: false
            referencedRelation: 'account_transfers'
            referencedColumns: ['id']
          },
        ]
      }
      notification_log: {
        Row: {
          id: string
          kind: string
          occurs_at: string
          reminder_id: string
          sent_at: string
        }
        Insert: {
          id?: string
          kind?: string
          occurs_at: string
          reminder_id: string
          sent_at?: string
        }
        Update: {
          id?: string
          kind?: string
          occurs_at?: string
          reminder_id?: string
          sent_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'notification_log_reminder_id_fkey'
            columns: ['reminder_id']
            isOneToOne: false
            referencedRelation: 'reminders'
            referencedColumns: ['id']
          },
        ]
      }
      notes: {
        Row: {
          body: string
          created_at: string
          created_by: string
          id: string
          placed_at: string | null
        }
        Insert: {
          body: string
          created_at?: string
          created_by?: string
          id?: string
          placed_at?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string
          id?: string
          placed_at?: string | null
        }
        Relationships: []
      }
      pocket_allocations: {
        Row: {
          amount: number
          month: string
          pocket_id: string
          updated_at: string
        }
        Insert: {
          amount: number
          month: string
          pocket_id: string
          updated_at?: string
        }
        Update: {
          amount?: number
          month?: string
          pocket_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'pocket_allocations_pocket_id_fkey'
            columns: ['pocket_id']
            isOneToOne: false
            referencedRelation: 'pockets'
            referencedColumns: ['id']
          },
        ]
      }
      pocket_categories: {
        Row: {
          category: string
          category_key: string
          id: string
          person_id: string | null
          pocket_id: string
        }
        Insert: {
          category: string
          category_key?: never
          id?: string
          person_id?: string | null
          pocket_id: string
        }
        Update: {
          category?: string
          category_key?: never
          id?: string
          person_id?: string | null
          pocket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'pocket_categories_person_id_fkey'
            columns: ['person_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'pocket_categories_pocket_id_fkey'
            columns: ['pocket_id']
            isOneToOne: false
            referencedRelation: 'pockets'
            referencedColumns: ['id']
          },
        ]
      }
      pockets: {
        Row: {
          created_at: string
          created_by: string
          due_day: number | null
          id: string
          kind: string
          leftover: string
          name: string
          owner_id: string | null
          target_amount: number | null
        }
        Insert: {
          created_at?: string
          created_by?: string
          due_day?: number | null
          id?: string
          kind: string
          leftover?: string
          name: string
          owner_id?: string | null
          target_amount?: number | null
        }
        Update: {
          created_at?: string
          created_by?: string
          due_day?: number | null
          id?: string
          kind?: string
          leftover?: string
          name?: string
          owner_id?: string | null
          target_amount?: number | null
        }
        Relationships: [
          {
            foreignKeyName: 'pockets_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'pockets_owner_id_fkey'
            columns: ['owner_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      pregnancy_checklist_items: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          is_done: boolean
          title: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_done?: boolean
          title: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_done?: boolean
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: 'pregnancy_checklist_items_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      pregnancy_emergency_contacts: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          name: string
          phone: string
          role: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          phone: string
          role?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          phone?: string
          role?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'pregnancy_emergency_contacts_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      pregnancy_profile: {
        Row: {
          cycle_length_days: number
          id: string
          is_enabled: boolean
          last_period_date: string | null
          pregnancy_start_date: string | null
          tracking_mode: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          cycle_length_days?: number
          id?: string
          is_enabled?: boolean
          last_period_date?: string | null
          pregnancy_start_date?: string | null
          tracking_mode?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          cycle_length_days?: number
          id?: string
          is_enabled?: boolean
          last_period_date?: string | null
          pregnancy_start_date?: string | null
          tracking_mode?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'pregnancy_profile_updated_by_fkey'
            columns: ['updated_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      profiles: {
        Row: {
          birth_date: string | null
          cigarette_pack_price: number
          cigarettes_per_pack: number
          created_at: string
          daily_water_target_glasses: number
          gender: string | null
          height_cm: number | null
          id: string
          is_smoker: boolean
          marriage_date: string | null
          name: string
          notify_digest: boolean
          notify_urgent: boolean
          push_token: string | null
          weekly_exercise_target_minutes: number
        }
        Insert: {
          birth_date?: string | null
          cigarette_pack_price?: number
          cigarettes_per_pack?: number
          created_at?: string
          daily_water_target_glasses?: number
          gender?: string | null
          height_cm?: number | null
          id: string
          is_smoker?: boolean
          marriage_date?: string | null
          name: string
          notify_digest?: boolean
          notify_urgent?: boolean
          push_token?: string | null
          weekly_exercise_target_minutes?: number
        }
        Update: {
          birth_date?: string | null
          cigarette_pack_price?: number
          cigarettes_per_pack?: number
          created_at?: string
          daily_water_target_glasses?: number
          gender?: string | null
          height_cm?: number | null
          id?: string
          is_smoker?: boolean
          marriage_date?: string | null
          name?: string
          notify_digest?: boolean
          notify_urgent?: boolean
          push_token?: string | null
          weekly_exercise_target_minutes?: number
        }
        Relationships: []
      }
      purchases: {
        Row: {
          answered_by: string | null
          asked_by: string
          category: string
          cover_amount: number
          cover_from: string | null
          cover_month: string | null
          cover_to: string | null
          created_at: string
          entry_id: string | null
          id: string
          name: string
          price: number
          ready_on: string | null
          reminder_id: string | null
          status: string
        }
        Insert: {
          answered_by?: string | null
          asked_by?: string
          category: string
          cover_amount?: number
          cover_from?: string | null
          cover_month?: string | null
          cover_to?: string | null
          created_at?: string
          entry_id?: string | null
          id?: string
          name: string
          price: number
          ready_on?: string | null
          reminder_id?: string | null
          status: string
        }
        Update: {
          answered_by?: string | null
          asked_by?: string
          category?: string
          cover_amount?: number
          cover_from?: string | null
          cover_month?: string | null
          cover_to?: string | null
          created_at?: string
          entry_id?: string | null
          id?: string
          name?: string
          price?: number
          ready_on?: string | null
          reminder_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: 'purchases_answered_by_fkey'
            columns: ['answered_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'purchases_asked_by_fkey'
            columns: ['asked_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'purchases_cover_from_fkey'
            columns: ['cover_from']
            isOneToOne: false
            referencedRelation: 'pockets'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'purchases_cover_to_fkey'
            columns: ['cover_to']
            isOneToOne: false
            referencedRelation: 'pockets'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'purchases_entry_id_fkey'
            columns: ['entry_id']
            isOneToOne: false
            referencedRelation: 'money_entries'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'purchases_reminder_id_fkey'
            columns: ['reminder_id']
            isOneToOne: false
            referencedRelation: 'reminders'
            referencedColumns: ['id']
          },
        ]
      }
      push_preferences: {
        Row: {
          hides_amounts: boolean
          muted: string[]
          profile_id: string
          quiet_from: string
          quiet_to: string
          updated_at: string
        }
        Insert: {
          hides_amounts?: boolean
          muted?: string[]
          profile_id?: string
          quiet_from?: string
          quiet_to?: string
          updated_at?: string
        }
        Update: {
          hides_amounts?: boolean
          muted?: string[]
          profile_id?: string
          quiet_from?: string
          quiet_to?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'push_preferences_profile_id_fkey'
            columns: ['profile_id']
            isOneToOne: true
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          profile_id: string
        }
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          profile_id?: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'push_subscriptions_profile_id_fkey'
            columns: ['profile_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      recipes: {
        Row: {
          created_at: string
          created_by: string
          id: string
          ingredients: string | null
          instructions: string | null
          is_favorite: boolean
          name: string
          tags: string[] | null
        }
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          ingredients?: string | null
          instructions?: string | null
          is_favorite?: boolean
          name: string
          tags?: string[] | null
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          ingredients?: string | null
          instructions?: string | null
          is_favorite?: boolean
          name?: string
          tags?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: 'recipes_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      reminders: {
        Row: {
          bring: string[]
          category: string
          created_at: string
          created_by: string
          daily_times: string[] | null
          description: string | null
          id: string
          is_active: boolean
          is_urgent: boolean
          place: string | null
          recurrence: string
          start_at: string
          title: string
          travel_minutes: number | null
        }
        Insert: {
          bring?: string[]
          category?: string
          created_at?: string
          created_by: string
          daily_times?: string[] | null
          description?: string | null
          id?: string
          is_active?: boolean
          is_urgent?: boolean
          place?: string | null
          recurrence?: string
          start_at: string
          title: string
          travel_minutes?: number | null
        }
        Update: {
          bring?: string[]
          category?: string
          created_at?: string
          created_by?: string
          daily_times?: string[] | null
          description?: string | null
          id?: string
          is_active?: boolean
          is_urgent?: boolean
          place?: string | null
          recurrence?: string
          start_at?: string
          title?: string
          travel_minutes?: number | null
        }
        Relationships: [
          {
            foreignKeyName: 'reminders_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      saved_places: {
        Row: {
          category: string
          created_at: string
          created_by: string
          id: string
          latitude: number
          longitude: number
          name: string
          notes: string | null
          photo_url: string | null
        }
        Insert: {
          category?: string
          created_at?: string
          created_by: string
          id?: string
          latitude: number
          longitude: number
          name: string
          notes?: string | null
          photo_url?: string | null
        }
        Update: {
          category?: string
          created_at?: string
          created_by?: string
          id?: string
          latitude?: number
          longitude?: number
          name?: string
          notes?: string | null
          photo_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'saved_places_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      shop_categories: {
        Row: {
          category: string | null
          created_at: string
          match_key: string
          sent_at: string | null
          shop_name: string
          status: string
          tries: number
        }
        Insert: {
          category?: string | null
          created_at?: string
          match_key: string
          sent_at?: string | null
          shop_name: string
          status?: string
          tries?: number
        }
        Update: {
          category?: string | null
          created_at?: string
          match_key?: string
          sent_at?: string | null
          shop_name?: string
          status?: string
          tries?: number
        }
        Relationships: []
      }
      shopping_items: {
        Row: {
          cleared_at: string | null
          created_at: string
          created_by: string
          filled_by_dw_at: string | null
          id: string
          is_done: boolean
          title: string
        }
        Insert: {
          cleared_at?: string | null
          created_at?: string
          created_by?: string
          filled_by_dw_at?: string | null
          id?: string
          is_done?: boolean
          title: string
        }
        Update: {
          cleared_at?: string | null
          created_at?: string
          created_by?: string
          filled_by_dw_at?: string | null
          id?: string
          is_done?: boolean
          title?: string
        }
        Relationships: []
      }
      smoking_logs: {
        Row: {
          cigarette_count: number
          created_by: string
          id: string
          recorded_at: string
        }
        Insert: {
          cigarette_count?: number
          created_by: string
          id?: string
          recorded_at?: string
        }
        Update: {
          cigarette_count?: number
          created_by?: string
          id?: string
          recorded_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'smoking_logs_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      transactions: {
        Row: {
          account_id: string | null
          amount: number
          category: string
          created_at: string
          description: string | null
          id: string
          recorded_by: string
          transaction_date: string
          type: string
        }
        Insert: {
          account_id?: string | null
          amount: number
          category: string
          created_at?: string
          description?: string | null
          id?: string
          recorded_by: string
          transaction_date?: string
          type: string
        }
        Update: {
          account_id?: string | null
          amount?: number
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          recorded_by?: string
          transaction_date?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: 'transactions_account_id_fkey'
            columns: ['account_id']
            isOneToOne: false
            referencedRelation: 'accounts'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'transactions_recorded_by_fkey'
            columns: ['recorded_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      transfer_rules: {
        Row: {
          account_id: string
          direction: string
          id: string
          match_key: string
          updated_at: string
        }
        Insert: {
          account_id: string
          direction: string
          id?: string
          match_key: string
          updated_at?: string
        }
        Update: {
          account_id?: string
          direction?: string
          id?: string
          match_key?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'transfer_rules_account_id_fkey'
            columns: ['account_id']
            isOneToOne: false
            referencedRelation: 'accounts'
            referencedColumns: ['id']
          },
        ]
      }
      travel_checklist_items: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          is_done: boolean
          title: string
          travel_plan_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_done?: boolean
          title: string
          travel_plan_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_done?: boolean
          title?: string
          travel_plan_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'travel_checklist_items_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'travel_checklist_items_travel_plan_id_fkey'
            columns: ['travel_plan_id']
            isOneToOne: false
            referencedRelation: 'travel_plans'
            referencedColumns: ['id']
          },
        ]
      }
      travel_plans: {
        Row: {
          budget: number | null
          created_at: string
          created_by: string
          destination: string
          expense_transaction_id: string | null
          id: string
          notes: string | null
          planned_date: string | null
          status: string
        }
        Insert: {
          budget?: number | null
          created_at?: string
          created_by: string
          destination: string
          expense_transaction_id?: string | null
          id?: string
          notes?: string | null
          planned_date?: string | null
          status?: string
        }
        Update: {
          budget?: number | null
          created_at?: string
          created_by?: string
          destination?: string
          expense_transaction_id?: string | null
          id?: string
          notes?: string | null
          planned_date?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: 'travel_plans_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'travel_plans_expense_transaction_id_fkey'
            columns: ['expense_transaction_id']
            isOneToOne: false
            referencedRelation: 'transactions'
            referencedColumns: ['id']
          },
        ]
      }
      travel_wishlist: {
        Row: {
          created_at: string
          created_by: string
          id: string
          notes: string | null
          place_name: string
        }
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          notes?: string | null
          place_name: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          notes?: string | null
          place_name?: string
        }
        Relationships: [
          {
            foreignKeyName: 'travel_wishlist_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      water_logs: {
        Row: {
          amount_glasses: number
          created_by: string
          id: string
          recorded_at: string
        }
        Insert: {
          amount_glasses?: number
          created_by: string
          id?: string
          recorded_at?: string
        }
        Update: {
          amount_glasses?: number
          created_by?: string
          id?: string
          recorded_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'water_logs_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      weight_logs: {
        Row: {
          created_at: string
          created_by: string
          id: string
          recorded_at: string
          weight_kg: number
        }
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          recorded_at?: string
          weight_kg: number
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          recorded_at?: string
          weight_kg?: number
        }
        Relationships: [
          {
            foreignKeyName: 'weight_logs_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
    }
    Views: {
      v_current_balance: {
        Row: {
          balance: number | null
          total_pemasukan: number | null
          total_pengeluaran: number | null
        }
        Relationships: []
      }
      v_current_month_expense: {
        Row: {
          total_pengeluaran_bulan_ini: number | null
        }
        Relationships: []
      }
      v_monthly_summary: {
        Row: {
          category: string | null
          jumlah_transaksi: number | null
          month: string | null
          total: number | null
          type: string | null
        }
        Relationships: []
      }
      v_today_meals: {
        Row: {
          id: string | null
          meal_type: string | null
          menu_description: string | null
          recipe_id: string | null
          recipe_name: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'meal_plans_recipe_id_fkey'
            columns: ['recipe_id']
            isOneToOne: false
            referencedRelation: 'recipes'
            referencedColumns: ['id']
          },
        ]
      }
    }
    Functions: {
      mark_own_money: {
        Args: { p_transaction_id: string }
        Returns: undefined
      }
      correct_transfer: {
        Args: { p_direction?: string; p_transfer_id: string }
        Returns: undefined
      }
      answer_purchase: {
        Args: { p_agreed: boolean; p_id: string }
        Returns: undefined
      }
      answer_staple: {
        Args: { p_sign: string; p_title: string }
        Returns: undefined
      }
      assign_category: {
        Args: { p_category: string; p_pocket_id: string }
        Returns: undefined
      }
      drop_purchase: {
        Args: { p_id: string }
        Returns: undefined
      }
      f_today_reminders: {
        Args: never
        Returns: {
          category: string
          description: string
          is_urgent: boolean
          occurs_at: string
          recurrence: string
          reminder_id: string
          title: string
        }[]
      }
      f_upcoming_reminders: {
        Args: { p_from?: string; p_to?: string }
        Returns: {
          category: string
          description: string
          is_urgent: boolean
          occurs_at: string
          recurrence: string
          reminder_id: string
          title: string
        }[]
      }
      menu_automation: {
        Args: { p_now?: string }
        Returns: Json
      }
      money_plan: {
        Args: { p_month?: string; p_today?: string }
        Returns: Json
      }
      push_public_key: {
        Args: never
        Returns: string | null
      }
      money_todo: {
        Args: { p_today?: string }
        Returns: Json
      }
      latest_item_prices: {
        Args: Record<PropertyKey, never>
        Returns: {
          bought_on: string
          price: number
          title: string
          total: number
          unit: string
        }[]
      }
      move_between_pockets: {
        Args: {
          p_amount: number
          p_from: string | null
          p_month: string
          p_to: string | null
        }
        Returns: undefined
      }
      order_ideas: {
        Args: { p_now?: string }
        Returns: Json
      }
      plan_automation: {
        Args: { p_now?: string }
        Returns: Json
      }
      purchase_advice: {
        Args: { p_category: string; p_price: number; p_today?: string }
        Returns: Json
      }
      record_money_entry: {
        Args: { p_entry: Json }
        Returns: Json
      }
      record_receipt_items: {
        Args: { p_entry_id: string; p_items: Json }
        Returns: undefined
      }
      record_purchase: {
        Args: { p_purchase: Json; p_today?: string }
        Returns: Json
      }
      review_as_transfer: {
        Args: {
          p_account_id: string | null
          p_entry_id: string
          p_other_account_id: string
          p_remember?: boolean
        }
        Returns: Json
      }
      review_money_entry: {
        Args: {
          p_account_id?: string
          p_action: string
          p_category?: string
          p_entry_id: string
          p_remember?: boolean
        }
        Returns: Json
      }
      save_allocations: {
        Args: { p_amounts: Json; p_month: string }
        Returns: undefined
      }
      save_budget_settings: {
        Args: { p_money_now: number; p_month_start_day: number; p_today?: string }
        Returns: undefined
      }
      save_pocket: {
        Args: {
          p_categories: string[]
          p_due_day: number | null
          p_id: string | null
          p_kind: string
          p_leftover: string
          p_name: string
          p_owner_id: string | null
          p_target_amount: number | null
        }
        Returns: string
      }
      seed_default_health_reminder: {
        Args: { p_created_by: string }
        Returns: undefined
      }
      set_account_balance: {
        Args: { p_account_id: string; p_balance: number }
        Returns: undefined
      }
      track_staple: {
        Args: { p_is_tracked: boolean; p_title: string }
        Returns: undefined
      }
      undo_shop_category: {
        Args: { p_match_key: string }
        Returns: undefined
      }
      undo_purchase: {
        Args: { p_id: string }
        Returns: undefined
      }
      set_menu_filling: {
        Args: { p_is_on: boolean }
        Returns: number
      }
      set_plan_filling: {
        Args: { p_is_on: boolean }
        Returns: undefined
      }
      skip_order_idea: {
        Args: { p_name: string }
        Returns: undefined
      }
      staples_overview: {
        Args: { p_now?: string }
        Returns: Json
      }
      document_access: {
        Args: never
        Returns: Json
      }
      set_document_pin: {
        Args: { p_current?: string; p_new: string }
        Returns: string
      }
      stray_document_files: {
        Args: never
        Returns: string[]
      }
      unlock_documents: {
        Args: { p_pin: string }
        Returns: string
      }
      swap_meal: {
        Args: { p_id: string; p_now?: string }
        Returns: string
      }
      undo_money_plan: {
        Args: never
        Returns: undefined
      }
      undo_money_entry: {
        Args: { p_entry_id: string }
        Returns: undefined
      }
      use_money_draft: {
        Args: { p_today?: string }
        Returns: undefined
      }
      wait_for_purchase: {
        Args: {
          p_category: string
          p_name: string
          p_price: number
          p_ready_on: string
          p_reminder_title: string
        }
        Returns: string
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

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never = never,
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
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never,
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
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never,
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
    | keyof DefaultSchema['Enums']
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never
