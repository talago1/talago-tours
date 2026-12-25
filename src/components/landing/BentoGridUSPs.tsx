'use client';

import { CalendarClock, ChefHat, ShieldCheck, ShipWheel } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

interface BentoCard {
  titleKey: 'captains' | 'fleet' | 'dining' | 'flexibility';
  icon: typeof ShipWheel;
  spanClassName: string;
  accentClassName: string;
}

const cards: BentoCard[] = [
  {
    titleKey: 'captains',
    icon: ShipWheel,
    spanClassName: 'md:col-span-2',
    accentClassName: 'text-[#06B6D4] bg-[#06B6D4]/10 border-[#06B6D4]/20',
  },
  {
    titleKey: 'fleet',
    icon: ShieldCheck,
    spanClassName: 'md:col-span-1',
    accentClassName: 'text-[#EAB308] bg-[#EAB308]/10 border-[#EAB308]/20',
  },
  {
    titleKey: 'dining',
    icon: ChefHat,
    spanClassName: 'md:col-span-1',
    accentClassName: 'text-[#EAB308] bg-[#EAB308]/10 border-[#EAB308]/20',
  },
  {
    titleKey: 'flexibility',
    icon: CalendarClock,
    spanClassName: 'md:col-span-2',
    accentClassName: 'text-[#06B6D4] bg-[#06B6D4]/10 border-[#06B6D4]/20',
  },
];

export default function BentoGridUSPs() {
  const { dict } = useLanguage();

  return (
    <section id="about-talago" className="bg-canvas px-5 py-16 text-ink sm:px-8 lg:px-10 lg:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 max-w-3xl">
          <p className="mb-3 text-xs font-black uppercase tracking-[0.26em] text-brand-gold">
            {dict.bento.section}
          </p>
          <h2 className="text-2xl font-black tracking-tight text-ink sm:text-3xl lg:text-4xl">
            {dict.bento.heading}
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3 md:gap-6">
          {cards.map((card) => {
            const Icon = card.icon;
            const content = dict.bento.cards[card.titleKey];
            return (
              <article
                key={card.titleKey}
                className={`${card.spanClassName} group rounded-3xl border border-line bg-surface p-7 shadow-sm transition-all duration-300 ease-out hover:-translate-y-1 hover:border-line-strong hover:shadow-lg lg:p-8`}
              >
                <div className={`mb-6 inline-flex h-12 w-12 items-center justify-center rounded-2xl border ${card.accentClassName} transition-transform duration-300 ease-out group-hover:scale-105`}>
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="max-w-2xl text-lg font-black text-ink sm:text-xl">
                  {content.title}
                </h3>
                <p className="mt-2.5 max-w-3xl text-sm leading-7 text-ink-secondary">
                  {content.description}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
