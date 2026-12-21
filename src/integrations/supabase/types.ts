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
      alerts: {
        Row: {
          created_at: string
          id: string
          is_resolved: boolean
          location: string
          message: string
          type: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_resolved?: boolean
          location: string
          message: string
          type?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_resolved?: boolean
          location?: string
          message?: string
          type?: string
        }
        Relationships: []
      }
      b2b_allocations: {
        Row: {
          client_id: string
          created_at: string
          flavor_id: string
          id: string
          max_quantity: number
          period: string
        }
        Insert: {
          client_id: string
          created_at?: string
          flavor_id: string
          id?: string
          max_quantity: number
          period?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          flavor_id?: string
          id?: string
          max_quantity?: number
          period?: string
        }
        Relationships: [
          {
            foreignKeyName: "b2b_allocations_flavor_id_fkey"
            columns: ["flavor_id"]
            isOneToOne: false
            referencedRelation: "flavors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "b2b_allocations_flavor_id_fkey"
            columns: ["flavor_id"]
            isOneToOne: false
            referencedRelation: "freezer_summary"
            referencedColumns: ["flavor_id"]
          },
        ]
      }
      b2b_order_items: {
        Row: {
          flavor_id: string
          id: string
          order_id: string
          price: number
          quantity: number
        }
        Insert: {
          flavor_id: string
          id?: string
          order_id: string
          price?: number
          quantity: number
        }
        Update: {
          flavor_id?: string
          id?: string
          order_id?: string
          price?: number
          quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "b2b_order_items_flavor_id_fkey"
            columns: ["flavor_id"]
            isOneToOne: false
            referencedRelation: "flavors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "b2b_order_items_flavor_id_fkey"
            columns: ["flavor_id"]
            isOneToOne: false
            referencedRelation: "freezer_summary"
            referencedColumns: ["flavor_id"]
          },
          {
            foreignKeyName: "b2b_order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "b2b_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      b2b_orders: {
        Row: {
          archive_reason: string | null
          archived_at: string | null
          archived_by: string | null
          client_id: string | null
          client_request_id: string | null
          created_at: string
          delivery_date: string | null
          id: string
          notes: string | null
          order_number: string
          status: string
          updated_at: string
        }
        Insert: {
          archive_reason?: string | null
          archived_at?: string | null
          archived_by?: string | null
          client_id?: string | null
          client_request_id?: string | null
          created_at?: string
          delivery_date?: string | null
          id?: string
          notes?: string | null
          order_number?: string
          status?: string
          updated_at?: string
        }
        Update: {
          archive_reason?: string | null
          archived_at?: string | null
          archived_by?: string | null
          client_id?: string | null
          client_request_id?: string | null
          created_at?: string
          delivery_date?: string | null
          id?: string
          notes?: string | null
          order_number?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      b2b_reservations: {
        Row: {
          created_at: string
          flavor_id: string
          id: string
          is_active: boolean
          order_id: string
          quantity: number
        }
        Insert: {
          created_at?: string
          flavor_id: string
          id?: string
          is_active?: boolean
          order_id: string
          quantity: number
        }
        Update: {
          created_at?: string
          flavor_id?: string
          id?: string
          is_active?: boolean
          order_id?: string
          quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "b2b_reservations_flavor_id_fkey"
            columns: ["flavor_id"]
            isOneToOne: false
            referencedRelation: "flavors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "b2b_reservations_flavor_id_fkey"
            columns: ["flavor_id"]
            isOneToOne: false
            referencedRelation: "freezer_summary"
            referencedColumns: ["flavor_id"]
          },
          {
            foreignKeyName: "b2b_reservations_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "b2b_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_items: {
        Row: {
          batch_id: string | null
          delivery_point_id: string
          flavor_id: string
          id: string
          quantity: number
        }
        Insert: {
          batch_id?: string | null
          delivery_point_id: string
          flavor_id: string
          id?: string
          quantity: number
        }
        Update: {
          batch_id?: string | null
          delivery_point_id?: string
          flavor_id?: string
          id?: string
          quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "delivery_items_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "production_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delivery_items_delivery_point_id_fkey"
            columns: ["delivery_point_id"]
            isOneToOne: false
            referencedRelation: "delivery_points"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delivery_items_flavor_id_fkey"
            columns: ["flavor_id"]
            isOneToOne: false
            referencedRelation: "flavors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delivery_items_flavor_id_fkey"
            columns: ["flavor_id"]
            isOneToOne: false
            referencedRelation: "freezer_summary"
            referencedColumns: ["flavor_id"]
          },
        ]
      }
      delivery_points: {
        Row: {
          address: string
          archive_reason: string | null
          archived_at: string | null
          archived_by: string | null
          created_at: string
          delivered_at: string | null
          delivery_date: string
          driver_id: string | null
          id: string
          lat: number | null
          lng: number | null
          location_id: string | null
          name: string
          recipient_confirmed: boolean
          recipient_confirmed_at: string | null
          signature_data: string | null
          status: string
          transfer_order_id: string | null
          truck_id: string | null
        }
        Insert: {
          address: string
          archive_reason?: string | null
          archived_at?: string | null
          archived_by?: string | null
          created_at?: string
          delivered_at?: string | null
          delivery_date?: string
          driver_id?: string | null
          id?: string
          lat?: number | null
          lng?: number | null
          location_id?: string | null
          name: string
          recipient_confirmed?: boolean
          recipient_confirmed_at?: string | null
          signature_data?: string | null
          status?: string
          transfer_order_id?: string | null
          truck_id?: string | null
        }
        Update: {
          address?: string
          archive_reason?: string | null
          archived_at?: string | null
          archived_by?: string | null
          created_at?: string
          delivered_at?: string | null
          delivery_date?: string
          driver_id?: string | null
          id?: string
          lat?: number | null
          lng?: number | null
          location_id?: string | null
          name?: string
          recipient_confirmed?: boolean
          recipient_confirmed_at?: string | null
          signature_data?: string | null
          status?: string
          transfer_order_id?: string | null
          truck_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "delivery_points_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "pos_location_summary"
            referencedColumns: ["location_id"]
          },
          {
            foreignKeyName: "delivery_points_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "pos_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delivery_points_truck_id_fkey"
            columns: ["truck_id"]
            isOneToOne: false
            referencedRelation: "pos_location_summary"
            referencedColumns: ["location_id"]
          },
          {
            foreignKeyName: "delivery_points_truck_id_fkey"
            columns: ["truck_id"]
            isOneToOne: false
            referencedRelation: "pos_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delivery_points_transfer_order_id_fkey"
            columns: ["transfer_order_id"]
            isOneToOne: false
            referencedRelation: "transfer_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      dry_products: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name: string
          optimal_qty: number
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          optimal_qty?: number
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          optimal_qty?: number
        }
        Relationships: []
      }
      dry_stock_report_items: {
        Row: {
          current_qty: number
          id: string
          optimal_qty: number
          product_id: string
          report_id: string
          shortage_qty: number
        }
        Insert: {
          current_qty: number
          id?: string
          optimal_qty: number
          product_id: string
          report_id: string
          shortage_qty?: number
        }
        Update: {
          current_qty?: number
          id?: string
          optimal_qty?: number
          product_id?: string
          report_id?: string
          shortage_qty?: number
        }
        Relationships: [
          {
            foreignKeyName: "dry_stock_report_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "dry_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dry_stock_report_items_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "dry_stock_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      dry_stock_reports: {
        Row: {
          created_at: string
          created_by: string
          id: string
          location_id: string
        }
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          location_id: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          location_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dry_stock_reports_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "pos_location_summary"
            referencedColumns: ["location_id"]
          },
          {
            foreignKeyName: "dry_stock_reports_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "pos_locations"
            referencedColumns: ["id"]
          },
        ]
      }
      flavors: {
        Row: {
          b2b_visible_qty: number
          category: string
          color: string
          created_at: string
          default_net_weight: number | null
          id: string
          is_active: boolean
          is_b2b_available: boolean
          is_returnable_packaging: boolean
          name: string
          price: number
          slug: string
          updated_at: string
        }
        Insert: {
          b2b_visible_qty?: number
          category?: string
          color?: string
          created_at?: string
          default_net_weight?: number | null
          id?: string
          is_active?: boolean
          is_b2b_available?: boolean
          is_returnable_packaging?: boolean
          name: string
          price?: number
          slug: string
          updated_at?: string
        }
        Update: {
          b2b_visible_qty?: number
          category?: string
          color?: string
          created_at?: string
          default_net_weight?: number | null
          id?: string
          is_active?: boolean
          is_b2b_available?: boolean
          is_returnable_packaging?: boolean
          name?: string
          price?: number
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      ice_classics: {
        Row: {
          classic_type: Database["public"]["Enums"]["classic_type"]
          flavor_id: string
          id: string
        }
        Insert: {
          classic_type: Database["public"]["Enums"]["classic_type"]
          flavor_id: string
          id?: string
        }
        Update: {
          classic_type?: Database["public"]["Enums"]["classic_type"]
          flavor_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ice_classics_flavor_id_fkey"
            columns: ["flavor_id"]
            isOneToOne: true
            referencedRelation: "flavors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ice_classics_flavor_id_fkey"
            columns: ["flavor_id"]
            isOneToOne: true
            referencedRelation: "freezer_summary"
            referencedColumns: ["flavor_id"]
          },
        ]
      }
      inventory_moves: {
        Row: {
          batch_id: string
          batch_type: string
          created_at: string
          created_by: string | null
          employee_id: string | null
          from_location: string | null
          id: string
          notes: string | null
          quantity: number
          signature_url: string | null
          to_location: string | null
          type: Database["public"]["Enums"]["inventory_move_type"]
          weight_net_total: number | null
        }
        Insert: {
          batch_id: string
          batch_type?: string
          created_at?: string
          created_by?: string | null
          employee_id?: string | null
          from_location?: string | null
          id?: string
          notes?: string | null
          quantity: number
          signature_url?: string | null
          to_location?: string | null
          type: Database["public"]["Enums"]["inventory_move_type"]
          weight_net_total?: number | null
        }
        Update: {
          batch_id?: string
          batch_type?: string
          created_at?: string
          created_by?: string | null
          employee_id?: string | null
          from_location?: string | null
          id?: string
          notes?: string | null
          quantity?: number
          signature_url?: string | null
          to_location?: string | null
          type?: Database["public"]["Enums"]["inventory_move_type"]
          weight_net_total?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "inventory_moves_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "production_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_moves_from_location_fkey"
            columns: ["from_location"]
            isOneToOne: false
            referencedRelation: "pos_location_summary"
            referencedColumns: ["location_id"]
          },
          {
            foreignKeyName: "inventory_moves_from_location_fkey"
            columns: ["from_location"]
            isOneToOne: false
            referencedRelation: "pos_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_moves_to_location_fkey"
            columns: ["to_location"]
            isOneToOne: false
            referencedRelation: "pos_location_summary"
            referencedColumns: ["location_id"]
          },
          {
            foreignKeyName: "inventory_moves_to_location_fkey"
            columns: ["to_location"]
            isOneToOne: false
            referencedRelation: "pos_locations"
            referencedColumns: ["id"]
          },
        ]
      }
      location_stocks: {
        Row: {
          flavor_id: string
          id: string
          location_id: string
          quantity: number
          updated_at: string
        }
        Insert: {
          flavor_id: string
          id?: string
          location_id: string
          quantity?: number
          updated_at?: string
        }
        Update: {
          flavor_id?: string
          id?: string
          location_id?: string
          quantity?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "location_stocks_flavor_id_fkey"
            columns: ["flavor_id"]
            isOneToOne: false
            referencedRelation: "flavors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "location_stocks_flavor_id_fkey"
            columns: ["flavor_id"]
            isOneToOne: false
            referencedRelation: "freezer_summary"
            referencedColumns: ["flavor_id"]
          },
          {
            foreignKeyName: "location_stocks_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "pos_location_summary"
            referencedColumns: ["location_id"]
          },
          {
            foreignKeyName: "location_stocks_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "pos_locations"
            referencedColumns: ["id"]
          },
        ]
      }
      point_employees: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          location_id: string
          name: string
          pin_hash: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          location_id: string
          name: string
          pin_hash: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          location_id?: string
          name?: string
          pin_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "point_employees_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "pos_location_summary"
            referencedColumns: ["location_id"]
          },
          {
            foreignKeyName: "point_employees_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "pos_locations"
            referencedColumns: ["id"]
          },
        ]
      }
      pos_classic_optimal_levels: {
        Row: {
          classic_type: Database["public"]["Enums"]["classic_type"]
          id: string
          optimal_qty: number
          pos_id: string
        }
        Insert: {
          classic_type: Database["public"]["Enums"]["classic_type"]
          id?: string
          optimal_qty?: number
          pos_id: string
        }
        Update: {
          classic_type?: Database["public"]["Enums"]["classic_type"]
          id?: string
          optimal_qty?: number
          pos_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pos_classic_optimal_levels_pos_id_fkey"
            columns: ["pos_id"]
            isOneToOne: false
            referencedRelation: "pos_location_summary"
            referencedColumns: ["location_id"]
          },
          {
            foreignKeyName: "pos_classic_optimal_levels_pos_id_fkey"
            columns: ["pos_id"]
            isOneToOne: false
            referencedRelation: "pos_locations"
            referencedColumns: ["id"]
          },
        ]
      }
      pos_daily_reports: {
        Row: {
          created_at: string
          id: string
          location_id: string
          notes: string | null
          report_date: string
          reported_by: string | null
          total_sales: number
        }
        Insert: {
          created_at?: string
          id?: string
          location_id: string
          notes?: string | null
          report_date?: string
          reported_by?: string | null
          total_sales?: number
        }
        Update: {
          created_at?: string
          id?: string
          location_id?: string
          notes?: string | null
          report_date?: string
          reported_by?: string | null
          total_sales?: number
        }
        Relationships: [
          {
            foreignKeyName: "pos_daily_reports_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "pos_location_summary"
            referencedColumns: ["location_id"]
          },
          {
            foreignKeyName: "pos_daily_reports_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "pos_locations"
            referencedColumns: ["id"]
          },
        ]
      }
      pos_dry_optimal_levels: {
        Row: {
          dry_product_id: string
          id: string
          optimal_qty: number
          pos_id: string
        }
        Insert: {
          dry_product_id: string
          id?: string
          optimal_qty?: number
          pos_id: string
        }
        Update: {
          dry_product_id?: string
          id?: string
          optimal_qty?: number
          pos_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pos_dry_optimal_levels_dry_product_id_fkey"
            columns: ["dry_product_id"]
            isOneToOne: false
            referencedRelation: "dry_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_dry_optimal_levels_pos_id_fkey"
            columns: ["pos_id"]
            isOneToOne: false
            referencedRelation: "pos_location_summary"
            referencedColumns: ["location_id"]
          },
          {
            foreignKeyName: "pos_dry_optimal_levels_pos_id_fkey"
            columns: ["pos_id"]
            isOneToOne: false
            referencedRelation: "pos_locations"
            referencedColumns: ["id"]
          },
        ]
      }
      pos_ice_optimal_levels: {
        Row: {
          category: string
          id: string
          optimal_qty: number
          pos_id: string
        }
        Insert: {
          category: string
          id?: string
          optimal_qty?: number
          pos_id: string
        }
        Update: {
          category?: string
          id?: string
          optimal_qty?: number
          pos_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pos_ice_optimal_levels_pos_id_fkey"
            columns: ["pos_id"]
            isOneToOne: false
            referencedRelation: "pos_location_summary"
            referencedColumns: ["location_id"]
          },
          {
            foreignKeyName: "pos_ice_optimal_levels_pos_id_fkey"
            columns: ["pos_id"]
            isOneToOne: false
            referencedRelation: "pos_locations"
            referencedColumns: ["id"]
          },
        ]
      }
      pos_inventories: {
        Row: {
          client_request_id: string | null
          created_at: string
          created_by: string
          empty_containers_qty: number
          id: string
          location_id: string
        }
        Insert: {
          client_request_id?: string | null
          created_at?: string
          created_by: string
          empty_containers_qty?: number
          id?: string
          location_id: string
        }
        Update: {
          client_request_id?: string | null
          created_at?: string
          created_by?: string
          empty_containers_qty?: number
          id?: string
          location_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pos_inventories_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "pos_location_summary"
            referencedColumns: ["location_id"]
          },
          {
            foreignKeyName: "pos_inventories_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "pos_locations"
            referencedColumns: ["id"]
          },
        ]
      }
      pos_inventory_dry_items: {
        Row: {
          dry_product_id: string
          id: string
          inventory_id: string
          quantity: number
        }
        Insert: {
          dry_product_id: string
          id?: string
          inventory_id: string
          quantity?: number
        }
        Update: {
          dry_product_id?: string
          id?: string
          inventory_id?: string
          quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "pos_inventory_dry_items_dry_product_id_fkey"
            columns: ["dry_product_id"]
            isOneToOne: false
            referencedRelation: "dry_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_inventory_dry_items_inventory_id_fkey"
            columns: ["inventory_id"]
            isOneToOne: false
            referencedRelation: "pos_inventories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_inventory_dry_items_inventory_id_fkey"
            columns: ["inventory_id"]
            isOneToOne: false
            referencedRelation: "pos_location_summary"
            referencedColumns: ["inventory_id"]
          },
        ]
      }
      pos_inventory_items: {
        Row: {
          display_bottom_grams: number
          display_top_grams: number
          flavor_id: string
          freezer_units: number
          id: string
          inventory_id: string
          quantity: number
          section: string | null
        }
        Insert: {
          display_bottom_grams?: number
          display_top_grams?: number
          flavor_id: string
          freezer_units?: number
          id?: string
          inventory_id: string
          quantity?: number
          section?: string | null
        }
        Update: {
          display_bottom_grams?: number
          display_top_grams?: number
          flavor_id?: string
          freezer_units?: number
          id?: string
          inventory_id?: string
          quantity?: number
          section?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pos_inventory_items_flavor_id_fkey"
            columns: ["flavor_id"]
            isOneToOne: false
            referencedRelation: "flavors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_inventory_items_flavor_id_fkey"
            columns: ["flavor_id"]
            isOneToOne: false
            referencedRelation: "freezer_summary"
            referencedColumns: ["flavor_id"]
          },
          {
            foreignKeyName: "pos_inventory_items_inventory_id_fkey"
            columns: ["inventory_id"]
            isOneToOne: false
            referencedRelation: "pos_inventories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_inventory_items_inventory_id_fkey"
            columns: ["inventory_id"]
            isOneToOne: false
            referencedRelation: "pos_location_summary"
            referencedColumns: ["inventory_id"]
          },
        ]
      }
      pos_locations: {
        Row: {
          address: string
          created_at: string
          display_capacity: number
          freezer_capacity: number
          has_display_case: boolean
          has_pos_freezer: boolean
          id: string
          lat: number | null
          leader_id: string | null
          lng: number | null
          name: string
          type: string
          updated_at: string
        }
        Insert: {
          address: string
          created_at?: string
          display_capacity?: number
          freezer_capacity?: number
          has_display_case?: boolean
          has_pos_freezer?: boolean
          id?: string
          lat?: number | null
          leader_id?: string | null
          lng?: number | null
          name: string
          type?: string
          updated_at?: string
        }
        Update: {
          address?: string
          created_at?: string
          display_capacity?: number
          freezer_capacity?: number
          has_display_case?: boolean
          has_pos_freezer?: boolean
          id?: string
          lat?: number | null
          leader_id?: string | null
          lng?: number | null
          name?: string
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      pos_request_items: {
        Row: {
          flavor_id: string
          id: string
          quantity: number
          request_id: string
        }
        Insert: {
          flavor_id: string
          id?: string
          quantity: number
          request_id: string
        }
        Update: {
          flavor_id?: string
          id?: string
          quantity?: number
          request_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pos_request_items_flavor_id_fkey"
            columns: ["flavor_id"]
            isOneToOne: false
            referencedRelation: "flavors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_request_items_flavor_id_fkey"
            columns: ["flavor_id"]
            isOneToOne: false
            referencedRelation: "freezer_summary"
            referencedColumns: ["flavor_id"]
          },
          {
            foreignKeyName: "pos_request_items_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "pos_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      pos_request_shortage_items: {
        Row: {
          id: string
          quantity: number
          reference_key: string
          request_id: string
          shortage_type: string
        }
        Insert: {
          id?: string
          quantity?: number
          reference_key: string
          request_id: string
          shortage_type: string
        }
        Update: {
          id?: string
          quantity?: number
          reference_key?: string
          request_id?: string
          shortage_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "pos_request_shortage_items_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "pos_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      pos_requests: {
        Row: {
          archive_reason: string | null
          archived_at: string | null
          archived_by: string | null
          created_at: string
          created_by: string
          id: string
          location_id: string
          notes: string | null
          status: string
        }
        Insert: {
          archive_reason?: string | null
          archived_at?: string | null
          archived_by?: string | null
          created_at?: string
          created_by: string
          id?: string
          location_id: string
          notes?: string | null
          status?: string
        }
        Update: {
          archive_reason?: string | null
          archived_at?: string | null
          archived_by?: string | null
          created_at?: string
          created_by?: string
          id?: string
          location_id?: string
          notes?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "pos_requests_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "pos_location_summary"
            referencedColumns: ["location_id"]
          },
          {
            foreignKeyName: "pos_requests_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "pos_locations"
            referencedColumns: ["id"]
          },
        ]
      }
      pos_shortage_reports: {
        Row: {
          actual_quantity: number
          created_at: string
          flavor_id: string
          id: string
          location_id: string
          report_date: string
          reported_by: string | null
          system_quantity: number
        }
        Insert: {
          actual_quantity: number
          created_at?: string
          flavor_id: string
          id?: string
          location_id: string
          report_date?: string
          reported_by?: string | null
          system_quantity: number
        }
        Update: {
          actual_quantity?: number
          created_at?: string
          flavor_id?: string
          id?: string
          location_id?: string
          report_date?: string
          reported_by?: string | null
          system_quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "pos_shortage_reports_flavor_id_fkey"
            columns: ["flavor_id"]
            isOneToOne: false
            referencedRelation: "flavors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_shortage_reports_flavor_id_fkey"
            columns: ["flavor_id"]
            isOneToOne: false
            referencedRelation: "freezer_summary"
            referencedColumns: ["flavor_id"]
          },
          {
            foreignKeyName: "pos_shortage_reports_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "pos_location_summary"
            referencedColumns: ["location_id"]
          },
          {
            foreignKeyName: "pos_shortage_reports_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "pos_locations"
            referencedColumns: ["id"]
          },
        ]
      }
      pos_shortage_results: {
        Row: {
          current_qty: number
          id: string
          inventory_id: string
          optimal_qty: number
          reference_key: string
          shortage_qty: number
          shortage_type: string
        }
        Insert: {
          current_qty?: number
          id?: string
          inventory_id: string
          optimal_qty?: number
          reference_key: string
          shortage_qty?: number
          shortage_type: string
        }
        Update: {
          current_qty?: number
          id?: string
          inventory_id?: string
          optimal_qty?: number
          reference_key?: string
          shortage_qty?: number
          shortage_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "pos_shortage_results_inventory_id_fkey"
            columns: ["inventory_id"]
            isOneToOne: false
            referencedRelation: "pos_inventories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_shortage_results_inventory_id_fkey"
            columns: ["inventory_id"]
            isOneToOne: false
            referencedRelation: "pos_location_summary"
            referencedColumns: ["inventory_id"]
          },
        ]
      }
      production_batches: {
        Row: {
          batch_number: string
          blocked_at: string | null
          blocked_by: string | null
          created_at: string
          flavor_id: string
          id: string
          produced_by: string | null
          production_date: string
          quantity: number
          status: string
        }
        Insert: {
          batch_number: string
          blocked_at?: string | null
          blocked_by?: string | null
          created_at?: string
          flavor_id: string
          id?: string
          produced_by?: string | null
          production_date?: string
          quantity?: number
          status?: string
        }
        Update: {
          batch_number?: string
          blocked_at?: string | null
          blocked_by?: string | null
          created_at?: string
          flavor_id?: string
          id?: string
          produced_by?: string | null
          production_date?: string
          quantity?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "production_batches_flavor_id_fkey"
            columns: ["flavor_id"]
            isOneToOne: false
            referencedRelation: "flavors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "production_batches_flavor_id_fkey"
            columns: ["flavor_id"]
            isOneToOne: false
            referencedRelation: "freezer_summary"
            referencedColumns: ["flavor_id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          id: string
          name: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      transfer_order_items: {
        Row: {
          batch_id: string
          flavor_name: string
          id: string
          quantity: number
          transfer_order_id: string
        }
        Insert: {
          batch_id: string
          flavor_name: string
          id?: string
          quantity: number
          transfer_order_id: string
        }
        Update: {
          batch_id?: string
          flavor_name?: string
          id?: string
          quantity?: number
          transfer_order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transfer_order_items_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "production_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transfer_order_items_transfer_order_id_fkey"
            columns: ["transfer_order_id"]
            isOneToOne: false
            referencedRelation: "transfer_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      transfer_orders: {
        Row: {
          archive_reason: string | null
          archived_at: string | null
          archived_by: string | null
          created_at: string
          created_by: string | null
          id: string
          order_id: string | null
          recipient_id: string | null
          recipient_name: string
          recipient_type: string
        }
        Insert: {
          archive_reason?: string | null
          archived_at?: string | null
          archived_by?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          order_id?: string | null
          recipient_id?: string | null
          recipient_name: string
          recipient_type: string
        }
        Update: {
          archive_reason?: string | null
          archived_at?: string | null
          archived_by?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          order_id?: string | null
          recipient_id?: string | null
          recipient_name?: string
          recipient_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "transfer_orders_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "pos_location_summary"
            referencedColumns: ["location_id"]
          },
          {
            foreignKeyName: "transfer_orders_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "pos_locations"
            referencedColumns: ["id"]
          },
        ]
      }
      uprawnienia_widokow: {
        Row: {
          dozwolony: boolean
          rola: Database["public"]["Enums"]["app_role"]
          widok: string
          zmieniono: string
        }
        Insert: {
          dozwolony?: boolean
          rola: Database["public"]["Enums"]["app_role"]
          widok: string
          zmieniono?: string
        }
        Update: {
          dozwolony?: boolean
          rola?: Database["public"]["Enums"]["app_role"]
          widok?: string
          zmieniono?: string
        }
        Relationships: []
      }
      uprawnienia_widokow_historia: {
        Row: {
          id: number
          kiedy: string
          kto: string | null
          nowa: boolean
          rola: Database["public"]["Enums"]["app_role"]
          stara: boolean
          widok: string
        }
        Insert: {
          id?: never
          kiedy?: string
          kto?: string | null
          nowa: boolean
          rola: Database["public"]["Enums"]["app_role"]
          stara: boolean
          widok: string
        }
        Update: {
          id?: never
          kiedy?: string
          kto?: string | null
          nowa?: boolean
          rola?: Database["public"]["Enums"]["app_role"]
          stara?: boolean
          widok?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          assigned_by: string | null
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          assigned_by?: string | null
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          assigned_by?: string | null
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      braki_suche_najnowsze: {
        Row: {
          current_qty: number | null
          location_id: string | null
          location_name: string | null
          optimal_qty: number | null
          product_id: string | null
          product_name: string | null
          report_created_at: string | null
          report_id: string | null
          shortage_qty: number | null
        }
        Relationships: [
          {
            foreignKeyName: "dry_stock_report_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "dry_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dry_stock_reports_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "pos_location_summary"
            referencedColumns: ["location_id"]
          },
          {
            foreignKeyName: "dry_stock_reports_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "pos_locations"
            referencedColumns: ["id"]
          },
        ]
      }
      current_stock: {
        Row: {
          batch_id: string | null
          batch_number: string | null
          batch_status: string | null
          batch_type: string | null
          current_qty: number | null
          flavor_color: string | null
          flavor_id: string | null
          flavor_name: string | null
          location_id: string | null
          production_date: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inventory_moves_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "production_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_moves_to_location_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "pos_location_summary"
            referencedColumns: ["location_id"]
          },
          {
            foreignKeyName: "inventory_moves_to_location_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "pos_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "production_batches_flavor_id_fkey"
            columns: ["flavor_id"]
            isOneToOne: false
            referencedRelation: "flavors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "production_batches_flavor_id_fkey"
            columns: ["flavor_id"]
            isOneToOne: false
            referencedRelation: "freezer_summary"
            referencedColumns: ["flavor_id"]
          },
        ]
      }
      freezer_summary: {
        Row: {
          flavor_category: string | null
          flavor_color: string | null
          flavor_id: string | null
          flavor_name: string | null
          total_full_qty: number | null
          total_leftover_qty: number | null
        }
        Relationships: []
      }
      location_effective_stock: {
        Row: {
          current_qty: number | null
          flavor_id: string | null
          location_id: string | null
        }
        Relationships: []
      }
      pos_location_summary: {
        Row: {
          display_capacity: number | null
          display_free: number | null
          display_occupied: number | null
          empty_containers: number | null
          free_capacity: number | null
          freezer_capacity: number | null
          freezer_free: number | null
          freezer_occupied: number | null
          full_units: number | null
          inventory_at: string | null
          inventory_id: string | null
          leftover_units: number | null
          location_id: string | null
          occupied_capacity: number | null
          over_capacity: boolean | null
          total_capacity: number | null
          total_with_ice: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      adjust_freezer_inventory_bulk: {
        Args: { _force?: boolean; _items: Json; _reason: string }
        Returns: Json
      }
      adjust_freezer_stock: {
        Args: {
          _batch_type: string
          _flavor_id: string
          _force?: boolean
          _mode: string
          _reason: string
          _value: number
        }
        Returns: Json
      }
      get_b2b_availability: {
        Args: never
        Returns: {
          available_qty: number
          flavor_id: string
          freezer_qty: number
          reserved_qty: number
          visible_qty: number
        }[]
      }
      get_pos_live_shortages: {
        Args: { _location_id: string }
        Returns: {
          basis: string
          current_qty: number
          inventory_date: string
          optimal_qty: number
          reference_key: string
          shortage_qty: number
          shortage_type: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin_or_ceo: { Args: { _user_id: string }; Returns: boolean }
      is_b2b_client_for_location: {
        Args: { _location_id: string; _user_id: string }
        Returns: boolean
      }
      is_pos_leader_for_location: {
        Args: { _location_id: string; _user_id: string }
        Returns: boolean
      }
      lista_kierowcow: {
        Args: never
        Returns: {
          name: string
          truck_id: string
          truck_name: string
          user_id: string
        }[]
      }
      potwierdz_dostawe: {
        Args: {
          _items: Json
          _point_id: string
          _signature_data: string | null
          _status: string
          _truck_id: string | null
        }
        Returns: undefined
      }
      potwierdz_dostawe_odbiorcy: { Args: { _point_id: string }; Returns: Json }
      potwierdz_odbior: { Args: { _point_id: string }; Returns: undefined }
      przypisz_trase: {
        Args: {
          _delivery_date: string
          _driver_id: string
          _items: Json
          _lat: number | null
          _lng: number | null
          _order_id: string
          _recipient_name: string
          _source: string
          _truck_id: string
        }
        Returns: string
      }
      safe_dispatch_move: {
        Args: {
          _batch_id: string
          _batch_type?: string
          _created_by?: string
          _from_location: string
          _notes?: string
          _quantity: number
          _to_location: string
          _type: string
        }
        Returns: string
      }
      skompletuj_zapotrzebowanie: {
        Args: {
          _items: Json
          _moves: Json
          _request_id: string
          _truck_id: string
        }
        Returns: undefined
      }
      submit_b2b_order: {
        Args: {
          _client_request_id?: string
          _delivery_date?: string
          _items: Json
          _notes?: string
        }
        Returns: Json
      }
      submit_pos_inventory: {
        Args: {
          _client_request_id?: string
          _dry_items: Json
          _ice_items: Json
          _location_id: string
          _shortages: Json
        }
        Returns: Json
      }
      submit_pos_inventory_v2:
        | {
            Args: {
              _client_request_id?: string
              _dry_items: Json
              _items: Json
              _location_id: string
              _shortages: Json
            }
            Returns: Json
          }
        | {
            Args: {
              _client_request_id?: string
              _dry_items: Json
              _empty_containers?: number
              _items: Json
              _location_id: string
              _shortages: Json
            }
            Returns: Json
          }
      to_date_immutable: { Args: { ts: string }; Returns: string }
      verify_employee_pin: {
        Args: { _location_id: string; _pin: string }
        Returns: Json
      }
      wersja_uprawnien_widokow: { Args: never; Returns: number }
      wydaj_z_mrozni: {
        Args: {
          _batch_id: string
          _delivery_date: string
          _driver_id: string
          _quantity: number
          _recipient_address: string
          _recipient_id: string
          _recipient_name: string
          _recipient_type: string
          _truck_id: string
        }
        Returns: string
      }
      zaladuj_z_kierowca: {
        Args: { _driver_id: string; _id: string; _typ: string }
        Returns: Json
      }
      zaladuj_zamowienie_b2b: {
        Args: { _items: Json; _order_id: string; _truck_id: string }
        Returns: undefined
      }
      zamien_pozycje_zamowienia_b2b: {
        Args: { _items: Json; _order_id: string }
        Returns: undefined
      }
      zapisz_uprawnienia_widokow: {
        Args: { _wersja: number; _zmiany: Json }
        Returns: Json
      }
      zarejestruj_partie: {
        Args: {
          _batch_type?: string
          _flavor_id: string
          _notes?: string
          _quantity: number
          _weight_net_total?: number
        }
        Returns: Database["public"]["Tables"]["production_batches"]["Row"]
      }
      zmien_ilosc_partii: {
        Args: { _batch_id: string; _new_quantity: number }
        Returns: Database["public"]["Tables"]["production_batches"]["Row"]
      }
      archiwizuj_rekord: {
        Args: {
          p_archiwizuj: boolean
          p_id: string
          p_powod?: string
          p_tabela: string
        }
        Returns: Json
      }
      czy_sesja_zablokowana: { Args: never; Returns: boolean }
      haslo_oznacz_tymczasowe: { Args: { _user_id: string }; Returns: undefined }
      haslo_zakoncz_zmiane: { Args: { _user_id: string }; Returns: undefined }
      konto_cofnij_zgode: { Args: { _email: string }; Returns: undefined }
      konto_usun_sesje: { Args: { _user_id: string }; Returns: undefined }
      konto_zgoda_zalozenia: { Args: { _email: string }; Returns: undefined }
      stan_mojego_hasla: {
        Args: never
        Returns: {
          haslo_tymczasowe: boolean
          token_aktualny: boolean
        }[]
      }
    }
    Enums: {
      app_role:
        | "ceo"
        | "admin"
        | "production_manager"
        | "warehouse"
        | "driver"
        | "pos_leader"
        | "b2b_client"
        | "logistics"
      classic_type: "cream" | "chocolate" | "strawberry"
      inventory_move_type:
        | "production"
        | "transfer"
        | "sale"
        | "correction"
        | "loss"
        | "return"
        | "dispatch"
        | "delivery"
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
      app_role: [
        "ceo",
        "admin",
        "production_manager",
        "warehouse",
        "driver",
        "pos_leader",
        "b2b_client",
        "logistics",
      ],
      classic_type: ["cream", "chocolate", "strawberry"],
      inventory_move_type: [
        "production",
        "transfer",
        "sale",
        "correction",
        "loss",
        "return",
        "dispatch",
        "delivery",
      ],
    },
  },
} as const
