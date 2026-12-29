import { connectDB } from '@/lib/databaseConnection'
import { catchError, response } from '@/lib/helperFunction'
import HomepageSettingsModel from '@/models/HomepageSettings.model'
import { DEFAULT_DELIVERY_CHARGE, DEFAULT_FREE_DELIVERY_THRESHOLD } from '@/lib/shipping'

export async function GET() {
    try {
        await connectDB()
        const settings = await HomepageSettingsModel.findOne({ key: 'home' })
            .select('freeDeliveryEnabled freeDeliveryThreshold marqueeEnabled marqueeText marqueeHref marqueeHrefs marqueeDurationSeconds showNewsletter newsletterHeadline newsletterDescription showFooter showFooterWatermark footerWatermarkText footerLogo footerBrandDescription footerEmail footerPhone footerWhatsapp footerLocation footerLocationUrl footerExploreHeading footerQuickLinks footerCategoriesHeading footerCareHeading footerHelpLinks footerContactHeading footerCopyrightText footerPaymentText footerBackToTopLabel invoiceFooterThankYou invoiceFooterWebsiteLabel invoiceFooterWebsiteHref')
            .populate('footerLogo', 'secure_url alt')
            .lean()

        return response(true, 200, 'Storefront settings loaded.', {
            freeDeliveryEnabled: Boolean(settings?.freeDeliveryEnabled),
            deliveryCharge: DEFAULT_DELIVERY_CHARGE,
            freeDeliveryThreshold: settings?.freeDeliveryThreshold || DEFAULT_FREE_DELIVERY_THRESHOLD,
            marqueeEnabled: Boolean(settings?.marqueeEnabled),
            marqueeText: settings?.marqueeText || 'New season styles, made for every day.',
            marqueeHref: settings?.marqueeHref || '/shop',
            marqueeHrefs: settings?.marqueeHrefs?.length
                ? settings.marqueeHrefs
                : [settings?.marqueeHref || '/shop'],
            marqueeDurationSeconds: Number(settings?.marqueeDurationSeconds) || 45,
            showNewsletter: settings?.showNewsletter ?? true,
            newsletterHeadline: settings?.newsletterHeadline || 'A little more lovely in your inbox.',
            newsletterDescription: settings?.newsletterDescription || 'Stay connected with all things lovely from Smilish.',
            showFooter: settings?.showFooter ?? true,
            showFooterWatermark: settings?.showFooterWatermark ?? true,
            footerWatermarkText: settings?.footerWatermarkText || 'SMILISH',
            footerLogo: settings?.footerLogo || null,
            footerBrandDescription: settings?.footerBrandDescription || 'Shop smart, live better — only at Smilish.',
            footerEmail: settings?.footerEmail || 'salishkhannn@gmail.com',
            footerPhone: settings?.footerPhone || '+923339257761',
            footerWhatsapp: settings?.footerWhatsapp || settings?.footerPhone || '+923350336737',
            footerLocation: settings?.footerLocation || 'Karachi, Pakistan',
            footerLocationUrl: settings?.footerLocationUrl || 'https://www.google.com/maps/search/?api=1&query=Karachi%2C%20Pakistan',
            footerExploreHeading: settings?.footerExploreHeading || 'Explore',
            footerQuickLinks: settings?.footerQuickLinks || [
                { label: 'Home', href: '/' }, { label: 'Shop All', href: '/shop' },
                { label: 'About Us', href: '/about-us' }, { label: 'Contact', href: '/#contact' },
            ],
            footerCategoriesHeading: settings?.footerCategoriesHeading || 'Categories',
            footerCareHeading: settings?.footerCareHeading || 'Customer Care',
            footerHelpLinks: settings?.footerHelpLinks || [
                { label: 'FAQ', href: '/faq' },
                { label: 'Shipping Information', href: '/shipping-information' },
                { label: 'Returns & Refunds', href: '/returns-refunds' },
                { label: 'Privacy Policy', href: '/privacy-policy' },
            ],
            footerContactHeading: settings?.footerContactHeading || 'Say Hello',
            footerCopyrightText: settings?.footerCopyrightText || 'Smilish. All Rights Reserved.',
            footerPaymentText: settings?.footerPaymentText || 'Cash on Delivery Available',
            footerBackToTopLabel: settings?.footerBackToTopLabel || 'Back to top',
            invoiceFooterThankYou: settings?.invoiceFooterThankYou || 'Thank you for shopping with Smilish!',
            invoiceFooterWebsiteLabel: settings?.invoiceFooterWebsiteLabel || 'Visit us online',
            invoiceFooterWebsiteHref: settings?.invoiceFooterWebsiteHref || '/',
        })
    } catch (error) {
        return catchError(error)
    }
}
