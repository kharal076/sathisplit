export interface CategoryConfig {
  label: string;
  emoji: string;
  gradient: string;
  text: string;
}

export const CATEGORIES: Record<string, CategoryConfig> = {
  food: {
    label: 'Food & Drinks',
    emoji: '🥟',
    gradient: 'from-orange-500/10 to-amber-500/10 border-orange-500/20',
    text: 'text-amber-400'
  },
  travel: {
    label: 'Travel & Trek',
    emoji: '🏔️',
    gradient: 'from-cyan-500/10 to-blue-500/10 border-cyan-500/20',
    text: 'text-cyan-400'
  },
  rent: {
    label: 'Rent & Living',
    emoji: '🏠',
    gradient: 'from-emerald-500/10 to-teal-500/10 border-emerald-500/20',
    text: 'text-emerald-400'
  },
  utilities: {
    label: 'Utilities & Net',
    emoji: '⚡',
    gradient: 'from-indigo-500/10 to-purple-500/10 border-indigo-500/20',
    text: 'text-indigo-400'
  },
  shopping: {
    label: 'Shopping',
    emoji: '🛍️',
    gradient: 'from-pink-500/10 to-rose-500/10 border-pink-500/20',
    text: 'text-pink-400'
  },
  entertainment: {
    label: 'Fun & Slacking',
    emoji: '🍿',
    gradient: 'from-violet-500/10 to-fuchsia-500/10 border-violet-500/20',
    text: 'text-violet-400'
  },
  other: {
    label: 'Other Extra',
    emoji: '🧾',
    gradient: 'from-slate-500/10 to-zinc-500/10 border-slate-500/20',
    text: 'text-slate-400'
  }
};

interface CategoryProps {
  category: string;
}

export default function CategoryBadge({ category }: CategoryProps) {
  const norm = category.toLowerCase();
  const conf = CATEGORIES[norm] || CATEGORIES.other;

  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-medium bg-gradient-to-r ${conf.gradient} ${conf.text}`}>
      <span>{conf.emoji}</span>
      <span>{conf.label}</span>
    </span>
  );
}
