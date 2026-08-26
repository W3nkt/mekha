import { z } from "zod";
import { LaoPhoneSchema } from "./auth";

export const CreateSellerSchema = z.object({
  business_name: z.string().trim().max(100).optional(),
  business_name_lao: z.string().trim().min(2).max(100),
  description: z.string().trim().max(200).optional(),
  province: z.string().trim().min(1),
  district: z.string().trim().min(1),
  phone: LaoPhoneSchema,
  facebook_url: z
    .string()
    .url()
    .refine(
      (value) =>
        ["facebook.com", "www.facebook.com", "fb.com", "www.fb.com"].includes(
          new URL(value).hostname.toLowerCase(),
        ),
      "Invalid Facebook URL",
    )
    .optional(),
  tiktok_url: z
    .string()
    .url()
    .refine(
      (value) =>
        ["tiktok.com", "www.tiktok.com"].includes(
          new URL(value).hostname.toLowerCase(),
        ),
      "Invalid TikTok URL",
    )
    .optional(),
  logo_url: z.string().url().optional(),
  etrust_id: z.string().trim().max(100).optional(),
  etrust_url: z.string().url().max(500).optional(),
  website_url: z.string().url().max(500).optional(),
  instagram_url: z.string().url().max(500).optional(),
  whatsapp_url: z.string().url().max(500).optional(),
  public_email: z.string().email().max(254).optional(),
  shop_address: z.string().trim().max(300).optional(),
  opening_hours: z.string().trim().max(200).optional(),
  shop_lat: z.number().min(-90).max(90).nullable().optional(),
  shop_lng: z.number().min(-180).max(180).nullable().optional(),
});
export type CreateSeller = z.infer<typeof CreateSellerSchema>;

export const UpdateSellerSchema = CreateSellerSchema.omit({
  phone: true,
}).partial().extend({
  description: z.string().trim().max(200).nullable().optional(),
  logo_url: z.string().url().nullable().optional(),
  etrust_id: z.string().trim().max(100).nullable().optional(),
  etrust_url: z.string().url().max(500).nullable().optional(),
  website_url: z.string().url().max(500).nullable().optional(),
  instagram_url: z.string().url().max(500).nullable().optional(),
  whatsapp_url: z.string().url().max(500).nullable().optional(),
  public_email: z.string().email().max(254).nullable().optional(),
  shop_address: z.string().trim().max(300).nullable().optional(),
  opening_hours: z.string().trim().max(200).nullable().optional(),
  facebook_url: z.string().url().nullable().optional(),
  tiktok_url: z.string().url().nullable().optional(),
  shop_lat: z.number().min(-90).max(90).nullable().optional(),
  shop_lng: z.number().min(-180).max(180).nullable().optional(),
});
export type UpdateSeller = z.infer<typeof UpdateSellerSchema>;

export const SellerLogoUploadSchema = z.object({
  mime_type: z.enum(["image/jpeg", "image/png", "image/webp"]),
});

export const SellerSearchSchema = z.object({
  q: z.string().trim().min(2).max(100),
  type: z.enum(["shop_name", "phone", "seller_id"]),
  limit: z.coerce.number().int().min(1).max(20).default(20),
});
export type SellerSearch = z.infer<typeof SellerSearchSchema>;

export const SellerSearchResultSchema = z.object({
  id: z.string().uuid(),
  business_name: z.string(),
  business_name_lao: z.string().nullable(),
  province: z.string().nullable(),
  logo_url: z.string().nullable(),
  verification_status: z.string(),
  verified_at: z.string().nullable(),
  verified_order_count: z.number().int().nonnegative(),
  caution_level: z.enum(["low", "medium", "high", "insufficient_information"]),
});
export type SellerSearchResult = z.infer<typeof SellerSearchResultSchema>;

export const SellerSearchResponseSchema = z.object({
  data: z.array(SellerSearchResultSchema),
});
export type SellerSearchResponse = z.infer<typeof SellerSearchResponseSchema>;

export const SellerExportSchema = z
  .object({
    type: z.enum(["orders", "monthly", "customers"]),
    from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  })
  .refine(({ from, to }) => !from || !to || from <= to, {
    message: "from must be before or equal to to",
    path: ["to"],
  });
export type SellerExport = z.infer<typeof SellerExportSchema>;
