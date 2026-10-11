/**
 * Stats Section Components
 */

const STATS_DATA = [
  { value: '10,000+', label: 'Jobs Completed', icon: '✅' },
  { value: '$2.5M', label: 'Customer Savings', icon: '💰' },
  { value: '1,200+', label: 'Active Workers', icon: '👷' },
  { value: '4.9/5', label: 'Average Rating', icon: '⭐' },
];

const ANIMATION_DELAY = 100;

const StatItem = ({ stat, index }: { stat: typeof STATS_DATA[0]; index: number }) => (
  <div className="text-center animate-slide-up" style={{ animationDelay: `${index * ANIMATION_DELAY}ms` }}>
    <div className="text-4xl mb-2">{stat.icon}</div>
    <div className="text-3xl font-bold text-primary-600 mb-1">{stat.value}</div>
    <div className="text-caption text-neutral-500">{stat.label}</div>
  </div>
);

export const Stats = () => (
  <section className="py-16 bg-white">
    <div className="container mx-auto px-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-8 max-w-5xl mx-auto">
        {STATS_DATA.map((stat, i) => (
          <StatItem key={i} stat={stat} index={i} />
        ))}
      </div>
    </div>
  </section>
);
