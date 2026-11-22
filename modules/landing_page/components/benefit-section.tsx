import React from 'react';
import { Briefcase, Building2, UserCheck } from 'lucide-react';
import { BENEFIT_ITEMS } from '../constants/landing-data';
import { Card, CardTitle, CardDescription } from '@/shared/components/ui/card';
import { Heading2 } from '@/shared/components/ui/typography';

const ICON_MAP = {
  briefcase: Briefcase,
  'building-2': Building2,
  'user-check': UserCheck,
};

export function BenefitSection() {
  return (
    <section className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:py-16 lg:px-8">
      {/* Judul Seksi */}
      <Heading2 className="text-center text-orca-ink-heading">
        Satu Ekosistem, Manfaat untuk Semua
      </Heading2>

      {/* Grid 3 Kartu Manfaat Peran */}
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {BENEFIT_ITEMS.map((item) => {
          const Icon = ICON_MAP[item.iconName];

          return (
            <article
              key={item.id}
              id={item.id}
              className="scroll-mt-24 focus:outline-none"
            >
              <Card
                variant="default"
                className="flex h-full flex-col justify-between border-orca-border-subtle p-6 transition-all duration-200 hover:border-orca-secondary hover:shadow-md"
              >
                <div>
                  {/* Badge Ikon */}
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-orca-surface-muted text-orca-secondary">
                    <Icon className="h-6 w-6 stroke-[2]" />
                  </div>

                  {/* Judul Peran */}
                  <CardTitle className="mt-4 text-[18px]">
                    {item.title}
                  </CardTitle>

                  {/* Deskripsi Manfaat */}
                  <CardDescription className="mt-2 text-sm leading-relaxed text-orca-ink-body">
                    {item.description}
                  </CardDescription>
                </div>
              </Card>
            </article>
          );
        })}
      </div>
    </section>
  );
}
