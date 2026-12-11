'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Heart, Sparkles, BriefcaseBusiness, Footprints } from 'lucide-react';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';

const values = [
  { icon: Heart, title: 'Chosen with care', text: 'Every tee is selected to bring comfort, confidence and ease to your day.' },
  { icon: Sparkles, title: 'Made to be remembered', text: 'From a well-loved everyday bag to the finishing touch for a special occasion, we believe details make the look.' },
  { icon: BriefcaseBusiness, title: 'Made for real life', text: 'Versatile plain tees for all the places your day can take you.' },
];

export default function AboutPage() {
  return (
    <div className="fashion-about min-h-screen bg-white text-[#171412]">
      <Header />
      <main>
        <section className="about-hero">
          <motion.div className="about-hero-copy" initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: .65 }}>
            <p className="eyebrow"><span /> THE STORY BEHIND THE STYLE</p>
            <h1>A world of<br /><em>little luxuries.</em></h1>
            <p>Thoughtfully chosen plain tees for people who make every day their own.</p>
            <Link href="/shop" className="fashion-button">EXPLORE THE COLLECTION <ArrowRight size={16} /></Link>
          </motion.div>
        </section>

        <motion.section className="about-story" initial={{ opacity: 0, y: 22 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .35 }} transition={{ duration: .65 }}>
          <p className="eyebrow">WELCOME TO 9TH COLLECTIVE</p>
          <h2>Accessories are never<br /><em>just an afterthought.</em></h2>
          <p className="about-story-copy">9th Collective is a destination for plain tees that make getting dressed feel effortless. We bring together comfortable, easy-to-style essentials for every day and every version of you.</p>
          <p className="about-story-copy">From workdays and celebrations to weekend plans and everyday errands, our plain tees are chosen to help you move through every moment with confidence.</p>
        </motion.section>

        <section className="about-categories">
          <div className="about-section-heading"><p className="eyebrow">WHAT WE LOVE</p><h2>The finishing touches</h2></div>
          <div className="about-category-grid">
            <motion.div className="about-category-card about-handbags" whileHover={{ y: -5 }} transition={{ duration: .25 }}>
              <div className="about-category-icon"><BriefcaseBusiness size={23} /></div>
              <span className="about-category-number">01 / THE EVERYDAY ICON</span>
              <h3>Plain Tees</h3>
              <p>Carry your day in a piece that feels both useful and unmistakably yours.</p>
              <Link href="/shop" className="text-link">SHOP PLAIN TEES <ArrowRight size={14} /></Link>
            </motion.div>
            <motion.div className="about-category-card about-footwear" whileHover={{ y: -5 }} transition={{ duration: .25 }}>
              <div className="about-category-icon"><Footprints size={23} /></div>
              <span className="about-category-number">02 / YOUR NEXT STEP</span>
              <h3>Everyday Essentials</h3>
              <p>Find the finishing details that bring your look together and make it your own.</p>
              <Link href="/shop" className="text-link">SHOP ACCESSORIES <ArrowRight size={14} /></Link>
            </motion.div>
          </div>
        </section>

        <section className="about-values">
          <div className="about-section-heading"><p className="eyebrow">THE 9TH POINT OF VIEW</p><h2>Style that feels like you.</h2></div>
          <div className="about-values-grid">
            {values.map(({ icon: Icon, title, text }, index) => (
              <motion.article key={title} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .4 }} transition={{ duration: .5, delay: index * .1 }} className="about-value">
                <span className="about-value-icon"><Icon size={20} /></span>
                <h3>{title}</h3>
                <p>{text}</p>
              </motion.article>
            ))}
          </div>
        </section>

        <section className="about-cta">
          <p className="eyebrow">YOUR NEXT FAVOURITE IS WAITING</p>
          <h2>Make room for<br /><em>a little 9th.</em></h2>
          <Link href="/shop" className="fashion-button fashion-button-light">SHOP THE COLLECTION <ArrowRight size={16} /></Link>
        </section>
      </main>
      <Footer />
    </div>
  );
}
