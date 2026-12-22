import { MessageCircle } from 'lucide-react';

export function WhatsAppButton() {
  return (
    <a
      href="https://wa.me/919876543210?text=Hi%20SHIVAM%20BAKERY!%20I%20need%20help%20with%20an%20order."
      target="_blank"
      rel="noreferrer"
      title="Chat on WhatsApp Support"
      className="no-print fixed bottom-5 left-5 z-40 inline-flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-warm transition hover:scale-105 hover:bg-emerald-500"
    >
      <MessageCircle className="h-5 w-5" />
      <span className="hidden sm:inline">WhatsApp Order Help</span>
    </a>
  );
}
