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
import { LottiePlayer } from 'accessible-motion/lottie';
import { useEffect } from 'react';

import { SAMPLE_ANIMATION, SAMPLE_POSTER } from '../../test/sample-animation';
import { SAMPLE_REGIONS, SAMPLE_VIEWBOX, SampleConnectors } from '../../test/sample-diagram';
import { SAMPLE_COMPANIES, SampleLogo } from '../../test/sample-logos';
import { SAMPLE_IMAGE, SAMPLE_IMAGE_ALT } from '../../test/sample-media';
import { SAMPLE_STEPS } from '../../test/sample-steps';

// Sample content for a fictional company. None of these names, figures or
// quotes describe a real product.
const features = [
  {
    title: 'Deploy previews',
    body: 'Every pull request gets its own URL, so reviewers can click through a change before it merges.',
  },
  {
    title: 'Role-based access',
    body: 'Give contractors access to one project and nothing else, and revoke it in one place.',
  },
  {
    title: 'Audit log',
    body: 'See who changed what and when, exported as CSV or streamed to your log pipeline.',
  },
  {
    title: 'Regional hosting',
    body: 'Choose where data lives, per workspace, to keep customer records in their home region.',
  },
  {
    title: 'Single sign-on',
    body: 'Connect your identity provider with SAML or OIDC and keep one source of truth for accounts.',
  },
  {
    title: 'Usage alerts',
    body: 'Get a message before a workspace reaches its limits, not after something stops working.',
  },
];

export function App() {
  useEffect(() => {
    // Child layout effects (where animations are set up) run before this
    // effect, so the tests can wait on this flag.
    document.documentElement.dataset.hydrated = 'true';
  }, []);

  return (
    <>
      <header className="site-header">
        <span className="logo">Acme Cloud</span>
        <span className="sample-note">Sample page for a fictional company</span>
      </header>

      <main>
        <section className="hero" aria-labelledby="hero-title">
          {/* On screen at load, so it is left as server-rendered: no flash. */}
          <Reveal data-testid="hero">
            <h1 id="hero-title">Internal tools without the ticket queue</h1>
            <p className="lede">
              Acme Cloud gives operations teams a place to build the forms, dashboards and approval
              flows they need, on infrastructure your engineers already trust.
            </p>
            <a className="button" href="#get-started">
              Start a free trial
            </a>
          </Reveal>
        </section>

        <section className="customers" aria-labelledby="customers-title">
          <h2 id="customers-title">Teams building on Acme Cloud</h2>
          <p className="sample-note">Placeholder logos, not real companies.</p>
          <LogoMarquee label="Teams building on Acme Cloud" data-testid="logos">
            {SAMPLE_COMPANIES.map((name) => (
              <SampleLogo key={name} name={name} />
            ))}
          </LogoMarquee>
        </section>

        <section className="features" aria-labelledby="features-title">
          <h2 id="features-title">Everything a platform team asks for</h2>
          <Stagger as="ul" className="feature-grid" data-testid="features">
            {features.map((feature) => (
              <li key={feature.title} className="card">
                <h3>{feature.title}</h3>
                <p>{feature.body}</p>
              </li>
            ))}
          </Stagger>
        </section>

        <section className="stats band" aria-labelledby="stats-title">
          <h2 id="stats-title">By the numbers</h2>
          <p className="sample-note">Sample figures for a fictional company.</p>
          <dl className="stat-grid" data-testid="stats">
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
        </section>

        <section className="scenery" aria-label="Scenery">
          <ParallaxMedia data-testid="parallax" aspectRatio="21 / 9">
            <img src={SAMPLE_IMAGE} alt={SAMPLE_IMAGE_ALT} />
          </ParallaxMedia>
        </section>

        <section className="growth" aria-labelledby="growth-title">
          <h2 id="growth-title">Usage grows with the team</h2>
          <p className="sample-note">Sample data for a fictional company.</p>
          <DrawPath
            data-testid="growth-chart"
            className="growth-chart"
            viewBox="0 0 400 200"
            title="Weekly active builders, sample data"
            description="Weekly active builders rise steadily from about 20 in January to about 60 in June."
          >
            <path className="growth-axis" d="M40 10 V170 H390" />
            <path className="growth-line" d="M40 150 L110 140 L180 120 L250 90 L320 60 L390 30" />
          </DrawPath>
        </section>

        <section className="how" aria-labelledby="how-title">
          <h2 id="how-title">From spreadsheet to app in three steps</h2>
          <PinnedSteps data-testid="steps" steps={SAMPLE_STEPS} />
        </section>

        <section className="architecture" aria-labelledby="architecture-title">
          <h2 id="architecture-title">Where your data goes</h2>
          <InteractiveDiagram
            data-testid="diagram"
            className="diagram"
            title="How a form submission travels, sample architecture"
            viewBox={SAMPLE_VIEWBOX}
            regions={SAMPLE_REGIONS}
          >
            <SampleConnectors />
          </InteractiveDiagram>
        </section>

        <section className="status" aria-labelledby="status-title">
          <h2 id="status-title">Status at a glance</h2>
          <p>A light on every app's card shows whether its last deploy is still running.</p>
          <LottiePlayer
            data-testid="lottie"
            className="lottie"
            data={SAMPLE_ANIMATION}
            alt="An orange status light rising and falling while a deploy runs"
            poster={<img src={SAMPLE_POSTER} alt="" />}
          />
        </section>

        <section className="story" aria-labelledby="story-title">
          <SplitHeadline id="story-title" data-testid="story-title">
            Built for the second year, not just the first week
          </SplitHeadline>
          <Reveal>
            <p>
              Tools that start as a spreadsheet tend to end up running a business process. Acme
              Cloud keeps versions of every form and workflow, so changing one never breaks the
              requests already in flight.
            </p>
          </Reveal>
        </section>

        <section className="cta" id="get-started" aria-labelledby="cta-title">
          <Reveal direction="none">
            <h2 id="cta-title">Try it with your team</h2>
            <p>Fourteen days, no card required.</p>
            <a className="button" href="#hero-title">
              Start a free trial
            </a>
          </Reveal>
        </section>
      </main>

      <footer className="site-footer">
        <p>Acme Cloud is a fictional company used for demonstration.</p>
      </footer>
    </>
  );
}
