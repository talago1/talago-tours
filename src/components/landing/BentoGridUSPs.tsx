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
    <section id="about-talago" className="bg-slate-50 px-5 py-20 text-slate-900 dark:bg-[#070F1E] dark:text-[#F8FAFC] sm:px-8 lg:px-10 lg:py-28">
      <div className="mx-auto max-w-7xl">
        <div className="mb-12 max-w-3xl">
          <p className="mb-4 text-sm font-black uppercase tracking-[0.28em] text-amber-600 dark:text-[#EAB308]">
            {dict.bento.section}
          </p>
          <h2 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white sm:text-5xl lg:text-6xl">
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
                className={`${card.spanClassName} group rounded-[2rem] border border-slate-200 bg-white p-7 shadow-sm transition-all duration-300 ease-out hover:-translate-y-1.5 hover:border-sky-500/40 hover:shadow-xl hover:shadow-sky-500/10 dark:border-white/10 dark:bg-gradient-to-br dark:from-white/[0.08] dark:via-white/[0.035] dark:to-transparent dark:shadow-2xl dark:shadow-black/20 dark:hover:border-[#06B6D4]/35 dark:hover:shadow-[#06B6D4]/10 lg:p-9`}
              >
                <div className={`mb-7 inline-flex h-14 w-14 items-center justify-center rounded-2xl border ${card.accentClassName} transition-transform duration-300 ease-out group-hover:scale-105`}>
                  <Icon className="h-7 w-7" />
                </div>
                <h3 className="max-w-2xl text-xl font-black text-slate-900 dark:text-white sm:text-2xl">
                  {content.title}
                </h3>
                <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600 dark:text-slate-400 sm:text-base">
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
