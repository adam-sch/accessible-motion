import {
  CountUp,
  DrawPath,
  InteractiveDiagram,
  LogoMarquee,
  ParallaxMedia,
  PinnedSteps,
  Reveal,
  SplitHeadline,
  Stagger,
} from 'accessible-motion';

import { asset } from './asset';
import { Connectors, FEATURES, REGIONS, SAMPLE_COMPANIES, SampleLogo, STEPS } from './content';
import { StatusLight } from './status-light';

// A Server Component: the page is rendered to static HTML at build time, and
// each animation component hydrates on its own.
export default function Home() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        <a className="brand" href="#main">
          Acme Cloud
        </a>
        <nav aria-label="Main">
          <ul>
            <li>
              <a href="#features-title">Features</a>
            </li>
            <li>
              <a href="#how-title">How it works</a>
            </li>
            <li>
              <a href="#architecture-title">Security</a>
            </li>
            <li>
              <a className="button button--small" href="#get-started">
                Start a trial
              </a>
            </li>
          </ul>
        </nav>
      </header>

      <main id="main">
        {/* The hero is on screen at load, so it stays as server-rendered: no flash. */}
        <section className="hero" aria-labelledby="hero-title">
          <div className="container">
            <SplitHeadline as="h1" id="hero-title">
              Internal tools without the ticket queue
            </SplitHeadline>
            <Reveal>
              <p className="lede">
                Acme Cloud gives operations teams a place to build the forms, dashboards and
                approval flows they need, on infrastructure your engineers already trust.
              </p>
              <p className="actions">
                <a className="button" href="#get-started">
                  Start a free trial
                </a>
                <a className="button button--quiet" href="#how-title">
                  See how it works
                </a>
              </p>
            </Reveal>
          </div>
        </section>

        <section className="customers" aria-labelledby="customers-title">
          <div className="container">
            <h2 id="customers-title" className="eyebrow">
              Teams building on Acme Cloud
            </h2>
            <LogoMarquee label="Teams building on Acme Cloud" className="logos">
              {SAMPLE_COMPANIES.map((name) => (
                <SampleLogo key={name} name={name} />
              ))}
            </LogoMarquee>
          </div>
        </section>

        <section className="features" aria-labelledby="features-title">
          <div className="container">
            <SplitHeadline id="features-title">Everything a platform team asks for</SplitHeadline>
            <Stagger as="ul" className="feature-grid">
              {FEATURES.map((feature) => (
                <li key={feature.title} className="card">
                  <h3>{feature.title}</h3>
                  <p>{feature.body}</p>
                </li>
              ))}
            </Stagger>
          </div>
        </section>

        <section className="scenery" aria-label="Scenery">
          <ParallaxMedia aspectRatio="21 / 9" className="scenery-media">
            <img
              src={asset('/images/hills.svg')}
              alt="Illustrated green hills under an orange sun"
            />
          </ParallaxMedia>
        </section>

        <section className="how" aria-labelledby="how-title">
          <div className="container">
            <SplitHeadline id="how-title">From spreadsheet to app in three steps</SplitHeadline>
            <PinnedSteps steps={STEPS} className="steps" />
          </div>
        </section>

        <section className="stats" aria-labelledby="stats-title">
          <div className="container">
            <h2 id="stats-title">By the numbers</h2>
            <dl className="stat-grid">
              <div className="stat">
                <dt>Teams onboarded</dt>
                <dd>
                  <CountUp value={1200} suffix="+" />
                </dd>
              </div>
              <div className="stat">
                <dt>Median setup time</dt>
                <dd>
                  <CountUp value={14} suffix=" min" />
                </dd>
              </div>
              <div className="stat">
                <dt>Uptime last quarter</dt>
                <dd>
                  <CountUp value={99.95} from={90} suffix="%" />
                </dd>
              </div>
            </dl>
            <div className="growth">
              <h3 id="growth-title">Weekly active builders</h3>
              <DrawPath
                className="growth-chart"
                viewBox="0 0 400 200"
                title="Weekly active builders, January to June"
                description="Weekly active builders rise steadily from about 20 in January to about 60 in June."
              >
                <path className="growth-axis" d="M40 10 V170 H390" />
                <path
                  className="growth-line"
                  d="M40 150 L110 140 L180 120 L250 90 L320 60 L390 30"
                />
              </DrawPath>
            </div>
          </div>
        </section>

        <section className="architecture" aria-labelledby="architecture-title">
          <div className="container">
            <SplitHeadline id="architecture-title">Where your data goes</SplitHeadline>
            <p>Hover over a step, or move through them with Tab, to see what it does.</p>
            <InteractiveDiagram
              className="diagram"
              title="How a form submission travels through Acme Cloud"
              viewBox="0 0 760 160"
              regions={REGIONS}
            >
              <Connectors />
            </InteractiveDiagram>
          </div>
        </section>

        <section className="status" aria-labelledby="status-title">
          <div className="container status-grid">
            <div>
              <SplitHeadline id="status-title">Status at a glance</SplitHeadline>
              <Reveal>
                <p>
                  Every app’s card shows a light while its latest deploy is running, and the audit
                  log records who started it.
                </p>
              </Reveal>
            </div>
            <StatusLight />
          </div>
        </section>

        <section className="cta" id="get-started" aria-labelledby="cta-title">
          <div className="container">
            <Reveal direction="none">
              <h2 id="cta-title">Try it with your team</h2>
              <p>Fourteen days, no card required.</p>
              <a className="button" href="#hero-title">
                Start a free trial
              </a>
            </Reveal>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container">
          <p>
            Acme Cloud is a fictional company. The names, logos and figures on this page are sample
            content for a demonstration of{' '}
            <a href="https://github.com/adam-sch/accessible-motion">accessible-motion</a>.
          </p>
        </div>
      </footer>
    </>
  );
}
