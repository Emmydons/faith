'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Mail, Phone, MapPin, Instagram, Clock, MessageCircle } from 'lucide-react';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';

function TikTokIcon() {
  return <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.68v13.7a2.4 2.4 0 1 1-2.4-2.4c.37 0 .72.09 1.04.24V9.03a6.8 6.8 0 0 0-1.04-.08C3.3 8.95 0 12.17 0 15.97c0 1.5.44 2.94 1.23 4.15A6.948 6.948 0 0 0 6.66 23c3.8 0 7.02-3.18 7.02-7.07V10.7a7.001 7.001 0 0 0 5.91-6.04z" /></svg>;
}

const contactItems = [
  { icon: Mail, label: 'WHATSAPP', value: 'Chat with 9th Collective', href: 'https://wa.me/2349066445298' },
  { icon: Phone, label: 'CALL OR MESSAGE', value: '09064714010', href: 'tel:+2349064714010' },
  { icon: MapPin, label: 'FIND US', value: 'Jos, Plateau State · Onitsha, Anambra State', href: null },
];

export default function ContactPage() {
  return (
    <div className="fashion-contact min-h-screen bg-white text-[#171412]">
      <Header />
      <main>
        <section className="contact-hero">
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .6 }}>
            <p className="eyebrow"><span /> HERE WHEN YOU NEED US</p>
            <h1>Let’s talk<br /><em>about your next everyday tee.</em></h1>
            <p>Questions about fit, colours, an order, or finding your next favourite plain tee? We’re happy to help.</p>
          </motion.div>
        </section>

        <section className="contact-content">
          <div className="contact-details">
            <p className="eyebrow">GET IN TOUCH</p>
            <h2>We’d love to<br />hear from you.</h2>
            <div className="contact-methods">
              {contactItems.map(({ icon: Icon, label, value, href }, index) => (
                <motion.div key={label} className="contact-method" initial={{ opacity: 0, x: -16 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: .45, delay: index * .08 }}>
                  <span className="contact-icon"><Icon size={18} /></span>
                  <div><span className="contact-label">{label}</span>{href ? <a href={href} className="contact-value">{value}</a> : <span className="contact-value">{value}</span>}</div>
                </motion.div>
              ))}
            </div>
            <a className="fashion-button contact-whatsapp" href="https://wa.me/2349066445298" target="_blank" rel="noopener noreferrer"><MessageCircle size={17} /> CHAT WITH US ON WHATSAPP <ArrowRight size={15} /></a>
          </div>

          <motion.aside className="contact-note" initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: .55 }}>
            <span className="contact-note-index">9C / 02</span>
            <Clock size={21} className="contact-note-clock" />
            <p className="eyebrow">WHEN WE’RE HERE</p>
            <h3>Good things<br />start with a hello.</h3>
            <div className="hours-row"><span>Monday – Friday</span><strong>9:00 AM – 6:00 PM</strong></div>
            <div className="hours-row"><span>Saturday</span><strong>10:00 AM – 4:00 PM</strong></div>
            <div className="hours-row"><span>Sunday</span><strong>Closed</strong></div>
            <div className="contact-socials">
              <Link href="https://www.instagram.com/p/DV05r3XjFGi/?img_index=5&knvt=MTY3cnp4dXh6aG5qag==" target="_blank" rel="noreferrer" aria-label="Instagram"><Instagram size={17} /></Link>
              <Link href="https://www.tiktok.com/@the.9th.collective" target="_blank" rel="noreferrer" aria-label="TikTok"><TikTokIcon /></Link>
            </div>
          </motion.aside>
        </section>
      </main>
      <Footer />
    </div>
  );
}
