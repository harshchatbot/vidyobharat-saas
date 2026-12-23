import Image from 'next/image';
import Link from 'next/link';

import { getSiteUrl } from '@/lib/seo';
import { HOME, TOOLS, type StudioContent } from './content';
import { Enhancer } from './Enhancer';
import { Instrument, SolidInstrument } from './Instruments';
import { MotionRoot, Room, StandUp, Tilt } from './Motion';
import { PluckString } from './PluckString';
import styles from './studio.module.css';

const NAMES: Record<string, string> = {
  '/': 'Music studio', '/vocal-enhancer': 'Voice', '/instrument-enhancer': 'Music', '/mix-vocals-with-music': 'Voice + karaoke', '/change-song-scale': 'Scale',
};

/** One wave repeated across double the width, so it can slide by half and loop without a seam. */
const WAVE = `M0 100 ${Array.from({ length: 8 }, () => 'q75 -80 150 0 t150 0').join(' ')} V200 H0 Z`;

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
    <MotionRoot>
    <div className={styles.page}>
      <Room />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData(page)).replace(/</g, '\\u003c') }} />
      <header className={styles.header}>
        <div>
          <Link href="/" className={styles.brand}><Image src="/brand/logo-mark-light.svg" alt="" width={42} height={42} priority /> <span>RangManch <b>AI</b></span></Link>
          <nav aria-label="Tools">
            {TOOLS.map((tool) => <Link key={tool.path} href={tool.path} aria-current={tool.path === page.path ? 'page' : undefined}>{NAMES[tool.path]}</Link>)}
          </nav>
        </div>
        <PluckString />
      </header>
      <main>
        <div className={styles.hero}>
          <div className={styles.waves} aria-hidden="true">
            {[0, 1, 2].map((layer) => <svg key={layer} viewBox="0 0 2400 200" preserveAspectRatio="none"><path d={WAVE} /></svg>)}
            {(['tabla', 'mic', 'sitar', 'piano', 'guitar'] as const).map((name) => <span key={name} className={styles.surfer}><Instrument name={name} /></span>)}
          </div>
          <div>
            <h1>{page.heading[0]} <em>{page.heading[1]}</em></h1>
            <p>{page.intro}</p>
          </div>
          <Tilt className={styles.art}>
            <div className={styles.photo} aria-hidden="true">
              <Image src="/studio-mic.jpg" alt="" width={1792} height={1024} sizes="(max-width: 860px) 1px, 360px" priority />
              <span>Your voice deserves a studio.</span>
            </div>
            <span className={styles.sticker} aria-hidden="true">Make some noise!</span>
          </Tilt>
        </div>
        <Enhancer key={page.path} initialKind={page.kind} />
        <section className={styles.fixes} aria-labelledby="fixes">
          <h2 id="fixes">{page.kind === 'scale' ? 'Why change the scale' : 'What it fixes'}</h2>
          <ul>{page.fixes.map((fix, index) => <li key={fix.name}><StandUp index={index}><h3>{fix.name}</h3><p>{fix.detail}</p></StandUp></li>)}</ul>
        </section>
        <section className={styles.faq} aria-labelledby="faq">
          <h2 id="faq">Questions</h2>
          <div>{page.faqs.map((faq) => <details key={faq.question}><summary>{faq.question}</summary><p>{faq.answer}</p></details>)}</div>
          <SolidInstrument name="record" className={styles.beside} />
        </section>
      </main>
      <footer className={styles.footer}>
        <nav aria-label="All tools">{[HOME, ...TOOLS].map((tool) => <Link key={tool.path} href={tool.path}>{NAMES[tool.path]}</Link>)}</nav>
        <p>Next planned tool: a karaoke maker that separates the voice from the music.</p>
        <p>© 2026 RangManch AI, made by <a href="https://techfilabs.com/">TechFi Labs</a></p>
      </footer>
    </div>
    </MotionRoot>
  );
}
