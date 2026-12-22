import { X, Printer, ExternalLink } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Link } from 'react-router-dom';

export function QRCodeModal({ open, onClose }) {
  if (!open) return null;
  const menuUrl = `${window.location.origin}/qr-menu`;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#31180B]/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-sm rounded-3xl bg-[#FFFDF9] p-6 text-center shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold uppercase tracking-widest text-[#B07D16]">Scan to Order</span>
          <button onClick={onClose} className="rounded-lg p-1 text-[#7C4321] hover:bg-[#FCEFD9]">
            <X className="h-5 w-5" />
          </button>
        </div>
        <h3 className="mt-2 font-display text-2xl font-extrabold text-[#31180B]">SHIVAM BAKERY</h3>
        <p className="text-xs text-[#7C4321]">Point your phone camera to open our live digital menu</p>
        <div className="mx-auto my-5 inline-flex rounded-2xl border-4 border-[#E9B949] bg-[#FFF8EE] p-4 shadow-card">
          <QRCodeSVG value={menuUrl} size={190} fgColor="#31180B" bgColor="#FFF8EE" level="H" />
        </div>
        <p className="truncate rounded-xl bg-[#FCEFD9] px-3 py-1.5 text-[11px] font-semibold text-[#452310]">{menuUrl}</p>
        <div className="mt-4 flex gap-2">
          <button onClick={() => window.print()} className="btn-secondary flex-1">
            <Printer className="h-4 w-4" /> Print
          </button>
          <Link to="/qr-menu" onClick={onClose} className="btn-primary flex-1">
            <ExternalLink className="h-4 w-4" /> Open Menu
          </Link>
        </div>
      </div>
    </div>
  );
}
