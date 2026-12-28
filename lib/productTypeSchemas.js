import { z } from "zod";

export const productTypeSlugSchema = z.string()
    .trim()
    .min(2)
    .max(50)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

export const productTypeCreateSchema = z.object({
    name: z.string().trim().min(2).max(80),
    slug: productTypeSlugSchema,
});

export const productTypeUpdateSchema = z.object({
    _id: z.string().regex(/^[a-f\d]{24}$/i),
    name: z.string().trim().min(2).max(80),
});
