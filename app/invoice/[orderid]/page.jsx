'use client'

import React, { useRef, useEffect, useState } from 'react';
import axios from 'axios';
import Image from 'next/image';
import imgPlaceholder from '@/public/assests/images/img-placeholder.webp';
import { WEBSITE_HOME, WEBSITE_ORDER_DETAILS } from '@/routes/WebsiteRoute';
import { useRouter } from 'next/navigation';

export default function InvoicePage({ params }) {
  const router = useRouter();
  const { orderid } = params;

  const [orderData, setOrderData] = useState(null);
  const [invoiceFooter, setInvoiceFooter] = useState({
    invoiceFooterThankYou: 'Thank you for shopping with Smilish!',
    invoiceFooterWebsiteLabel: 'Visit us online',
    invoiceFooterWebsiteHref: '/',
  });
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState('');
  const invoiceRef = useRef();

  useEffect(() => {
    let active = true
    const fetchOrder = async () => {
      try {
        const { data } = await axios.get(
          `${process.env.NEXT_PUBLIC_API_BASE_URL}/orders/get/${orderid}`
        );
        if (active) setOrderData(data?.data);
      } catch (error) {
        console.error(error);
      }
    };
    fetchOrder();
    axios.get('/api/homepage/settings').then(({ data }) => {
      if (active && data?.success) setInvoiceFooter((current) => ({ ...current, ...data.data }))
    }).catch((error) => console.error('Invoice footer settings could not be loaded:', error.message))
    return () => { active = false }
  }, [orderid]);

    // **Status badge function define karna bahar ya andar component ke**
  const getStatusBadge = (status) => {
    switch (status?.toLowerCase()) {
      case 'paid':
        return <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-xs font-semibold">Paid</span>;
      case 'cod':
        return <span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded text-xs font-semibold">COD</span>;
      case 'pending':
        return <span className="bg-orange-100 text-orange-800 px-2 py-1 rounded text-xs font-semibold">Pending</span>;
      default:
        return <span className="bg-gray-100 text-gray-800 px-2 py-1 rounded text-xs font-semibold">{status}</span>;
    }
  };

  // Update document title dynamically for print
  useEffect(() => {
    if (orderData) {
      document.title = `Invoice-${orderData.order_id || orderid}`;
    }
  }, [orderData, orderid]);

  const printInvoice = () => {
    if (!invoiceRef.current || !orderData) return;
    window.print();
  };

  const downloadInvoice = async () => {
    if (!orderData || downloading) return;
    setDownloading(true);
    setDownloadError('');

    try {
      const { jsPDF } = await import('jspdf');
      const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 15;
      const safeText = (value) => String(value ?? '—').replace(/[^\x20-\xFF]/g, '');
      const money = (value) => `PKR ${(Number(value) || 0).toLocaleString('en-PK')}`;
      let y = 15;

      pdf.setFillColor(253, 242, 248);
      pdf.roundedRect(margin, y, pageWidth - margin * 2, 34, 4, 4, 'F');
      pdf.setTextColor(190, 24, 93);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(19);
      pdf.text('SMILISH', margin + 6, y + 11);
      pdf.setFontSize(11);
      pdf.text('ORDER INVOICE', margin + 6, y + 19);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(51, 65, 85);
      pdf.setFontSize(9);
      pdf.text(`Order ID: ${safeText(orderData.order_id || orderid)}`, pageWidth - margin - 6, y + 11, { align: 'right' });
      pdf.text(`Date: ${new Date(orderData.createdAt || Date.now()).toLocaleDateString('en-PK')}`, pageWidth - margin - 6, y + 19, { align: 'right' });
      pdf.text(`Status: ${safeText(orderData.status || 'pending')}`, pageWidth - margin - 6, y + 27, { align: 'right' });
      y += 44;

      const addSectionTitle = (title) => {
        pdf.setTextColor(15, 23, 42);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(11);
        pdf.text(title, margin, y);
        y += 6;
      };
      const customerName = [orderData.firstName, orderData.lastName].filter(Boolean).join(' ');
      addSectionTitle('Order information');
      if (y + 60 > pageHeight - 20) { pdf.addPage(); y = 18; }
      const infoY = y;
      const cardGap = 4;
      const cardWidth = (pageWidth - margin * 2 - cardGap * 2) / 3;
      const cardHeight = 52;
      const drawInfoCard = (title, rows, x, highlighted = false) => {
        pdf.setFillColor(...(highlighted ? [255, 241, 247] : [255, 255, 255]));
        pdf.setDrawColor(251, 207, 232);
        pdf.roundedRect(x, infoY, cardWidth, cardHeight, 2, 2, 'FD');
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(8.5);
        pdf.setTextColor(190, 24, 93);
        pdf.text(title, x + 3, infoY + 7);
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(7.2);
        pdf.setTextColor(51, 65, 85);
        let cardTextY = infoY + 13;
        rows.forEach(([label, value]) => {
          if (!value) return;
          const lines = pdf.splitTextToSize(`${label}: ${safeText(value)}`, cardWidth - 6);
          if (cardTextY + lines.length * 3.7 <= infoY + cardHeight - 2) {
            pdf.text(lines, x + 3, cardTextY);
            cardTextY += lines.length * 3.7 + 1.5;
          }
        });
      };
      const summaryRows = [
        ['Subtotal', money(orderData.subTotal)],
        ...(Number(orderData.discount) > 0 ? [['Discount', `- ${money(orderData.discount)}`]] : []),
        ['Coupon', money(orderData.couponDiscountAmount)],
        ['Delivery', Number(orderData.deliveryCharges) === 0 ? 'FREE' : money(orderData.deliveryCharges)],
        ['Total', money(orderData.totalAmount)],
      ];
      drawInfoCard('CUSTOMER', [
        ['Name', customerName], ['Email', orderData.email], ['Phone', orderData.phone],
        ['Payment', orderData.paymentMethod === 'COD' ? 'Cash on Delivery' : orderData.paymentMethod],
      ], margin);
      drawInfoCard('SHIPPING ADDRESS', [
        ['Address', [orderData.address, orderData.street, orderData.apartment].filter(Boolean).join(', ')],
        ['City', [orderData.city, orderData.state, orderData.pincode, orderData.country].filter(Boolean).join(', ')],
      ], margin + cardWidth + cardGap);
      drawInfoCard('ORDER SUMMARY', summaryRows, margin + (cardWidth + cardGap) * 2, true);
      y = infoY + cardHeight + 9;

      const drawTableHeader = () => {
        pdf.setFillColor(252, 231, 243);
        pdf.rect(margin, y, pageWidth - margin * 2, 9, 'F');
        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(51, 65, 85);
        pdf.setFontSize(8);
        pdf.text('PRODUCT', margin + 2, y + 6);
        pdf.text('OPTION', 92, y + 6);
        pdf.text('QTY', 142, y + 6, { align: 'center' });
        pdf.text('PRICE', 163, y + 6, { align: 'right' });
        pdf.text('TOTAL', pageWidth - margin - 2, y + 6, { align: 'right' });
        y += 9;
      };

      addSectionTitle('Order items');
      drawTableHeader();
      (orderData.products || []).forEach((product) => {
        const productName = safeText(product?.productId?.name || product?.name || 'Product');
        const variant = product?.variantId || {};
        const optionText = safeText((variant.optionValues || []).map((option) => `${option.label}: ${option.value}`).join(', ') || [variant.color, variant.size].filter(Boolean).join(', ') || '—');
        const nameLines = pdf.splitTextToSize(productName, 70);
        const optionLines = pdf.splitTextToSize(optionText, 43);
        const rowHeight = Math.max(11, Math.max(nameLines.length, optionLines.length) * 4 + 4);
        if (y + rowHeight > pageHeight - 25) { pdf.addPage(); y = 18; drawTableHeader(); }
        pdf.setDrawColor(226, 232, 240);
        pdf.line(margin, y + rowHeight, pageWidth - margin, y + rowHeight);
        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor(30, 41, 59);
        pdf.setFontSize(8.5);
        pdf.text(nameLines, margin + 2, y + 5);
        pdf.setTextColor(100, 116, 139);
        pdf.text(optionLines, 92, y + 5);
        pdf.setTextColor(30, 41, 59);
        pdf.text(String(Number(product?.qty) || 0), 142, y + 5, { align: 'center' });
        pdf.text(money(product?.sellingPrice), 163, y + 5, { align: 'right' });
        pdf.text(money((Number(product?.qty) || 0) * (Number(product?.sellingPrice) || 0)), pageWidth - margin - 2, y + 5, { align: 'right' });
        y += rowHeight;
      });

      y += 9;
      const invoiceFooterLines = pdf.splitTextToSize(safeText(invoiceFooter.invoiceFooterThankYou), pageWidth - margin * 2);
      if (y + invoiceFooterLines.length * 5 + 12 > pageHeight - 10) { pdf.addPage(); y = 18; }
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(9);
      pdf.setTextColor(71, 85, 105);
      pdf.text(invoiceFooterLines, margin, y);
      y += invoiceFooterLines.length * 5 + 2;
      pdf.setTextColor(190, 24, 93);
      pdf.text(`${safeText(invoiceFooter.invoiceFooterWebsiteLabel)}: ${safeText(invoiceFooter.invoiceFooterWebsiteHref)}`, margin, y);

      pdf.save(`${safeText(orderData.order_id || orderid)}-invoice.pdf`);
    } catch (error) {
      console.error('Invoice PDF download failed:', error);
      setDownloadError('Could not create the PDF. Please try again or use Print Invoice.');
    } finally {
      setDownloading(false);
    }
  };



  return (
      <div className="invoice-print-page p-4 bg-gray-100 min-h-screen flex flex-col items-center">
      <div ref={invoiceRef} className="invoice-print-area w-full max-w-4xl bg-white shadow-lg rounded-xl overflow-hidden">
        
        {/* Top Bar with Buttons */}
<div className="invoice-print-controls print:hidden bg-pink-100 text-slate-800 px-4 py-2 flex items-center justify-between">
  {/* Left Button */}
  <button
    onClick={() => router.push(WEBSITE_ORDER_DETAILS(orderid))}
    className="text-slate-800 text-lg font-bold px-2 py-1 rounded hover:bg-pink-200 transition"
  >
    ←
  </button>

  {/* Center Text */}
  <span className="text-sm font-medium">Thank you for shopping from us</span>

  {/* Right Button */}
  <button
    onClick={() => router.push('/')}
    className="text-slate-800 text-lg font-bold px-2 py-1 rounded hover:bg-pink-200 transition"
  >
    ➝
  </button>
</div>

        {/* Header */}
        <div className="bg-rose-100 text-slate-900 p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 md:gap-0">

          <div>
            <h1 className="text-3xl font-bold">Smilish Store</h1>
            <p className="text-sm">Invoice</p>
          </div>
          <div className="text-left md:text-right">
            <p className="text-sm">Order ID: <span className="font-semibold">{orderid}</span></p>
            <p className="text-sm">Date: {new Date().toLocaleDateString()} {new Date().toLocaleTimeString()}</p>
            {orderData && <p className="mt-1">{getStatusBadge(orderData.status)}</p>}
          </div>
        </div>



        {orderData ? (
          <>
            <div className="grid grid-cols-1 gap-4 p-4 sm:p-6 md:grid-cols-3 print:grid-cols-3">
              <section className="min-w-0 rounded-xl border border-rose-100 bg-white p-4 shadow-sm sm:p-5">
                <h2 className="mb-4 border-b border-rose-100 pb-3 text-lg font-semibold text-slate-900">Customer Info</h2>
                <div className="space-y-2 break-words text-sm text-slate-700">
                  <p><strong>Name:</strong> {orderData.firstName} {orderData.lastName}</p>
                  <p><strong>Email:</strong> {orderData.email}</p>
                  <p><strong>Phone:</strong> {orderData.phone}</p>
                  <p><strong>Payment:</strong> {orderData.paymentMethod === 'COD' ? 'Cash on Delivery' : orderData.paymentMethod}</p>
                </div>
              </section>

              <section className="min-w-0 rounded-xl border border-rose-100 bg-white p-4 shadow-sm sm:p-5">
                <h2 className="mb-4 border-b border-rose-100 pb-3 text-lg font-semibold text-slate-900">Shipping Address</h2>
                <div className="space-y-2 break-words text-sm text-slate-700">
                  <p className="font-medium text-slate-900">{orderData.address}</p>
                  {[orderData.street, orderData.apartment, orderData.landmark].filter(Boolean).map((part, index) => <p key={`${part}-${index}`}>{part}</p>)}
                  <p>{[orderData.city, orderData.state, orderData.pincode, orderData.country].filter(Boolean).join(', ')}</p>
                </div>
              </section>

              <section className="min-w-0 rounded-xl border border-rose-100 bg-rose-50/60 p-4 shadow-sm sm:p-5">
                <h2 className="mb-4 border-b border-rose-200 pb-3 text-lg font-semibold text-slate-900">Order Summary</h2>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between gap-3"><span className="text-slate-600">Subtotal</span><span className="text-right font-medium">{(Number(orderData.subTotal) || 0).toLocaleString('en-PK', { style:'currency', currency:'PKR'})}</span></div>
                  {Number(orderData.discount) > 0 && <div className="flex justify-between gap-3"><span className="text-slate-600">Discount</span><span className="text-right font-medium text-pink-700">- {(Number(orderData.discount) || 0).toLocaleString('en-PK', { style:'currency', currency:'PKR'})}</span></div>}
                  <div className="flex justify-between gap-3"><span className="text-slate-600">Coupon discount</span><span className="text-right font-medium">- {(Number(orderData.couponDiscountAmount) || 0).toLocaleString('en-PK', { style:'currency', currency:'PKR'})}</span></div>
                  {orderData.couponCode && <p className="text-xs text-slate-500">Coupon: {orderData.couponCode}</p>}
                  <div className="flex justify-between gap-3"><span className="text-slate-600">Delivery</span><span className="text-right font-medium">{Number(orderData.deliveryCharges) === 0 ? 'FREE' : (Number(orderData.deliveryCharges) || 0).toLocaleString('en-PK', { style:'currency', currency:'PKR'})}</span></div>
                  <div className="flex justify-between gap-3 border-t border-rose-200 pt-3 text-base font-bold"><span>Total</span><span className="text-right text-pink-700">{(Number(orderData.totalAmount) || 0).toLocaleString('en-PK', { style:'currency', currency:'PKR'})}</span></div>
                </div>
              </section>
            </div>

            {/* Products follow the customer, shipping, and summary cards. */}
            <section className="px-4 pb-4 sm:px-6 sm:pb-6">
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <div className="border-b border-slate-100 px-4 py-4 sm:px-5"><h2 className="text-lg font-semibold text-slate-900">Products</h2></div>
                <table className="w-full min-w-[640px] border-collapse text-sm">
                  <thead><tr className="bg-rose-50 text-slate-600"><th className="p-3 text-left">Product</th><th className="p-3 text-left">Color</th><th className="p-3 text-left">Size</th><th className="p-3 text-center">Qty</th><th className="p-3 text-right">Price</th><th className="p-3 text-right">Total</th></tr></thead>
                  <tbody>
                    {(orderData.products || []).map((product, index) => (
                      <tr key={product?.variantId?._id || product?._id || index} className="border-t border-slate-100">
                        <td className="p-3"><div className="flex items-center gap-3"><Image src={product?.variantId?.media?.[0]?.secure_url || imgPlaceholder.src} alt={product?.productId?.name || 'Product'} width={52} height={60} className="h-[60px] w-[52px] rounded-lg border border-slate-100 object-cover" /><span className="font-medium text-slate-900">{product?.productId?.name || product?.name || 'Product'}</span></div></td>
                        <td className="p-3 text-slate-600">{product?.variantId?.color || '—'}</td>
                        <td className="p-3 text-slate-600">{product?.variantId?.size || '—'}</td>
                        <td className="p-3 text-center">{product?.qty || 0}</td>
                        <td className="p-3 text-right">{(Number(product?.sellingPrice) || 0).toLocaleString('en-PK', { style:'currency', currency:'PKR' })}</td>
                        <td className="p-3 text-right font-medium">{((Number(product?.qty) || 0) * (Number(product?.sellingPrice) || 0)).toLocaleString('en-PK', { style:'currency', currency:'PKR' })}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Footer */}
            <div className="p-6 text-center text-gray-500 text-sm mt-6 border-t">
              {invoiceFooter.invoiceFooterThankYou}<br/>
              <a href={invoiceFooter.invoiceFooterWebsiteHref} target={invoiceFooter.invoiceFooterWebsiteHref?.startsWith('https://') ? '_blank' : undefined} rel={invoiceFooter.invoiceFooterWebsiteHref?.startsWith('https://') ? 'noreferrer' : undefined} className="text-pink-600">{invoiceFooter.invoiceFooterWebsiteLabel}</a>
            </div>
          </>
        ) : (
          <p className="p-6">Loading...</p>
        )}
      </div>

      {/* Choose whether to print the invoice or return to the store. */}
<div className="invoice-screen-actions mt-6 flex w-full max-w-4xl flex-col-reverse justify-center gap-3 sm:flex-row">
        <button type="button" onClick={() => router.push(WEBSITE_HOME)} className="rounded-lg border border-slate-300 bg-white px-6 py-3 font-semibold text-slate-700 transition hover:bg-slate-50">
          Back to Home
        </button>
        <button type="button" onClick={downloadInvoice} disabled={!orderData || downloading} className="cursor-pointer rounded-lg bg-pink-100 px-6 py-3 font-semibold text-pink-800 transition hover:bg-pink-200 disabled:cursor-not-allowed disabled:opacity-50">
          {downloading ? 'Preparing PDF...' : 'Download PDF'}
        </button>
        <button type="button" onClick={printInvoice} disabled={!orderData} className="cursor-pointer rounded-lg bg-pink-600 px-6 py-3 font-semibold text-white transition hover:bg-pink-700 disabled:cursor-not-allowed disabled:opacity-50">
          Print Invoice
        </button>
      </div>
      {downloadError && <p role="alert" className="invoice-screen-actions mt-2 text-center text-sm text-rose-700">{downloadError}</p>}
      <style jsx global>{`
        @media print {
          body { background: #fff !important; }
          .invoice-print-page { min-height: 0 !important; padding: 0 !important; background: #fff !important; }
          .invoice-screen-actions, .invoice-print-controls { display: none !important; }
          .invoice-print-area {
            position: absolute !important;
            inset: 0 auto auto 0 !important;
            width: 100% !important;
            max-width: none !important;
            overflow: visible !important;
            border-radius: 0 !important;
            box-shadow: none !important;
          }
        }
      `}</style>
    </div>
)}



    // <div className="p-4 sm:p-6 bg-gray-100 min-h-screen flex flex-col items-center">
    //   <div ref={invoiceRef} className="w-full max-w-4xl bg-white shadow-lg rounded-xl overflow-hidden">
        
    //     {/* Header */}
    //     <div className="bg-indigo-600 text-white p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 sm:gap-0">
    //       <div>
    //         <h1 className="text-2xl sm:text-3xl font-bold">Smilish Store</h1>
    //         <p className="text-sm">Invoice</p>
    //       </div>
    //       <div className="text-left sm:text-right">
    //         <p className="text-sm">Order ID: <span className="font-semibold">{orderid}</span></p>
    //         <p className="text-sm">Date: {new Date().toLocaleDateString()}</p>

    //       </div>
    //     </div>

    //     {/* Customer & Shipping Info */}
    //     {orderData ? (
    //       <>
    //         <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
    //           <div className="p-4 border rounded-md bg-gray-50">
    //             <h3 className="font-semibold text-lg mb-2">Customer Info</h3>
    //             <p><strong>Name:</strong> {orderData.firstName} {orderData.lastName}</p>
    //             <p><strong>Email:</strong> {orderData.email}</p>
    //             <p><strong>Phone:</strong> {orderData.phone}</p>
    //             <p><strong>Payment Method:</strong> {orderData.paymentMethod}</p>
    //           </div>
    //           <div className="p-4 border rounded-md bg-gray-50">
    //             <h3 className="font-semibold text-lg mb-2">Shipping Address</h3>
    //             <p>{orderData.address}, {orderData.city}, {orderData.state}, {orderData.country}, {orderData.pincode}</p>
    //           </div>
    //         </div>

    //         {/* Products Table */}
    //         <div className="p-6 overflow-x-auto">
    //           <h3 className="font-semibold text-lg mb-2">Products</h3>
    //           <table className="w-full border-collapse text-sm sm:text-base min-w-[600px]">
    //             <thead>
    //               <tr className="bg-gray-200">
    //                 <th className="p-3 text-left">Product</th>
    //                 <th className="p-3 text-left">Color</th>
    //                 <th className="p-3 text-left">Size</th>
    //                 <th className="p-3 text-center">Qty</th>
    //                 <th className="p-3 text-right">Price</th>
    //                 <th className="p-3 text-right">Total</th>
    //               </tr>
    //             </thead>
    //             <tbody>
    //               {orderData.products.map((p, idx) => (
    //                 <tr key={p.variantId._id} className={`${idx % 2 === 0 ? 'bg-gray-50' : ''}`}>
    //                   <td className="p-3 flex items-center gap-2">
    //                     <Image
    //                       src={p.variantId.media[0]?.secure_url || imgPlaceholder.src}
    //                       alt="product"
    //                       width={40}
    //                       height={40}
    //                       className="rounded border"
    //                     />
    //                     {p.productId.name}
    //                   </td>
    //                   <td className="p-3">{p.variantId.color}</td>
    //                   <td className="p-3">{p.variantId.size}</td>
    //                   <td className="p-3 text-center">{p.qty}</td>
    //                   <td className="p-3 text-right">{p.sellingPrice.toLocaleString('en-PK', { style:'currency', currency:'PKR' })}</td>
    //                   <td className="p-3 text-right">{(p.qty * p.sellingPrice).toLocaleString('en-PK', { style:'currency', currency:'PKR' })}</td>
    //                 </tr>
    //               ))}
    //             </tbody>
    //           </table>
    //         </div>

    //         {/* Order Summary */}
    //         <div className="p-6 bg-gray-50 rounded-lg mt-4">
    //           <h3 className="font-semibold text-lg mb-2">Order Summary</h3>
    //           <div className="grid grid-cols-2 gap-2 text-sm">
    //             <span>Subtotal:</span>
    //             <span>{orderData.subTotal.toLocaleString('en-PK', { style:'currency', currency:'PKR'})}</span>
    //             <span>Discount:</span>
    //             <span>{orderData.discount.toLocaleString('en-PK', { style:'currency', currency:'PKR'})}</span>
    //             <span>Coupon Discount:</span>
    //             <span>{orderData.couponDiscountAmount.toLocaleString('en-PK', { style:'currency', currency:'PKR'})}</span>
    //             <span className="font-semibold text-green-600">Total:</span>
    //             <span className="font-semibold text-green-600">{orderData.totalAmount.toLocaleString('en-PK', { style:'currency', currency:'PKR'})}</span>
    //           </div>
    //         </div>

    //         {/* Footer */}
    //         <div className="p-6 text-center text-gray-500 text-sm mt-6 border-t">
    //           Thank you for shopping with <strong>Smilish Store</strong>!<br/>
    //           Visit us at: <a href="/" className="text-indigo-600">www.smilishstore.com</a>
    //         </div>
    //       </>
    //     ) : (
    //       <p className="p-6">Loading...</p>
    //     )}

    //   </div>

    //   {/* Print Button */}
    //   <div className="mt-6 w-full flex justify-center">
    //     <button onClick={printInvoice} className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition w-full sm:w-auto">
    //       Print Invoice
    //     </button>
    //   </div>
    // </div>


// <div className="p-10 bg-gray-100 min-h-screen">
//   <div ref={invoiceRef} className="bg-white shadow p-6 rounded-lg">
//     <h2 className="text-2xl font-bold mb-4">Invoice</h2>

//     {orderData ? (
//       <>
//         <div className="mb-4">
//           <h3 className="font-semibold text-lg">Customer Info</h3>
//           <p><strong>Name:</strong> {orderData.firstName} {orderData.lastName}</p>
//           <p><strong>Email:</strong> {orderData.email}</p>
//           <p><strong>Phone:</strong> {orderData.phone}</p>
//           <p><strong>Payment Method:</strong> {orderData.paymentMethod}</p>
//         </div>

//         <div className="mb-4">
//           <h3 className="font-semibold text-lg">Shipping Details</h3>
//           <p><strong>Address:</strong> {orderData.address}, {orderData.city}, {orderData.state}, {orderData.country}, {orderData.pincode}</p>
//         </div>

//         <div className="mb-4">
//           <h3 className="font-semibold text-lg">Products</h3>
//           <table className="w-full border-collapse border">
//             <thead>
//               <tr className="bg-gray-100">
//                 <th className="p-2 border">Product</th>
//                 <th className="p-2 border">Color</th>
//                 <th className="p-2 border">Size</th>
//                 <th className="p-2 border">Qty</th>
//                 <th className="p-2 border">Price</th>
//                 <th className="p-2 border">Total</th>
//               </tr>
//             </thead>
//             <tbody>
//               {orderData.products.map((p) => (
//                 <tr key={p.variantId._id} className="border-b last:border-none">
//                   <td className="p-2 border flex items-center gap-2">
//                     <Image
//                       src={p.variantId.media[0]?.secure_url || imgPlaceholder.src}
//                       alt="product"
//                       width={50}
//                       height={50}
//                       className="border rounded"
//                     />
//                     {p.productId.name}
//                   </td>
//                   <td className="p-2 border">{p.variantId.color}</td>
//                   <td className="p-2 border">{p.variantId.size}</td>
//                   <td className="p-2 border">{p.qty}</td>
//                   <td className="p-2 border">{p.sellingPrice.toLocaleString('en-PK', { style:'currency', currency:'PKR' })}</td>
//                   <td className="p-2 border">{(p.qty * p.sellingPrice).toLocaleString('en-PK', { style:'currency', currency:'PKR' })}</td>
//                 </tr>
//               ))}
//             </tbody>
//           </table>
//         </div>

//         <div className="mt-4">
//           <h3 className="font-semibold text-lg">Order Summary</h3>
//           <p><strong>Subtotal:</strong> {orderData.subTotal.toLocaleString('en-PK', { style:'currency', currency:'PKR'})}</p>
//           <p><strong>Discount:</strong> {orderData.discount.toLocaleString('en-PK', { style:'currency', currency:'PKR'})}</p>
//           <p><strong>Coupon Discount:</strong> {orderData.couponDiscountAmount.toLocaleString('en-PK', { style:'currency', currency:'PKR'})}</p>
//           <p className="font-semibold text-green-600"><strong>Total:</strong> {orderData.totalAmount.toLocaleString('en-PK', { style:'currency', currency:'PKR'})}</p>
//         </div>
//       </>
//     ) : (
//       <p>Loading...</p>
//     )}
//   </div>

//   <div className="mt-5">
//     <button onClick={printInvoice} className="px-4 py-2 bg-green-600 text-white rounded">Print</button>
//   </div>
// </div>
