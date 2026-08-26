import type { Database } from "../database.types";
import type { CautionLevel, SubscriptionPlan, TrustSignalType } from "../enums";

export type SellerProfile =
  Database["public"]["Tables"]["seller_profiles"]["Row"];
export type SellerId = SellerProfile["id"];
export type SellerInsert =
  Database["public"]["Tables"]["seller_profiles"]["Insert"];
export type SellerUpdate =
  Database["public"]["Tables"]["seller_profiles"]["Update"];

export type PublicSellerProfile = Pick<
  SellerProfile,
  | "id"
  | "business_name"
  | "business_name_lao"
  | "description"
  | "province"
  | "district"
  | "logo_url"
  | "verification_status"
  | "facebook_url"
  | "tiktok_url"
  | "created_at"
  | "etrust_id"
  | "etrust_url"
  | "website_url"
  | "instagram_url"
  | "whatsapp_url"
  | "public_email"
  | "shop_address"
  | "opening_hours"
  | "shop_lat"
  | "shop_lng"
>;

export type TrustSignal = {
  type: TrustSignalType;
  code: string;
  message_lo: string;
  message_en: string;
};

export type SellerTrustProfile = PublicSellerProfile & {
  verified_at: string | null;
  caution_level: CautionLevel;
  trust_signals: TrustSignal[];
  verified_order_count: number;
  months_active: number;
  on_time_rate: number | null;
  dispute_rate: number | null;
  average_rating: number | null;
  reviews: PublicSellerReview[];
};

export type PublicSellerReview = {
  id: string;
  rating: number;
  review_text: string | null;
  verified_transaction: boolean;
  created_at: string;
};

export type SellerDashboardChecklist = {
  profile_created: boolean;
  verification_submitted: boolean;
  verification_approved: boolean;
  first_order_created: boolean;
};

export type SellerDashboardStats = {
  total_orders: number;
  verified_orders: number;
  mtd_revenue: number;
  total_customers: number;
};

export type SellerDashboardProfile = Pick<
  SellerProfile,
  | "id"
  | "business_name"
  | "business_name_lao"
  | "description"
  | "province"
  | "district"
  | "logo_url"
  | "facebook_url"
  | "tiktok_url"
  | "verification_status"
  | "created_at"
  | "etrust_id"
  | "etrust_url"
  | "website_url"
  | "instagram_url"
  | "whatsapp_url"
  | "public_email"
  | "shop_address"
  | "opening_hours"
  | "shop_lat"
  | "shop_lng"
> & {
  verified_at: string | null;
  subscription_plan: SubscriptionPlan;
  checklist: SellerDashboardChecklist;
  stats: SellerDashboardStats;
};
