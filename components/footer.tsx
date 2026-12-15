'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Mail, Phone, MapPin, Instagram, ChevronRight, MessageCircle } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

// TikTok Icon SVG
function TikTokIcon() {
  return (
    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.68v13.7a2.4 2.4 0 1 1-2.4-2.4c.37 0 .72.09 1.04.24V9.03a6.8 6.8 0 0 0-1.04-.08C3.3 8.95 0 12.17 0 15.97c0 1.5.44 2.94 1.23 4.15A6.948 6.948 0 0 0 6.66 23c3.8 0 7.02-3.18 7.02-7.07V10.7a7.001 7.001 0 0 0 5.91-6.04z"/>
    </svg>
  );
}

function NewsletterForm() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes('@')) {
      toast.error('Please enter a valid email address');
      return;
    }

    setLoading(true);
    try {
      // In a real app, send this to your backend/email service
      // For now, we'll just show a success message
      console.log('Newsletter subscription:', email);
      toast.success('Thanks for subscribing! Check your email for updates.');
      setEmail('');
    } catch (error) {
      toast.error('Failed to subscribe. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubscribe} className="flex gap-2">
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Your email"
        className="bg-white/5 border border-white/10 px-4 py-2 w-full outline-none focus:ring-1 ring-[#2563eb] text-sm placeholder-slate-500"
      />
      <motion.button
        type="submit"
        disabled={loading}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="bg-[#2563eb] p-2 hover:bg-[#1d4ed8] transition-colors disabled:opacity-50"
      >
        <ChevronRight size={18} />
      </motion.button>
    </form>
  );
}

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="fashion-footer pt-16 pb-8 md:pt-20">
      <div className="container mx-auto px-6 grid md:grid-cols-4 gap-12 border-b border-white/10 pb-16">
        {/* Brand */}
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <h4 className="footer-brand-name">9TH<br /><span>COLLECTIVE</span></h4>
          </div>
          <p className="text-slate-400 text-sm leading-relaxed">
            Plain tees and easy essentials for your everyday rotation.
          </p>
          <div className="flex gap-4">
            <motion.a
              whileHover={{ scale: 1.1 }}
              href="https://www.instagram.com/p/DV05r3XjFGi/?img_index=5&knvt=MTY3cnp4dXh6aG5qag=="
              target="_blank"
              rel="noopener noreferrer"
              className="w-10 h-10 border border-white/20 rounded-full flex items-center justify-center hover:bg-[#2563eb] transition-colors"
            >
              <Instagram className="w-5 h-5" />
            </motion.a>
            <motion.a
              whileHover={{ scale: 1.1 }}
              href="https://www.tiktok.com/@the.9th.collective"
              target="_blank"
              rel="noopener noreferrer"
              className="w-10 h-10 border border-white/20 rounded-full flex items-center justify-center hover:bg-[#2563eb] transition-colors"
            >
              <TikTokIcon />
            </motion.a>
          </div>
        </div>

        {/* Contact Us */}
        <div>
          <h5 className="font-bold mb-6 text-lg uppercase tracking-wider">Contact Us</h5>
          <ul className="space-y-4 text-slate-400 text-sm">
            <li className="flex items-center gap-3 hover:text-[#2563eb] transition-colors">
              <Phone size={16} className="flex-shrink-0" /> <a href="tel:+2349064714010">09064714010</a>
            </li>
            <li className="flex items-center gap-3 hover:text-[#2563eb] transition-colors">
              <MessageCircle size={16} className="flex-shrink-0" /> <a href="https://wa.me/2349066445298">WhatsApp us</a>
            </li>
            <li className="flex items-center gap-3 hover:text-[#2563eb] transition-colors">
              <Mail size={16} className="flex-shrink-0" /> <a href="mailto:faithokoyeonyinye@gmail.com">faithokoyeonyinye@gmail.com</a>
            </li>
            <li className="flex items-start gap-3 hover:text-[#2563eb] transition-colors">
              <MapPin size={16} className="flex-shrink-0 mt-1" /> Jos, Plateau State · Onitsha, Anambra State
            </li>
          </ul>
        </div>

        {/* Quick Links */}
        <div>
          <h5 className="font-bold mb-6 text-lg uppercase tracking-wider">Explore</h5>
          <ul className="space-y-3 text-slate-400 text-sm">
            <li>
              <Link href="/shop" className="hover:text-[#2563eb] transition-colors">
                Plain tees
              </Link>
            </li>
            <li>
              <Link href="/account/orders" className="hover:text-[#2563eb] transition-colors">
                Track an order
              </Link>
            </li>
            <li>
              <Link href="/about" className="hover:text-white transition-colors">Our story</Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-white transition-colors">Get in touch</Link>
            </li>
          </ul>
        </div>

        {/* Newsletter */}
        <div>
          <h5 className="font-bold mb-6 text-lg uppercase tracking-wider">Newsletter</h5>
          <p className="text-sm text-slate-400 mb-4">A note from us, when there’s something lovely to share.</p>
          <NewsletterForm />
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="container mx-auto px-6 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
        <p className="text-center md:text-left text-slate-500 text-xs">
          © {currentYear} 9th Collective. Nigeria.
        </p>
        <div className="flex gap-6 text-slate-500 text-xs">
          <Link href="#" className="hover:text-[#2563eb] transition-colors">
            Terms & Conditions
          </Link>
          <Link href="#" className="hover:text-[#2563eb] transition-colors">
            Privacy Policy
          </Link>
          <Link href="#" className="hover:text-[#2563eb] transition-colors">
            Cookie Settings
          </Link>
        </div>
      </div>
    </footer>
  );
}
