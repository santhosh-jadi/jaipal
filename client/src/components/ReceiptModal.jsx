import { X, Printer, CheckCircle2 } from 'lucide-react';
import { formatDateTime, formatINR } from '../utils/format';

export function ReceiptModal({ receipt, onClose }) {
  if (!receipt) return null;
  const { receiptNumber, bakery, order, items, payment, customer, issuedAt } = receipt;

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[#31180B]/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="no-print mb-4 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-700">
            <CheckCircle2 className="h-4 w-4" /> Digital Tax Receipt
          </span>
          <button onClick={onClose} className="rounded-lg p-1 hover:bg-[#FCEFD9]">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="rounded-2xl border border-[#E9B949]/40 bg-[#FFFDF9] p-5">
          <div className="border-b border-dashed border-[#452310]/20 pb-4 text-center">
            <h2 className="font-display text-2xl font-extrabold text-[#31180B]">{bakery?.name || 'SHIVAM BAKERY'}</h2>
            <p className="mt-1 text-xs text-[#7C4321]">{bakery?.address}</p>
            <p className="text-xs text-[#7C4321]">{bakery?.phone} • {bakery?.email}</p>
          </div>

          <div className="grid grid-cols-2 gap-2 border-b border-dashed border-[#452310]/20 py-3 text-xs">
            <div><span className="text-[#7C4321]">Receipt:</span> <strong className="text-[#31180B]">{receiptNumber}</strong></div>
            <div className="text-right"><span className="text-[#7C4321]">Order:</span> <strong className="text-[#31180B]">{order?.order_number}</strong></div>
            <div><span className="text-[#7C4321]">Customer:</span> <strong className="text-[#31180B]">{customer?.name}</strong></div>
            <div className="text-right"><span className="text-[#7C4321]">Date:</span> <strong className="text-[#31180B]">{formatDateTime(issuedAt)}</strong></div>
            <div><span className="text-[#7C4321]">Method:</span> <strong className="uppercase text-[#31180B]">{payment?.method || order?.payment_method}</strong></div>
            <div className="text-right"><span className="text-[#7C4321]">Status:</span> <strong className="uppercase text-emerald-700">{payment?.status || order?.payment_status}</strong></div>
          </div>

          <table className="mt-3 w-full text-sm">
            <thead>
              <tr className="border-b border-[#E9B949]/30 text-left text-xs uppercase text-[#7C4321]">
                <th className="py-1.5">Item</th>
                <th className="py-1.5 text-center">Qty</th>
                <th className="py-1.5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9B949]/15">
              {(items || []).map((it) => (
                <tr key={it.id}>
                  <td className="py-2 text-[#31180B]">{it.product_name}</td>
                  <td className="py-2 text-center text-[#7C4321]">{it.quantity}</td>
                  <td className="py-2 text-right font-semibold">{formatINR(it.line_total)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-3 space-y-1 border-t border-dashed border-[#452310]/20 pt-3 text-xs">
            <div className="flex justify-between"><span>Subtotal</span><span>{formatINR(order?.subtotal)}</span></div>
            {order?.discount_amount > 0 && (
              <div className="flex justify-between text-emerald-700"><span>Coupon Discount</span><span>−{formatINR(order.discount_amount)}</span></div>
            )}
            {order?.loyalty_discount > 0 && (
              <div className="flex justify-between text-emerald-700"><span>Loyalty Points Redeemed</span><span>−{formatINR(order.loyalty_discount)}</span></div>
            )}
            <div className="flex justify-between"><span>Delivery Charge</span><span>{order?.delivery_fee ? formatINR(order.delivery_fee) : 'FREE'}</span></div>
            <div className="flex justify-between"><span>GST (5%)</span><span>{formatINR(order?.tax_amount)}</span></div>
            <div className="flex justify-between border-t border-[#452310]/15 pt-2 text-base font-extrabold text-[#31180B]">
              <span>Grand Total</span>
              <span>{formatINR(order?.total_amount)}</span>
            </div>
          </div>

          {payment?.upi_ref && (
            <p className="mt-3 text-center text-[11px] font-semibold text-[#7C4321]">UPI Ref: {payment.upi_ref}</p>
          )}
          <p className="mt-4 text-center text-[11px] italic text-[#7C4321]">Thank you for choosing SHIVAM BAKERY! Enjoy fresh happiness.</p>
        </div>

        <div className="no-print mt-4 flex gap-2">
          <button onClick={() => window.print()} className="btn-primary flex-1">
            <Printer className="h-4 w-4" /> Print / Save PDF
          </button>
          <button onClick={onClose} className="btn-secondary">Close</button>
        </div>
      </div>
    </div>
  );
}
