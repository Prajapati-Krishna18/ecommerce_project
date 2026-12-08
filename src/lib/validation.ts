import { z } from "zod";
import { validateImageUrls } from "@/lib/image-utils";
import { ORDER_STATUSES } from "@/lib/order-status";
import { PRODUCT_CATEGORIES } from "@/lib/product-constants";

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

export function zodFieldErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !errors[key]) {
      errors[key] = issue.message;
    }
  }
  return errors;
}

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email address is required.")
    .regex(EMAIL_REGEX, "Please enter a valid email address."),
  password: z.string().min(1, "Password is required."),
  callbackUrl: z.string().optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Full name must be between 2 and 80 characters.")
      .max(80, "Full name must be between 2 and 80 characters."),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .min(1, "Email address is required.")
      .regex(EMAIL_REGEX, "Please enter a valid email address."),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters with at least one letter and one number.")
      .regex(
        PASSWORD_REGEX,
        "Password must be at least 8 characters with at least one letter and one number."
      ),
    confirmPassword: z.string().min(1, "Please confirm your password."),
    terms: z.boolean().refine((val) => val === true, {
      message: "You must agree to the Terms & Conditions.",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export type RegisterInput = z.infer<typeof registerSchema>;

export const registerApiSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Full name must be between 2 and 80 characters.")
      .max(80, "Full name must be between 2 and 80 characters."),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .regex(EMAIL_REGEX, "Please enter a valid email address."),
    password: z
      .string()
      .regex(
        PASSWORD_REGEX,
        "Password must be at least 8 characters and include at least one letter and one number."
      ),
    confirmPassword: z.string().optional(),
  })
  .refine(
    (data) =>
      data.confirmPassword === undefined ||
      data.password === data.confirmPassword,
    {
      path: ["confirmPassword"],
      message: "Passwords do not match.",
    }
  );

export const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Customer name must be at least 2 characters.")
    .max(100, "Customer name cannot exceed 100 characters."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .regex(EMAIL_REGEX, "Please enter a valid email address."),
  phone: z
    .string()
    .trim()
    .max(25, "Phone number is too long.")
    .refine(
      (val) => {
        if (!val) return true;
        const digits = val.replace(/\D/g, "");
        return (
          /^\+?[0-9\s\-()]{7,25}$/.test(val) &&
          digits.length >= 7 &&
          digits.length <= 15
        );
      },
      { message: "Please enter a valid phone number (optional)." }
    ),
  subject: z
    .string()
    .trim()
    .min(3, "Subject must be at least 3 characters.")
    .max(160, "Subject cannot exceed 160 characters."),
  message: z
    .string()
    .trim()
    .min(10, "Message must be at least 10 characters.")
    .max(3000, "Message cannot exceed 3000 characters."),
});

export type ContactFormInput = z.infer<typeof contactSchema>;

export const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Full name must be between 2 and 80 characters.")
    .max(80, "Full name must be between 2 and 80 characters."),
  phone: z
    .string()
    .trim()
    .refine(
      (val) => {
        if (!val) return true;
        const digits = val.replace(/\D/g, "");
        return (
          /^\+?[0-9\s\-()]{7,20}$/.test(val) &&
          digits.length >= 7 &&
          digits.length <= 15
        );
      },
      { message: "Please enter a valid phone number (7–15 digits)." }
    ),
});

export type ProfileFormInput = z.infer<typeof profileSchema>;

function validatePostalByCountry(
  country: string,
  postalCode: string,
  ctx: z.RefinementCtx
) {
  const isIndia = (country.trim() || "India").toLowerCase() === "india";
  if (isIndia) {
    if (!/^\d{6}$/.test(postalCode.trim())) {
      ctx.addIssue({
        code: "custom",
        path: ["postalCode"],
        message: "Please enter a valid 6-digit PIN code.",
      });
    }
  } else if (!/^[A-Za-z0-9\-\s]{4,10}$/.test(postalCode.trim())) {
    ctx.addIssue({
      code: "custom",
      path: ["postalCode"],
      message: "Please enter a valid postal code.",
    });
  }
}

function validatePhoneTenToFifteen(phone: string): boolean {
  const trimmed = phone.trim();
  const digits = trimmed.replace(/\D/g, "");
  return (
    /^\+?[0-9\s\-()]{10,18}$/.test(trimmed) &&
    digits.length >= 10 &&
    digits.length <= 15
  );
}

export const addressSchema = z
  .object({
    label: z.string().trim().max(40, "Label cannot exceed 40 characters."),
    fullName: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters.")
      .max(100, "Full name cannot exceed 100 characters."),
    phone: z
      .string()
      .trim()
      .refine(validatePhoneTenToFifteen, {
        message: "Please enter a valid phone number (10 to 15 digits).",
      }),
    street: z
      .string()
      .trim()
      .min(5, "Delivery street address must be at least 5 characters.")
      .max(220, "Delivery street address is too long."),
    city: z.string().trim().min(2, "City is required."),
    state: z.string().trim().min(2, "State is required."),
    postalCode: z.string().trim().min(1, "Postal / PIN code is required."),
    country: z.string().trim().min(2, "Country is required."),
    isDefault: z.boolean(),
  })
  .superRefine((data, ctx) => {
    validatePostalByCountry(data.country, data.postalCode, ctx);
  });

