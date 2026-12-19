import { Check, X, AlertTriangle } from 'lucide-react';

const ROWS = [
  {
    feature: 'Zero model selection',
    monica: true,
    canva: false,
    photoroom: false,
    chatgpt: false,
  },
  {
    feature: 'Agentic prompt engineering',
    monica: true,
    canva: false,
    photoroom: false,
    chatgpt: false,
  },
  {
    feature: '40 social media + 35 marketplace sizes',
    monica: true,
    canva: true,
    photoroom: 'partial' as const,
    chatgpt: false,
  },
  {
    feature: 'Multi-platform export',
    monica: true,
    canva: true,
    photoroom: 'partial' as const,
    chatgpt: false,
  },
  {
    feature: 'Up to 4 restyle variations',
    monica: true,
    canva: false,
    photoroom: false,
    chatgpt: 'partial' as const,
  },
  {
    feature: 'Text-to-image + Image-to-image',
    monica: true,
    canva: 'partial' as const,
    photoroom: 'partial' as const,
    chatgpt: true,
  },
  {
    feature: 'Lock/Unlock public sharing',
    monica: true,
    canva: false,
    photoroom: false,
    chatgpt: false,
  },
  {
    feature: 'AI captions per platform',
    monica: true,
    canva: false,
    photoroom: false,
    chatgpt: false,
  },
  {
    feature: 'Generation analytics',
    monica: true,
    canva: false,
    photoroom: false,
    chatgpt: false,
  },
  {
    feature: 'GDPR compliant with data export',
    monica: true,
    canva: 'partial' as const,
    photoroom: 'partial' as const,
    chatgpt: false,
  },
  {
    feature: 'Open source + self-hostable',
    monica: true,
    canva: false,
    photoroom: false,
    chatgpt: false,
  },
  {
    feature: 'AWS native infrastructure',
    monica: true,
    canva: false,
    photoroom: false,
    chatgpt: false,
  },
];

function CellIcon({ value }: { value: boolean | 'partial' }) {
  if (value === true) return <Check size={14} className="text-brand" />;
  if (value === 'partial')
    return <AlertTriangle size={12} className="text-v-amber" />;
  return <X size={14} className="text-border-light" />;
}

export function ComparisonSection() {
  return (
    <section className="relative overflow-x-clip py-16 sm:py-20 lg:py-28">
      <div className="pointer-events-none absolute left-1/2 top-0 h-[300px] w-[600px] -translate-x-1/2 rounded-full bg-v-blue/5 blur-[100px]" />

      <div className="relative mx-auto max-w-6xl px-6">
        <div className="mb-12 text-center sm:mb-20">
          <p className="text-[13px] font-medium uppercase tracking-widest text-v-green">
            Comparison
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl md:text-5xl">
            <span className="bg-gradient-to-r from-gradient-teal via-gradient-blue to-gradient-purple bg-clip-text text-transparent">
              Why
            </span>{' '}
            Monica?
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-muted-foreground">
            Every AI image tool asks you to pick a model, set a ratio, and
            configure parameters. Monica removes all of that with a single
            workflow.
          </p>
        </div>

        <div
          className="overflow-x-auto rounded-xl border border-landing-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          role="region"
          aria-label="Feature comparison"
          tabIndex={0}
        >
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-landing-border bg-landing-card">
                <th className="px-3 py-4 text-left text-[13px] font-medium text-text-muted sm:px-6">
                  Feature
                </th>
                <th className="px-3 py-4 text-center text-[13px] font-semibold text-brand sm:px-6">
                  Monica
                </th>
                <th className="px-3 py-4 text-center text-[13px] font-medium text-text-muted sm:px-6">
                  Canva
                </th>
                <th className="px-3 py-4 text-center text-[13px] font-medium text-text-muted sm:px-6">
                  Photoroom
                </th>
                <th className="px-3 py-4 text-center text-[13px] font-medium text-text-muted sm:px-6">
                  ChatGPT
                </th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map(({ feature, monica, canva, photoroom, chatgpt }, i) => (
                <tr
                  key={feature}
                  className={`transition-colors hover:bg-landing-card-hover ${
                    i < ROWS.length - 1 ? 'border-b border-border' : ''
                  }`}
                >
                  <td className="px-3 py-3.5 text-sm text-text-secondary sm:px-6">
                    {feature}
                  </td>
                  <td className="px-3 py-3.5 text-center sm:px-6">
                    <span className="inline-flex justify-center">
                      <CellIcon value={monica} />
                    </span>
                  </td>
                  <td className="px-3 py-3.5 text-center sm:px-6">
                    <span className="inline-flex justify-center">
                      <CellIcon value={canva} />
                    </span>
                  </td>
                  <td className="px-3 py-3.5 text-center sm:px-6">
                    <span className="inline-flex justify-center">
                      <CellIcon value={photoroom} />
                    </span>
                  </td>
                  <td className="px-3 py-3.5 text-center sm:px-6">
                    <span className="inline-flex justify-center">
                      <CellIcon value={chatgpt} />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
