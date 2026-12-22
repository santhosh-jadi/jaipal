import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin, Clock, MessageCircle } from 'lucide-react';
import { Logo } from './Logo';

export function Footer() {
  return (
    <footer className="no-print mt-16 bg-[#31180B] text-[#FCEFD9]">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo size="md" dark />
          <p className="mt-4 text-sm leading-relaxed text-[#FCEFD9]/80">
            Handcrafted daily since 2012 — serving steaming South Indian breakfasts, oven-baked fast food,
            golden evening snacks, and bespoke celebration cakes across Hyderabad.
          </p>
          <a
            href="https://wa.me/919876543210?text=Hello%20SHIVAM%20BAKERY!"
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
          >
            <MessageCircle className="h-4 w-4" /> Chat on WhatsApp
          </a>
        </div>

        <div>
          <h4 className="font-display text-base font-bold text-[#F6D57A]">Explore SHIVAM BAKERY</h4>
          <ul className="mt-4 space-y-2 text-sm text-[#FCEFD9]/80">
            <li><Link to="/menu?slot=morning" className="hover:text-[#FF9838]">Morning – Breakfast</Link></li>
            <li><Link to="/menu?slot=afternoon" className="hover:text-[#FF9838]">Afternoon – Fast Food</Link></li>
            <li><Link to="/menu?slot=evening" className="hover:text-[#FF9838]">Evening – Snacks & Cakes</Link></li>
            <li><Link to="/cake-booking" className="hover:text-[#FF9838]">Custom Cake Booking</Link></li>
            <li><Link to="/offers" className="hover:text-[#FF9838]">Offers & Loyalty Points</Link></li>
            <li><Link to="/qr-menu" className="hover:text-[#FF9838]">QR Code Menu</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-display text-base font-bold text-[#F6D57A]">Information & Policies</h4>
          <ul className="mt-4 space-y-2 text-sm text-[#FCEFD9]/80">
            <li><Link to="/info/about" className="hover:text-[#FF9838]">About Us</Link></li>
            <li><Link to="/info/contact" className="hover:text-[#FF9838]">Contact Us & Support</Link></li>
            <li><Link to="/info/location" className="hover:text-[#FF9838]">Location & Hours</Link></li>
            <li><Link to="/info/privacy" className="hover:text-[#FF9838]">Privacy Policy</Link></li>
            <li><Link to="/info/terms" className="hover:text-[#FF9838]">Terms & Conditions</Link></li>
            <li><Link to="/info/refund" className="hover:text-[#FF9838]">Refund & Cancellation Policy</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-display text-base font-bold text-[#F6D57A]">Visit & Contact</h4>
          <ul className="mt-4 space-y-3 text-sm text-[#FCEFD9]/80">
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#F37021]" />
              42 Baker&apos;s Street, Jubilee Hills Road, Hyderabad, Telangana 500033
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-[#F37021]" /> +91 98765 43210
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-[#F37021]" /> hello@shivambakery.in
            </li>
            <li className="flex items-center gap-2.5">
              <Clock className="h-4 w-4 shrink-0 text-[#F37021]" /> Open Daily: 6:00 AM – 10:30 PM
            </li>
          </ul>
          <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-bold">
            <Link to="/login?role=owner" className="rounded-lg bg-[#452310] px-2.5 py-1 text-[#F6D57A] hover:bg-[#5C3016]">
              Owner Portal
            </Link>
            <Link to="/login?role=admin" className="rounded-lg bg-[#452310] px-2.5 py-1 text-[#F6D57A] hover:bg-[#5C3016]">
              Admin Portal
            </Link>
            <Link to="/login?role=delivery" className="rounded-lg bg-[#452310] px-2.5 py-1 text-[#F6D57A] hover:bg-[#5C3016]">
              Rider Portal
            </Link>
          </div>
        </div>
      </div>

      <div className="border-t border-[#F6D57A]/15 px-4 py-4 text-center text-xs text-[#FCEFD9]/60">
        © {new Date().getFullYear()} SHIVAM BAKERY. All rights reserved. Baked with love, cream & pure desi ghee.
      </div>
    </footer>
  );
}
