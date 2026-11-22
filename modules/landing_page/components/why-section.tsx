import React from 'react';
import { ShieldCheck, Users, Route, Eye } from 'lucide-react';
import { WHY_ITEMS } from '../constants/landing-data';
import { Heading2, Heading3, BodyDefault } from '@/shared/components/ui/typography';

const ICON_MAP = {
  'shield-check': ShieldCheck,
  users: Users,
  route: Route,
  eye: Eye,
};

export function WhySection() {
  return (
    <section
      id="layanan"
      className="scroll-mt-20 border-y border-orca-border-subtle bg-white py-12 lg:py-16"
    >
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        {/* Judul Seksi */}
        <Heading2 className="text-center text-orca-ink-heading">
          Mengapa Orca Wealthtech?
        </Heading2>

        {/* Grid 4 Pilar Nilai */}
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {WHY_ITEMS.map((item) => {
            const Icon = ICON_MAP[item.iconName];

            return (
              <div
                key={item.title}
                className="flex flex-col rounded-orca-card border border-orca-border-subtle bg-orca-surface-canvas p-6 transition-all duration-150 hover:border-orca-border hover:shadow-sm"
              >
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-orca-secondary">
                  <Icon className="h-6 w-6 stroke-[2]" />
                </div>

                <Heading3 className="mt-3 text-[18px]">
                  {item.title}
                </Heading3>

                <BodyDefault className="mt-2 text-sm leading-relaxed text-orca-ink-body">
                  {item.description}
                </BodyDefault>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
