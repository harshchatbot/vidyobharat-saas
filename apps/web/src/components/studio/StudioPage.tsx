import { Anek_Latin } from 'next/font/google';
import Image from 'next/image';
import Link from 'next/link';

import { getSiteUrl } from '@/lib/seo';
import { HOME, TOOLS, type StudioContent } from './content';
import { Enhancer } from './Enhancer';
import styles from './studio.module.css';

// Drawn in India by Ek Type, with matching families for Indian scripts when the site is translated.
const anek = Anek_Latin({ subsets: ['latin'], axes: ['wdth'], display: 'swap', variable: '--font-studio' });

const NAMES: Record<string, string> = {
  '/': 'Enhance a recording', '/vocal-enhancer': 'Vocals', '/instrument-enhancer': 'Instruments', '/mix-vocals-with-music': 'Voice with music',
};

function structuredData(page: StudioContent) {
  const site = getSiteUrl();
  const url = page.path === '/' ? `${site}/` : `${site}${page.path}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Organization', '@id': 'https://techfilabs.com/#organization', name: 'TechFi Labs', url: 'https://techfilabs.com/' },
      { '@type': 'WebSite', '@id': `${site}/#website`, name: 'RangManch AI', url: `${site}/`, publisher: { '@id': 'https://techfilabs.com/#organization' } },
      {
        '@type': 'WebApplication', '@id': `${url}#app`, name: page.path === '/' ? 'RangManch AI' : page.title, url, description: page.description,
        applicationCategory: 'MultimediaApplication', operatingSystem: 'Any', browserRequirements: 'Requires JavaScript and Web Audio',
        isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
        featureList: page.fixes.map((fix) => `${fix.name}: ${fix.detail}`), creator: { '@id': 'https://techfilabs.com/#organization' },
      },
      { '@type': 'FAQPage', '@id': `${url}#faq`, mainEntity: page.faqs.map((faq) => ({ '@type': 'Question', name: faq.question, acceptedAnswer: { '@type': 'Answer', text: faq.answer } })) },
    ],
  };
}

export function StudioPage({ page }: { page: StudioContent }) {
  return (
    <div className={`${anek.variable} ${styles.page}`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData(page)).replace(/</g, '\\u003c') }} />
      <header className={styles.header}>
        <Link href="/" className={styles.brand}><Image src="/brand/logo-mark-light.svg" alt="" width={36} height={36} priority /> RangManch</Link>
        <nav aria-label="Tools">
          {TOOLS.map((tool) => <Link key={tool.path} href={tool.path} aria-current={tool.path === page.path ? 'page' : undefined}>{NAMES[tool.path]}</Link>)}
        </nav>
      </header>
      <main>
        <div className={styles.hero}>
          <h1>{page.heading}</h1>
          <p>{page.intro}</p>
        </div>
        <Enhancer key={page.path} initialKind={page.kind} />
        <section className={styles.fixes} aria-labelledby="fixes">
          <h2 id="fixes">What it fixes</h2>
          <dl>{page.fixes.map((fix) => <div key={fix.name}><dt>{fix.name}</dt><dd>{fix.detail}</dd></div>)}</dl>
        </section>
        <section className={styles.faq} aria-labelledby="faq">
          <h2 id="faq">Questions</h2>
          <div>{page.faqs.map((faq) => <details key={faq.question}><summary>{faq.question}</summary><p>{faq.answer}</p></details>)}</div>
        </section>
      </main>
      <footer className={styles.footer}>
        <nav aria-label="All tools">{[HOME, ...TOOLS].map((tool) => <Link key={tool.path} href={tool.path}>{NAMES[tool.path]}</Link>)}</nav>
        <p>Next planned tool: a karaoke maker that separates the voice from the music.</p>
        <p>© 2026 RangManch AI, made by <a href="https://techfilabs.com/">TechFi Labs</a></p>
      </footer>
    </div>
  );
}
