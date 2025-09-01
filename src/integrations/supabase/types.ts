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
    PostgrestVersion: "12.2.3 (519615d)"
  }
  public: {
    Tables: {
      analytics_events: {
        Row: {
          created_at: string | null
          event_data: Json | null
          event_name: string
          event_type: string
          id: string
          ip_address: unknown | null
          organization_id: string | null
          page_title: string | null
          page_url: string | null
          referrer: string | null
          user_agent: string | null
          user_id: string | null
          utm_campaign: string | null
          utm_medium: string | null
          utm_source: string | null
        }
        Insert: {
          created_at?: string | null
          event_data?: Json | null
          event_name: string
          event_type: string
          id?: string
          ip_address?: unknown | null
          organization_id?: string | null
          page_title?: string | null
          page_url?: string | null
          referrer?: string | null
          user_agent?: string | null
          user_id?: string | null
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Update: {
          created_at?: string | null
          event_data?: Json | null
          event_name?: string
          event_type?: string
          id?: string
          ip_address?: unknown | null
          organization_id?: string | null
          page_title?: string | null
          page_url?: string | null
          referrer?: string | null
          user_agent?: string | null
          user_id?: string | null
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "analytics_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          active: boolean | null
          color: string | null
          created_at: string | null
          description: string | null
          id: string
          name: string
          organization_id: string
          updated_at: string | null
        }
        Insert: {
          active?: boolean | null
          color?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          name: string
          organization_id: string
          updated_at?: string | null
        }
        Update: {
          active?: boolean | null
          color?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          name?: string
          organization_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "categories_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          address: string | null
          city: string | null
          company: string | null
          country: string | null
          created_at: string | null
          email: string | null
          id: string
          name: string
          organization_id: string
          payment_terms: number | null
          phone: string | null
          postal_code: string | null
          status: string | null
          updated_at: string | null
          vat_number: string | null
        }
        Insert: {
          address?: string | null
          city?: string | null
          company?: string | null
          country?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          name: string
          organization_id: string
          payment_terms?: number | null
          phone?: string | null
          postal_code?: string | null
          status?: string | null
          updated_at?: string | null
          vat_number?: string | null
        }
        Update: {
          address?: string | null
          city?: string | null
          company?: string | null
          country?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          name?: string
          organization_id?: string
          payment_terms?: number | null
          phone?: string | null
          postal_code?: string | null
          status?: string | null
          updated_at?: string | null
          vat_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clients_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_note_items: {
        Row: {
          created_at: string | null
          credit_note_id: string
          description: string
          id: string
          organization_id: string
          product_id: string | null
          quantity: number
          tax_rate: number
          total_price: number
          unit_price: number
        }
        Insert: {
          created_at?: string | null
          credit_note_id: string
          description: string
          id?: string
          organization_id: string
          product_id?: string | null
          quantity?: number
          tax_rate?: number
          total_price?: number
          unit_price?: number
        }
        Update: {
          created_at?: string | null
          credit_note_id?: string
          description?: string
          id?: string
          organization_id?: string
          product_id?: string | null
          quantity?: number
          tax_rate?: number
          total_price?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "credit_note_items_credit_note_id_fkey"
            columns: ["credit_note_id"]
            isOneToOne: false
            referencedRelation: "credit_notes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_note_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_note_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_notes: {
        Row: {
          client_id: string
          created_at: string | null
          credit_note_number: string
          custom_taxes_used: string[] | null
          date: string
          id: string
          is_signed: boolean | null
          notes: string | null
          organization_id: string
          original_invoice_id: string | null
          reason: string | null
          status: string | null
          subtotal: number
          tax_amount: number
          total_amount: number
          type: string
          updated_at: string | null
        }
        Insert: {
          client_id: string
          created_at?: string | null
          credit_note_number: string
          custom_taxes_used?: string[] | null
          date?: string
          id?: string
          is_signed?: boolean | null
          notes?: string | null
          organization_id: string
          original_invoice_id?: string | null
          reason?: string | null
          status?: string | null
          subtotal?: number
          tax_amount?: number
          total_amount?: number
          type?: string
          updated_at?: string | null
        }
        Update: {
          client_id?: string
          created_at?: string | null
          credit_note_number?: string
          custom_taxes_used?: string[] | null
          date?: string
          id?: string
          is_signed?: boolean | null
          notes?: string | null
          organization_id?: string
          original_invoice_id?: string | null
          reason?: string | null
          status?: string | null
          subtotal?: number
          tax_amount?: number
          total_amount?: number
          type?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "credit_notes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_notes_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_notes_original_invoice_id_fkey"
            columns: ["original_invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      currencies: {
        Row: {
          code: string
          created_at: string
          decimal_places: number
          id: string
          is_primary: boolean
          name: string
          organization_id: string
          symbol: string
          updated_at: string
        }
        Insert: {
          code: string
          created_at?: string
          decimal_places?: number
          id?: string
          is_primary?: boolean
          name: string
          organization_id: string
          symbol: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          decimal_places?: number
          id?: string
          is_primary?: boolean
          name?: string
          organization_id?: string
          symbol?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "currencies_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_taxes: {
        Row: {
          active: boolean
          applicable_documents: string[]
          created_at: string
          currency_id: string | null
          id: string
          is_fiscal_stamp: boolean
          name: string
          organization_id: string
          type: string
          updated_at: string
          value: number
        }
        Insert: {
          active?: boolean
          applicable_documents?: string[]
          created_at?: string
          currency_id?: string | null
          id?: string
          is_fiscal_stamp?: boolean
          name: string
          organization_id: string
          type: string
          updated_at?: string
          value: number
        }
        Update: {
          active?: boolean
          applicable_documents?: string[]
          created_at?: string
          currency_id?: string | null
          id?: string
          is_fiscal_stamp?: boolean
          name?: string
          organization_id?: string
          type?: string
          updated_at?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "custom_taxes_currency_id_fkey"
            columns: ["currency_id"]
            isOneToOne: false
            referencedRelation: "currencies"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_note_items: {
        Row: {
          created_at: string | null
          delivered_quantity: number
          delivery_note_id: string
          description: string
          id: string
          organization_id: string
          product_id: string | null
          quantity: number
          status: string | null
          tax_rate: number | null
          total_price: number | null
          unit_price: number | null
        }
        Insert: {
          created_at?: string | null
          delivered_quantity?: number
          delivery_note_id: string
          description: string
          id?: string
          organization_id: string
          product_id?: string | null
          quantity?: number
          status?: string | null
          tax_rate?: number | null
          total_price?: number | null
          unit_price?: number | null
        }
        Update: {
          created_at?: string | null
          delivered_quantity?: number
          delivery_note_id?: string
          description?: string
          id?: string
          organization_id?: string
          product_id?: string | null
          quantity?: number
          status?: string | null
          tax_rate?: number | null
          total_price?: number | null
          unit_price?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "delivery_note_items_delivery_note_id_fkey"
            columns: ["delivery_note_id"]
            isOneToOne: false
            referencedRelation: "delivery_notes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delivery_note_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delivery_note_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_notes: {
        Row: {
          client_id: string
          created_at: string | null
          date: string
          delivery_address: string | null
          delivery_number: string
          expected_delivery_date: string | null
          id: string
          is_signed: boolean | null
          notes: string | null
          organization_id: string
          status: string | null
          updated_at: string | null
        }
        Insert: {
          client_id: string
          created_at?: string | null
          date?: string
          delivery_address?: string | null
          delivery_number: string
          expected_delivery_date?: string | null
          id?: string
          is_signed?: boolean | null
          notes?: string | null
          organization_id: string
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          client_id?: string
          created_at?: string | null
          date?: string
          delivery_address?: string | null
          delivery_number?: string
          expected_delivery_date?: string | null
          id?: string
          is_signed?: boolean | null
          notes?: string | null
          organization_id?: string
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "delivery_notes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delivery_notes_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      document_numberings: {
        Row: {
          created_at: string
          document_type: string
          format: string
          id: string
          next_number: number
          organization_id: string
          prefix: string
          reset_frequency: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          document_type: string
          format?: string
          id?: string
          next_number?: number
          organization_id: string
          prefix: string
          reset_frequency?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          document_type?: string
          format?: string
          id?: string
          next_number?: number
          organization_id?: string
          prefix?: string
          reset_frequency?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_numberings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      email_log: {
        Row: {
          created_at: string
          email_address: string
          error_message: string | null
          id: string
          organization_id: string
          sent_at: string
          status: string
          subject: string
          template: string
          user_id: string
        }
        Insert: {
          created_at?: string
          email_address: string
          error_message?: string | null
          id?: string
          organization_id: string
          sent_at?: string
          status?: string
          subject: string
          template: string
          user_id: string
        }
        Update: {
          created_at?: string
          email_address?: string
          error_message?: string | null
          id?: string
          organization_id?: string
          sent_at?: string
          status?: string
          subject?: string
          template?: string
          user_id?: string
        }
        Relationships: []
      }
      exchange_rates: {
        Row: {
          created_at: string
          created_by: string | null
          from_currency_id: string
          id: string
          organization_id: string
          rate: number
          to_currency_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          from_currency_id: string
          id?: string
          organization_id: string
          rate: number
          to_currency_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          from_currency_id?: string
          id?: string
          organization_id?: string
          rate?: number
          to_currency_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "exchange_rates_from_currency_id_fkey"
            columns: ["from_currency_id"]
            isOneToOne: false
            referencedRelation: "currencies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exchange_rates_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exchange_rates_to_currency_id_fkey"
            columns: ["to_currency_id"]
            isOneToOne: false
            referencedRelation: "currencies"
            referencedColumns: ["id"]
          },
        ]
      }
      forecasts_monthly: {
        Row: {
          created_at: string
          generated_at: string
          id: string
          method_used: string
          month: string
          organization_id: string
          reliability_score: number
          revenue_lower: number
          revenue_pred: number
          revenue_upper: number
        }
        Insert: {
          created_at?: string
          generated_at?: string
          id?: string
          method_used?: string
          month: string
          organization_id: string
          reliability_score?: number
          revenue_lower: number
          revenue_pred: number
          revenue_upper: number
        }
        Update: {
          created_at?: string
          generated_at?: string
          id?: string
          method_used?: string
          month?: string
          organization_id?: string
          reliability_score?: number
          revenue_lower?: number
          revenue_pred?: number
          revenue_upper?: number
        }
        Relationships: []
      }
      global_settings: {
        Row: {
          allow_negative_stock: boolean
          created_at: string
          credit_default_currency_id: string | null
          credit_template: string | null
          delivery_note_template: string | null
          footer_content: string | null
          footer_display: string | null
          id: string
          invoice_template: string | null
          organization_id: string
          primary_currency: string | null
          quote_template: string | null
          show_discount: boolean | null
          show_fiscal_stamp: boolean | null
          unified_template: string | null
          updated_at: string
          use_unified_template: boolean | null
        }
        Insert: {
          allow_negative_stock?: boolean
          created_at?: string
          credit_default_currency_id?: string | null
          credit_template?: string | null
          delivery_note_template?: string | null
          footer_content?: string | null
          footer_display?: string | null
          id?: string
          invoice_template?: string | null
          organization_id: string
          primary_currency?: string | null
          quote_template?: string | null
          show_discount?: boolean | null
          show_fiscal_stamp?: boolean | null
          unified_template?: string | null
          updated_at?: string
          use_unified_template?: boolean | null
        }
        Update: {
          allow_negative_stock?: boolean
          created_at?: string
          credit_default_currency_id?: string | null
          credit_template?: string | null
          delivery_note_template?: string | null
          footer_content?: string | null
          footer_display?: string | null
          id?: string
          invoice_template?: string | null
          organization_id?: string
          primary_currency?: string | null
          quote_template?: string | null
          show_discount?: boolean | null
          show_fiscal_stamp?: boolean | null
          unified_template?: string | null
          updated_at?: string
          use_unified_template?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_credit_default_currency"
            columns: ["credit_default_currency_id"]
            isOneToOne: false
            referencedRelation: "currencies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "global_settings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      invoice_items: {
        Row: {
          created_at: string | null
          description: string
          discount: number | null
          discount_type: string | null
          id: string
          invoice_id: string
          organization_id: string
          product_id: string | null
          quantity: number
          tax_rate: number
          total_price: number
          unit_price: number
        }
        Insert: {
          created_at?: string | null
          description: string
          discount?: number | null
          discount_type?: string | null
          id?: string
          invoice_id: string
          organization_id: string
          product_id?: string | null
          quantity?: number
          tax_rate?: number
          total_price?: number
          unit_price?: number
        }
        Update: {
          created_at?: string | null
          description?: string
          discount?: number | null
          discount_type?: string | null
          id?: string
          invoice_id?: string
          organization_id?: string
          product_id?: string | null
          quantity?: number
          tax_rate?: number
          total_price?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "invoice_items_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoice_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoice_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          advance_amount: number | null
          amount_paid: number | null
          balance_due: number | null
          client_id: string
          created_at: string | null
          currency_id: string | null
          custom_taxes_used: string[] | null
          date: string | null
          due_date: string | null
          est_annulee: boolean | null
          has_advance: boolean | null
          id: string
          invoice_number: string | null
          is_signed: boolean | null
          notes: string | null
          number_editing_unlocked: boolean | null
          number_editing_unlocked_at: string | null
          number_editing_unlocked_by: string | null
          organization_id: string
          sales_channel: string | null
          status: string | null
          subject: string | null
          subtotal: number
          tax_amount: number
          total_amount: number
          updated_at: string | null
          use_vat: boolean | null
        }
        Insert: {
          advance_amount?: number | null
          amount_paid?: number | null
          balance_due?: number | null
          client_id: string
          created_at?: string | null
          currency_id?: string | null
          custom_taxes_used?: string[] | null
          date?: string | null
          due_date?: string | null
          est_annulee?: boolean | null
          has_advance?: boolean | null
          id?: string
          invoice_number?: string | null
          is_signed?: boolean | null
          notes?: string | null
          number_editing_unlocked?: boolean | null
          number_editing_unlocked_at?: string | null
          number_editing_unlocked_by?: string | null
          organization_id: string
          sales_channel?: string | null
          status?: string | null
          subject?: string | null
          subtotal?: number
          tax_amount?: number
          total_amount?: number
          updated_at?: string | null
          use_vat?: boolean | null
        }
        Update: {
          advance_amount?: number | null
          amount_paid?: number | null
          balance_due?: number | null
          client_id?: string
          created_at?: string | null
          currency_id?: string | null
          custom_taxes_used?: string[] | null
          date?: string | null
          due_date?: string | null
          est_annulee?: boolean | null
          has_advance?: boolean | null
          id?: string
          invoice_number?: string | null
          is_signed?: boolean | null
          notes?: string | null
          number_editing_unlocked?: boolean | null
          number_editing_unlocked_at?: string | null
          number_editing_unlocked_by?: string | null
          organization_id?: string
          sales_channel?: string | null
          status?: string | null
          subject?: string | null
          subtotal?: number
          tax_amount?: number
          total_amount?: number
          updated_at?: string | null
          use_vat?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "invoices_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_currency_id_fkey"
            columns: ["currency_id"]
            isOneToOne: false
            referencedRelation: "currencies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      konnect_payments: {
        Row: {
          amount: number
          client_email: string | null
          client_name: string | null
          client_phone: string | null
          created_at: string
          id: string
          invoice_id: string | null
          konnect_response: Json | null
          organization_id: string
          pay_url: string | null
          payment_ref: string
          status: string
          updated_at: string
          webhook_logs: Json[] | null
        }
        Insert: {
          amount: number
          client_email?: string | null
          client_name?: string | null
          client_phone?: string | null
          created_at?: string
          id?: string
          invoice_id?: string | null
          konnect_response?: Json | null
          organization_id: string
          pay_url?: string | null
          payment_ref: string
          status?: string
          updated_at?: string
          webhook_logs?: Json[] | null
        }
        Update: {
          amount?: number
          client_email?: string | null
          client_name?: string | null
          client_phone?: string | null
          created_at?: string
          id?: string
          invoice_id?: string | null
          konnect_response?: Json | null
          organization_id?: string
          pay_url?: string | null
          payment_ref?: string
          status?: string
          updated_at?: string
          webhook_logs?: Json[] | null
        }
        Relationships: [
          {
            foreignKeyName: "konnect_payments_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_history: {
        Row: {
          action: string
          created_at: string
          details: Json | null
          id: string
          organization_id: string
          performed_by: string | null
        }
        Insert: {
          action: string
          created_at?: string
          details?: Json | null
          id?: string
          organization_id: string
          performed_by?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          details?: Json | null
          id?: string
          organization_id?: string
          performed_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organization_history_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          address: string | null
          created_at: string | null
          email: string | null
          id: string
          logo_url: string | null
          name: string
          phone: string | null
          plan: string | null
          signature_url: string | null
          status: string | null
          subscription_end: string | null
          subscription_start: string | null
          updated_at: string | null
          updated_by: string | null
          vat_number: string | null
          website: string | null
        }
        Insert: {
          address?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          logo_url?: string | null
          name: string
          phone?: string | null
          plan?: string | null
          signature_url?: string | null
          status?: string | null
          subscription_end?: string | null
          subscription_start?: string | null
          updated_at?: string | null
          updated_by?: string | null
          vat_number?: string | null
          website?: string | null
        }
        Update: {
          address?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          logo_url?: string | null
          name?: string
          phone?: string | null
          plan?: string | null
          signature_url?: string | null
          status?: string | null
          subscription_end?: string | null
          subscription_start?: string | null
          updated_at?: string | null
          updated_by?: string | null
          vat_number?: string | null
          website?: string | null
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          id: string
          invoice_id: string
          notes: string | null
          organization_id: string
          payment_date: string
          payment_method: string
          reference: string | null
          updated_at: string
        }
        Insert: {
          amount: number
          created_at?: string
          id?: string
          invoice_id: string
          notes?: string | null
          organization_id: string
          payment_date?: string
          payment_method: string
          reference?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          invoice_id?: string
          notes?: string | null
          organization_id?: string
          payment_date?: string
          payment_method?: string
          reference?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          active: boolean | null
          category: string | null
          created_at: string | null
          description: string | null
          id: string
          name: string
          organization_id: string
          price: number
          sku: string | null
          stock_quantity: number | null
          tax_rate: number | null
          track_stock: boolean | null
          unit: string | null
          updated_at: string | null
        }
        Insert: {
          active?: boolean | null
          category?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          name: string
          organization_id: string
          price?: number
          sku?: string | null
          stock_quantity?: number | null
          tax_rate?: number | null
          track_stock?: boolean | null
          unit?: string | null
          updated_at?: string | null
        }
        Update: {
          active?: boolean | null
          category?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          name?: string
          organization_id?: string
          price?: number
          sku?: string | null
          stock_quantity?: number | null
          tax_rate?: number | null
          track_stock?: boolean | null
          unit?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "products_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string | null
          email: string | null
          first_name: string | null
          id: string
          last_name: string | null
          organization_id: string
          role: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          email?: string | null
          first_name?: string | null
          id?: string
          last_name?: string | null
          organization_id: string
          role?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          email?: string | null
          first_name?: string | null
          id?: string
          last_name?: string | null
          organization_id?: string
          role?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      promo_codes: {
        Row: {
          active: boolean
          applicable_plans: string[] | null
          code: string
          created_at: string
          created_by: string | null
          current_uses: number
          description: string | null
          discount_type: string
          discount_value: number
          id: string
          max_uses: number | null
          updated_at: string
          valid_from: string
          valid_until: string | null
        }
        Insert: {
          active?: boolean
          applicable_plans?: string[] | null
          code: string
          created_at?: string
          created_by?: string | null
          current_uses?: number
          description?: string | null
          discount_type: string
          discount_value: number
          id?: string
          max_uses?: number | null
          updated_at?: string
          valid_from?: string
          valid_until?: string | null
        }
        Update: {
          active?: boolean
          applicable_plans?: string[] | null
          code?: string
          created_at?: string
          created_by?: string | null
          current_uses?: number
          description?: string | null
          discount_type?: string
          discount_value?: number
          id?: string
          max_uses?: number | null
          updated_at?: string
          valid_from?: string
          valid_until?: string | null
        }
        Relationships: []
      }
      purchase_order_items: {
        Row: {
          created_at: string | null
          description: string
          id: string
          organization_id: string
          product_id: string | null
          purchase_order_id: string
          quantity: number
          received_quantity: number | null
          tax_rate: number
          total_price: number
          unit_price: number
        }
        Insert: {
          created_at?: string | null
          description: string
          id?: string
          organization_id: string
          product_id?: string | null
          purchase_order_id: string
          quantity?: number
          received_quantity?: number | null
          tax_rate?: number
          total_price?: number
          unit_price?: number
        }
        Update: {
          created_at?: string | null
          description?: string
          id?: string
          organization_id?: string
          product_id?: string | null
          purchase_order_id?: string
          quantity?: number
          received_quantity?: number | null
          tax_rate?: number
          total_price?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "purchase_order_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_order_items_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_orders: {
        Row: {
          created_at: string | null
          date: string
          delivery_address: string | null
          discount: number | null
          expected_delivery_date: string | null
          id: string
          notes: string | null
          organization_id: string
          purchase_order_number: string
          status: string | null
          subtotal: number
          supplier_id: string
          tax_amount: number
          total_amount: number
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          date?: string
          delivery_address?: string | null
          discount?: number | null
          expected_delivery_date?: string | null
          id?: string
          notes?: string | null
          organization_id: string
          purchase_order_number: string
          status?: string | null
          subtotal?: number
          supplier_id: string
          tax_amount?: number
          total_amount?: number
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          date?: string
          delivery_address?: string | null
          discount?: number | null
          expected_delivery_date?: string | null
          id?: string
          notes?: string | null
          organization_id?: string
          purchase_order_number?: string
          status?: string | null
          subtotal?: number
          supplier_id?: string
          tax_amount?: number
          total_amount?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "purchase_orders_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_orders_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_items: {
        Row: {
          created_at: string | null
          description: string
          discount: number | null
          discount_type: string | null
          id: string
          organization_id: string
          product_id: string | null
          quantity: number
          quote_id: string
          tax_rate: number
          total_price: number
          unit_price: number
        }
        Insert: {
          created_at?: string | null
          description: string
          discount?: number | null
          discount_type?: string | null
          id?: string
          organization_id: string
          product_id?: string | null
          quantity?: number
          quote_id: string
          tax_rate?: number
          total_price?: number
          unit_price?: number
        }
        Update: {
          created_at?: string | null
          description?: string
          discount?: number | null
          discount_type?: string | null
          id?: string
          organization_id?: string
          product_id?: string | null
          quantity?: number
          quote_id?: string
          tax_rate?: number
          total_price?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "quote_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_items_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      quotes: {
        Row: {
          client_id: string
          created_at: string | null
          currency_id: string | null
          custom_taxes_used: string[] | null
          date: string
          id: string
          is_signed: boolean | null
          notes: string | null
          organization_id: string
          quote_number: string
          status: string | null
          subject: string | null
          subtotal: number
          tax_amount: number
          total_amount: number
          updated_at: string | null
          use_vat: boolean | null
          valid_until: string | null
        }
        Insert: {
          client_id: string
          created_at?: string | null
          currency_id?: string | null
          custom_taxes_used?: string[] | null
          date?: string
          id?: string
          is_signed?: boolean | null
          notes?: string | null
          organization_id: string
          quote_number: string
          status?: string | null
          subject?: string | null
          subtotal?: number
          tax_amount?: number
          total_amount?: number
          updated_at?: string | null
          use_vat?: boolean | null
          valid_until?: string | null
        }
        Update: {
          client_id?: string
          created_at?: string | null
          currency_id?: string | null
          custom_taxes_used?: string[] | null
          date?: string
          id?: string
          is_signed?: boolean | null
          notes?: string | null
          organization_id?: string
          quote_number?: string
          status?: string | null
          subject?: string | null
          subtotal?: number
          tax_amount?: number
          total_amount?: number
          updated_at?: string | null
          use_vat?: boolean | null
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "quotes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_currency_id_fkey"
            columns: ["currency_id"]
            isOneToOne: false
            referencedRelation: "currencies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      roles: {
        Row: {
          created_at: string
          id: string
          name: string
          organization_id: string
          permissions: Json
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          organization_id: string
          permissions?: Json
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          organization_id?: string
          permissions?: Json
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "roles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_reports: {
        Row: {
          created_at: string | null
          created_by: string | null
          id: string
          is_public: boolean | null
          name: string
          organization_id: string
          parameters: Json | null
          report_type: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_public?: boolean | null
          name: string
          organization_id: string
          parameters?: Json | null
          report_type: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_public?: boolean | null
          name?: string
          organization_id?: string
          parameters?: Json | null
          report_type?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "saved_reports_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saved_reports_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_movements: {
        Row: {
          created_at: string | null
          created_by: string | null
          id: string
          movement_type: string
          notes: string | null
          organization_id: string
          product_id: string
          quantity: number
          reason: string | null
          reference_id: string | null
          reference_type: string | null
          unit_cost: number | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          id?: string
          movement_type: string
          notes?: string | null
          organization_id: string
          product_id: string
          quantity: number
          reason?: string | null
          reference_id?: string | null
          reference_type?: string | null
          unit_cost?: number | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          id?: string
          movement_type?: string
          notes?: string | null
          organization_id?: string
          product_id?: string
          quantity?: number
          reason?: string | null
          reference_id?: string | null
          reference_type?: string | null
          unit_cost?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_movements_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          address: string | null
          business_sector: string | null
          city: string | null
          contact_name: string | null
          country: string | null
          created_at: string | null
          email: string | null
          id: string
          internal_notes: string | null
          name: string
          organization_id: string
          phone: string | null
          postal_code: string | null
          status: string | null
          updated_at: string | null
          vat_number: string | null
        }
        Insert: {
          address?: string | null
          business_sector?: string | null
          city?: string | null
          contact_name?: string | null
          country?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          internal_notes?: string | null
          name: string
          organization_id: string
          phone?: string | null
          postal_code?: string | null
          status?: string | null
          updated_at?: string | null
          vat_number?: string | null
        }
        Update: {
          address?: string | null
          business_sector?: string | null
          city?: string | null
          contact_name?: string | null
          country?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          internal_notes?: string | null
          name?: string
          organization_id?: string
          phone?: string | null
          postal_code?: string | null
          status?: string | null
          updated_at?: string | null
          vat_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "suppliers_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_sync_stock_for_organization: {
        Args: { target_org_id: string }
        Returns: string
      }
      auto_lock_old_unlocked_invoices: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      can_access_feature: {
        Args: { feature_name: string }
        Returns: boolean
      }
      cancel_invoice: {
        Args: { invoice_id: string; motif?: string }
        Returns: undefined
      }
      change_invoice_to_draft: {
        Args: { invoice_id: string }
        Returns: undefined
      }
      check_invoice_sequence_integrity: {
        Args: { check_year?: number; org_id: string }
        Returns: {
          actual_count: number
          expected_count: number
          has_gaps: boolean
          missing_numbers: string[]
          year: number
        }[]
      }
      check_plan_limits: {
        Args: { limit_type: string }
        Returns: number
      }
      cleanup_orphaned_auth_users: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      convert_all_invoices_to_draft: {
        Args: { org_id: string }
        Returns: string
      }
      correct_invoice_date: {
        Args: { p_invoice_number: string; p_new_date: string }
        Returns: undefined
      }
      delete_all_organization_invoices: {
        Args: { org_id: string }
        Returns: string
      }
      delete_orphaned_auth_user: {
        Args: { user_email: string }
        Returns: string
      }
      extend_subscription: {
        Args: { months: number; org_id: string }
        Returns: undefined
      }
      generate_document_number: {
        Args: { doc_type: string; org_id: string }
        Returns: string
      }
      generate_invoice_number_transaction: {
        Args: { org_id: string }
        Returns: string
      }
      generate_revenue_forecast: {
        Args: { horizon_months?: number; org_id: string }
        Returns: {
          method_used: string
          month: string
          reliability_score: number
          revenue_lower: number
          revenue_pred: number
          revenue_upper: number
        }[]
      }
      get_analytics_stats: {
        Args: { end_date?: string; start_date?: string }
        Returns: {
          conversion_rate: number
          paid_signups: number
          total_visits: number
          trial_signups: number
          trial_to_paid_rate: number
          unique_visitors: number
        }[]
      }
      get_ca_par_categorie: {
        Args: Record<PropertyKey, never>
        Returns: {
          category: string
          total_amount: number
        }[]
      }
      get_daily_visits: {
        Args: { end_date?: string; start_date?: string }
        Returns: {
          unique_visitors: number
          visit_date: string
          visits: number
        }[]
      }
      get_document_numbering_config: {
        Args: { p_document_type: string; p_organization_id: string }
        Returns: {
          format: string
          next_number: number
          prefix: string
          reset_frequency: string
        }[]
      }
      get_latest_invoice_date: {
        Args: { org_id: string }
        Returns: string
      }
      get_net_revenue_with_credit_notes: {
        Args: { end_date: string; org_id: string; start_date: string }
        Returns: {
          net_revenue: number
        }[]
      }
      get_organization_documents_count: {
        Args: { org_id: string }
        Returns: {
          credit_notes_count: number
          delivery_notes_count: number
          invoices_count: number
          quotes_count: number
          total_count: number
        }[]
      }
      get_recouvrement_data: {
        Args: { sel_month: number; sel_year: number }
        Returns: {
          amount_paid: number
          amount_total: number
          client_id: string
          client_name: string
          date: string
          days_late: number
          id: string
          invoice_number: string
          status: string
        }[]
      }
      get_stock_actuel: {
        Args: Record<PropertyKey, never>
        Returns: {
          active: boolean
          category: string
          id: string
          name: string
          price: number
          sku: string
          stock_quantity: number
        }[]
      }
      get_subscription_status: {
        Args: { end_date: string; start_date: string }
        Returns: string
      }
      get_top_pages: {
        Args: { end_date?: string; limit_count?: number; start_date?: string }
        Returns: {
          page_url: string
          unique_visitors: number
          visits: number
        }[]
      }
      get_user_emails: {
        Args: { user_ids: string[] }
        Returns: {
          email: string
          id: string
        }[]
      }
      get_user_organization_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_user_organization_plan: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      initialize_document_numberings: {
        Args: { org_id: string }
        Returns: undefined
      }
      insert_analytics_event: {
        Args: {
          p_event_data?: Json
          p_event_name: string
          p_event_type: string
          p_page_title?: string
          p_page_url?: string
        }
        Returns: string
      }
      is_superadmin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      lock_invoice_number_editing: {
        Args: { invoice_id: string }
        Returns: undefined
      }
      log_organization_action: {
        Args: {
          p_action: string
          p_details?: Json
          p_organization_id: string
          p_performed_by?: string
        }
        Returns: undefined
      }
      mark_invoice_as_paid: {
        Args: { invoice_id: string }
        Returns: undefined
      }
      process_credit_note_stock_updates: {
        Args: { p_credit_note_id: string }
        Returns: undefined
      }
      process_invoice_stock_updates: {
        Args: { p_invoice_id: string; p_movement_type: string }
        Returns: undefined
      }
      repair_and_clean_sequence: {
        Args: { doc_type: string; org_id: string; target_year?: number }
        Returns: string
      }
      repair_invoice_numbering: {
        Args: { org_id: string }
        Returns: string
      }
      restore_invoice_to_draft: {
        Args: { invoice_id: string }
        Returns: undefined
      }
      show_suspicious_invoice_dates: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          invoice_date: string
          invoice_number: string
          suggested_year: number
        }[]
      }
      sync_stock_for_existing_invoices: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      sync_stock_for_validated_invoices: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      unlock_invoice_number_editing: {
        Args: { invoice_id: string }
        Returns: undefined
      }
      update_invoice_date: {
        Args: { p_invoice_id: string; p_new_date: string }
        Returns: undefined
      }
      update_product_stock: {
        Args: {
          p_movement_type: string
          p_notes?: string
          p_product_id: string
          p_quantity_change: number
          p_reason?: string
          p_reference_id?: string
          p_reference_type?: string
        }
        Returns: undefined
      }
      update_stock_for_single_invoice: {
        Args: { invoice_id: string }
        Returns: undefined
      }
      update_stock_on_invoice_validation_single: {
        Args: { invoice_id: string }
        Returns: undefined
      }
      use_promo_code: {
        Args: { p_code: string }
        Returns: boolean
      }
      validate_all_draft_invoices: {
        Args: { org_id: string }
        Returns: string
      }
      validate_invoice: {
        Args: { invoice_id: string }
        Returns: undefined
      }
      validate_invoice_simple: {
        Args: { invoice_id: string; org_id: string }
        Returns: undefined
      }
      validate_promo_code: {
        Args: { p_code: string; p_plan?: string }
        Returns: {
          discount_type: string
          discount_value: number
          message: string
          valid: boolean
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
  public: {
    Enums: {},
  },
} as const
