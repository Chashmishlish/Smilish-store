import { z } from 'zod';

const optionalPrice = z.preprocess(
    (value) => value === '' || value === null ? undefined : value,
    z.coerce.number().finite().nonnegative().optional()
);
const optionalDate = z.preprocess(
    (value) => value === '' || value === null ? undefined : value,
    z.coerce.date().optional()
);

const optionGroupSchema = z.object({
    key: z.string().trim().min(1).regex(/^[a-z0-9_-]+$/i),
    label: z.string().trim().min(1).max(60),
    values: z.array(z.string().trim().min(1).max(80)).min(1),
}).superRefine((group, context) => {
    const values = group.values.map((value) => value.toLocaleLowerCase());
    if (new Set(values).size !== values.length) {
        context.addIssue({ code: 'custom', message: 'Option values must be unique.', path: ['values'] });
    }
});

export const productInputSchema = z.object({
    _id: z.string().regex(/^[a-f\d]{24}$/i).optional(),
    name: z.string().trim().min(2).max(160),
    slug: z.string().trim().min(2).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    category: z.string().regex(/^[a-f\d]{24}$/i),
    description: z.string().min(3),
    media: z.array(z.string().regex(/^[a-f\d]{24}$/i)).min(1),
    mrp: optionalPrice,
    sellingPrice: z.coerce.number().finite().nonnegative(),
    discountType: z.enum(['none', 'percentage', 'fixed', 'manual']).default('none'),
    discountValue: z.coerce.number().finite().nonnegative().default(0),
    discountStartsAt: optionalDate,
    discountEndsAt: optionalDate,
    productType: z.string().trim().min(1).max(50).default('custom'),
    optionGroups: z.array(optionGroupSchema).default([]),
    sizeChart: z.union([z.string().regex(/^[a-f\d]{24}$/i), z.null()]).optional(),
    status: z.enum(['draft', 'published', 'archived']).default('draft'),
}).superRefine((product, context) => {
    if (new Set(product.media).size !== product.media.length) {
        context.addIssue({ code: 'custom', message: 'Product images must be unique.', path: ['media'] });
    }
    const keys = product.optionGroups.map((group) => group.key.toLowerCase());
    if (new Set(keys).size !== keys.length) {
        context.addIssue({ code: 'custom', message: 'Option names must be unique.', path: ['optionGroups'] });
    }

    if (product.discountType === 'percentage' && product.discountValue > 100) {
        context.addIssue({ code: 'custom', message: 'Percentage discount cannot exceed 100%.', path: ['discountValue'] });
    }
    if (product.discountType === 'fixed' && product.discountValue > Number(product.mrp ?? product.sellingPrice)) {
        context.addIssue({ code: 'custom', message: 'Fixed discount cannot exceed the product price.', path: ['discountValue'] });
    }
    if (product.discountStartsAt && product.discountEndsAt &&
        product.discountEndsAt <= product.discountStartsAt) {
        context.addIssue({ code: 'custom', message: 'Discount end must be after its start.', path: ['discountEndsAt'] });
    }
});

export const variantInputSchema = z.object({
    _id: z.string().regex(/^[a-f\d]{24}$/i).optional(),
    product: z.string().regex(/^[a-f\d]{24}$/i),
    sku: z.string().trim().min(1).max(100),
    color: z.string().trim().max(80).optional(),
    size: z.string().trim().max(80).optional(),
    optionValues: z.array(z.object({
        key: z.string().trim().min(1),
        label: z.string().trim().min(1),
        value: z.string().trim().min(1),
    })).default([]),
    media: z.array(z.string().regex(/^[a-f\d]{24}$/i)).default([]),
    priceOverride: z.boolean().default(false),
    mrp: optionalPrice,
    sellingPrice: optionalPrice,
    stock: z.preprocess(
        (value) => value === '' || value === null ? undefined : value,
        z.coerce.number().int().nonnegative().max(100000000).optional()
    ),
    discountType: z.enum(['none', 'percentage', 'fixed', 'manual']).optional(),
    discountValue: z.coerce.number().finite().nonnegative().optional(),
    discountStartsAt: optionalDate,
    discountEndsAt: optionalDate,
    status: z.enum(['draft', 'published']).default('published'),
}).superRefine((variant, context) => {
    if (new Set(variant.media).size !== variant.media.length) {
        context.addIssue({ code: 'custom', message: 'Variant images must be unique.', path: ['media'] });
    }
    if (variant.priceOverride && variant.sellingPrice === undefined && variant.mrp === undefined) {
        context.addIssue({ code: 'custom', message: 'Enter an override price or disable product price inheritance.', path: ['sellingPrice'] });
    }

    if (variant.discountType === 'percentage' && (variant.discountValue ?? 0) > 100) {
        context.addIssue({ code: 'custom', message: 'Percentage discount cannot exceed 100%.', path: ['discountValue'] });
    }
    if (variant.priceOverride && variant.discountType === 'fixed' &&
        (variant.discountValue ?? 0) > Number(variant.mrp ?? variant.sellingPrice ?? 0)) {
        context.addIssue({ code: 'custom', message: 'Fixed discount cannot exceed the variant price.', path: ['discountValue'] });
    }
    if (variant.discountStartsAt && variant.discountEndsAt &&
        variant.discountEndsAt <= variant.discountStartsAt) {
        context.addIssue({ code: 'custom', message: 'Discount end must be after its start.', path: ['discountEndsAt'] });
    }

    const keys = variant.optionValues.map((option) => option.key.toLowerCase());
    if (new Set(keys).size !== keys.length) {
        context.addIssue({ code: 'custom', message: 'Each product option may be selected only once.', path: ['optionValues'] });
    }
});

export function isVariantCombinationValid(product, variant) {
    const groups = product.optionGroups || [];
    if (!groups.length) return true;
    const options = variant.optionValues || [];
    return options.length === groups.length &&
        groups.every((group) => options.some((option) =>
            option.key === group.key && group.values.includes(option.value)
        ));
}
