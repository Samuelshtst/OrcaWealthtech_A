export interface NavItem {
  label: string;
  href: string;
}

export interface BenefitItem {
  id: string;
  title: string;
  description: string;
  iconName: 'briefcase' | 'building-2' | 'user-check';
}

export interface WhyItem {
  title: string;
  description: string;
  iconName: 'shield-check' | 'users' | 'route' | 'eye';
}

export interface FAQItem {
  question: string;
  answer: string;
}