export type AddressFormInput = z.infer<typeof addressSchema>;

export const checkoutSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters.")
      .max(100, "Full name cannot exceed 100 characters."),
    customerEmail: z
      .string()
      .trim()
      .toLowerCase()
      .regex(EMAIL_REGEX, "Please enter a valid email address."),
    phone: z
      .string()
      .trim()
      .refine(validatePhoneTenToFifteen, {
        message: "Please enter a valid phone number (10 to 15 digits).",
      }),
    street: z
      .string()
      .trim()
      .min(5, "Delivery street address must be at least 5 characters.")
      .max(220, "Delivery street address is too long."),
    city: z.string().trim().min(2, "City is required."),
    state: z.string().trim().min(2, "State is required."),
    postalCode: z.string().trim().min(1, "Postal / PIN code is required."),
    country: z.string().trim().min(2, "Country is required."),
    deliveryInstructions: z
      .string()
      .trim()
      .max(300, "Delivery instructions cannot exceed 300 characters."),
    saveAddress: z.boolean(),
  })
  .superRefine((data, ctx) => {
    validatePostalByCountry(data.country, data.postalCode, ctx);
  });

export type CheckoutFormInput = z.infer<typeof checkoutSchema>;

export const reviewSchema = z.object({
  rating: z
    .number()
    .int("Rating must be a whole number.")
    .min(1, "Please select a rating between 1 and 5 stars.")
    .max(5, "Please select a rating between 1 and 5 stars."),
  title: z
    .string()
    .trim()
    .min(3, "Review title must be at least 3 characters.")
    .max(120, "Review title cannot exceed 120 characters."),
  comment: z
    .string()
    .trim()
    .min(10, "Review description must be at least 10 characters.")
    .max(2000, "Review description cannot exceed 2000 characters."),
});

export type ReviewFormInput = z.infer<typeof reviewSchema>;

export const productFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Product name is required.")
      .max(160, "Product name cannot exceed 160 characters."),
    slug: z
      .string()
      .trim()
      .min(1, "Product slug is required.")
      .regex(
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "Slug must be lowercase alphanumeric words separated by hyphens."
      ),
    shortDescription: z
      .string()
      .trim()
      .min(1, "Short description is required.")
      .max(260, "Short description cannot exceed 260 characters."),
    description: z.string().trim().min(1, "Full description is required."),
    price: z
      .string()
      .trim()
      .refine((v) => v !== "" && !Number.isNaN(Number(v)) && Number(v) >= 0, {
        message: "Price must be a valid non-negative number.",
      }),
    originalPrice: z
      .string()
      .trim()
      .refine((v) => v === "" || (!Number.isNaN(Number(v)) && Number(v) >= 0), {
        message: "Original price must be a non-negative number.",
      }),
    category: z.enum(PRODUCT_CATEGORIES, {
      error: "Please select a valid category.",
    }),
    subCategory: z.string().trim().min(1, "Subcategory is required."),
    brand: z.string().trim().min(1, "Brand name is required."),
    sku: z.string().trim().min(1, "SKU is required."),
    stock: z
      .string()
      .trim()
      .refine(
        (v) =>
          v !== "" &&
          !Number.isNaN(Number(v)) &&
          Number.isInteger(Number(v)) &&
          Number(v) >= 0,
        {
          message: "Stock must be a valid non-negative whole number.",
        }
      ),
    featured: z.boolean(),
    isActive: z.boolean(),
    colors: z.string(),
    sizes: z.string(),
    highlights: z.string(),
    images: z
      .array(z.string().trim().min(1))
      .min(1, "Add at least one valid product image URL."),
  })
  .superRefine((data, ctx) => {
    const price = Number(data.price);
    const originalPrice =
      data.originalPrice.trim() === "" ? price : Number(data.originalPrice);
    if (!Number.isNaN(price) && !Number.isNaN(originalPrice) && originalPrice < price) {
      ctx.addIssue({
        code: "custom",
        path: ["originalPrice"],
        message: "Original price cannot be lower than selling price.",
      });
    }
    const { invalidUrls } = validateImageUrls(data.images);
    if (invalidUrls.length > 0) {
      ctx.addIssue({
        code: "custom",
        path: ["images"],
        message: `Invalid image URL: ${invalidUrls[0]}`,
      });
    }
  });

export type ProductFormValues = z.infer<typeof productFormSchema>;

export const orderCustomerActionSchema = z.object({
  action: z.enum(["CANCEL", "REQUEST_RETURN"]),
  reason: z.string().trim().max(300).optional(),
});

export const adminOrderStatusSchema = z.object({
  orderStatus: z.enum(ORDER_STATUSES),
  reason: z.string().trim().max(300).optional(),
});

export const adminReviewModerationSchema = z.object({
  action: z.enum(["HIDE", "RESTORE", "DELETE"]),
  reason: z.string().trim().max(300).optional(),
});

export const adminContactUpdateSchema = z.object({
  status: z.enum(["NEW", "IN_PROGRESS", "RESOLVED"]),
  adminNotes: z.string().trim().max(1000).optional(),
});
