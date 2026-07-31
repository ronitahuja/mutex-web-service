import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Braces,
  CheckCircle2,
  Clock3,
  Code2,
  Container,
  ExternalLink,
  FileCode2,
  GitBranch,
  KeyRound,
  Layers3,
  LockKeyhole,
  Mail,
  Monitor,
  PlayCircle,
  Send,
  ShieldCheck,
  Sparkles,
  Terminal,
  Users,
} from 'lucide-react';
import { BrandLogo } from '../../components/BrandLogo';
import { DEMO_VIDEO_URL, SOCIAL_LINKS } from '../../services/publicConfig';
import {
  publicService,
  type PublicContactRequest,
} from '../../services/publicService';
import { getApiErrorMessage } from '../../utils/apiError';

const platformFeatures = [
  {
    icon: Code2,
    title: 'See how candidates really work',
    description:
      'Replace generic coding quizzes with practical challenges that reveal how candidates think, adapt, and deliver.',
    className: 'landing-next-card--wide',
  },
  {
    icon: Layers3,
    title: 'Ready when candidates are',
    description:
      'Set up each challenge once, then invite with confidence knowing every candidate gets the same ready-to-use experience.',
  },
  {
    icon: Terminal,
    title: 'Everything in one place',
    description:
      'Candidates can understand the task, do the work, check progress, and use approved AI support without switching between tools.',
  },
  {
    icon: Sparkles,
    title: 'AI on your terms',
    description:
      'Give candidates AI access that matches your hiring policy, with clear boundaries for every challenge.',
    className: 'landing-next-card--wide',
  },
  {
    icon: BarChart3,
    title: 'See judgment, not just answers',
    description:
      'Understand how candidates question, verify, and improve AI suggestions—not simply whether they reached the answer.',
  },
  {
    icon: Monitor,
    title: 'Review the whole journey',
    description:
      'Bring progress, conversations, results, and recordings together when it is time to compare and decide.',
  },
  {
    icon: ShieldCheck,
    title: 'Your brand. Your hiring process.',
    description:
      'Give candidates a professional, branded experience while keeping access and decisions in the right hands.',
  },
];

const workflowSteps = [
  {
    number: '01',
    title: 'Create a realistic challenge',
    description:
      'Turn a real problem from your team into a clear, repeatable assessment.',
  },
  {
    number: '02',
    title: 'Let Mutex prepare everything',
    description:
      'Save once and Mutex gets the assessment ready, giving every candidate a consistent starting point.',
  },
  {
    number: '03',
    title: 'Invite candidates',
    description:
      'Send a private invitation. Each candidate confirms their identity and begins when they are ready.',
  },
  {
    number: '04',
    title: 'Choose with confidence',
    description:
      'Compare results, completion time, AI usage, conversations, and recordings from one place.',
  },
];

const trustItems = [
  {
    icon: KeyRound,
    title: 'Private candidate invitations',
    description:
      'Every candidate enters through a private invitation linked to the right assessment.',
  },
  {
    icon: LockKeyhole,
    title: 'The right access for each person',
    description:
      'Hiring teams and candidates only see the information and actions intended for them.',
  },
  {
    icon: Container,
    title: 'A fair space for every attempt',
    description:
      'Each candidate gets their own focused assessment space and the same clear deadline.',
  },
  {
    icon: ShieldCheck,
    title: 'Protected company information',
    description:
      'Sensitive account and challenge details stay protected and away from candidates.',
  },
];

const initialContactForm: PublicContactRequest = {
  name: '',
  email: '',
  company: '',
  message: '',
  website: '',
};

export const LandingPage: React.FC = () => {
  const [contactForm, setContactForm] = useState(initialContactForm);
  const [contactStatus, setContactStatus] = useState<{
    type: 'idle' | 'success' | 'error';
    message: string;
  }>({ type: 'idle', message: '' });
  const [contactSubmitting, setContactSubmitting] = useState(false);

  const updateContactField = (
    field: keyof PublicContactRequest,
    value: string,
  ) => {
    setContactForm(current => ({ ...current, [field]: value }));
    if (contactStatus.type !== 'idle') {
      setContactStatus({ type: 'idle', message: '' });
    }
  };

  const submitContact = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setContactSubmitting(true);
    setContactStatus({ type: 'idle', message: '' });

    try {
      await publicService.submitContact(contactForm);
      setContactForm(initialContactForm);
      setContactStatus({
        type: 'success',
        message:
          'Thanks—your request is in. We’ll contact you soon to learn about your hiring workflow.',
      });
    } catch (error) {
      setContactStatus({
        type: 'error',
        message: getApiErrorMessage(
          error,
          'We couldn’t send your request. Please try again.',
        ),
      });
    } finally {
      setContactSubmitting(false);
    }
  };

  return (
    <div className="landing-next">
      <a className="landing-next-skip" href="#main-content">
        Skip to main content
      </a>

      <header className="landing-next-header">
        <div className="landing-next-nav">
          <a className="landing-next-brand" href="/" aria-label="Mutex home">
            <span className="landing-brand-mark">
              <BrandLogo />
            </span>
            <span>Mutex</span>
          </a>

          <nav className="landing-next-nav-links" aria-label="Primary navigation">
            <a href="#platform">Why Mutex</a>
            <a href="#experience">How it works</a>
            <a href="#trust">Security</a>
            <a href="#contact">Contact</a>
          </nav>

          <div className="landing-next-nav-actions">
            <a
              className="landing-next-button landing-next-button--compact"
              href="#contact"
            >
              <span className="landing-next-demo-label landing-next-demo-label--full">
                Book a product walkthrough
              </span>
              <span className="landing-next-demo-label landing-next-demo-label--short">
                Talk to us
              </span>
              <ArrowRight size={17} aria-hidden="true" />
            </a>
          </div>
        </div>
      </header>

      <main id="main-content">
        <section className="landing-next-hero" aria-labelledby="landing-title">
          <div className="landing-next-hero-copy">
            <div className="landing-next-eyebrow">
              <span aria-hidden="true" />
              Confident engineering hiring
            </div>
            <h1 id="landing-title">
              Stop guessing who can do the job.
              <span> See the proof before you hire.</span>
            </h1>
            <p>
              Mutex shows how candidates solve realistic problems, work with
              AI, and improve their solution—so your team can decide faster
              without taking more time from your engineers.
            </p>

            <div className="landing-next-hero-actions">
              <a
                className="landing-next-button"
                href={DEMO_VIDEO_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                Watch the product tour
                <PlayCircle size={18} aria-hidden="true" />
              </a>
            </div>

            <div className="landing-next-hero-proof" aria-label="Platform highlights">
              <span><CheckCircle2 size={17} aria-hidden="true" /> Real work, not trivia</span>
              <span><CheckCircle2 size={17} aria-hidden="true" /> Less interview busywork</span>
              <span><CheckCircle2 size={17} aria-hidden="true" /> Evidence your team can review</span>
            </div>
          </div>

          <div className="landing-next-product" aria-label="Mutex candidate workspace preview">
            <div className="landing-next-product-glow" aria-hidden="true" />
            <div className="landing-next-ide">
              <div className="landing-next-ide-topbar">
                <div className="landing-next-window-dots" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </div>
                <div className="landing-next-ide-title">
                  <GitBranch size={14} aria-hidden="true" />
                  Checkout challenge
                </div>
                <div className="landing-next-live-pill">
                  <span aria-hidden="true" />
                  Assessment in progress
                </div>
              </div>

              <div className="landing-next-ide-body">
                <aside className="landing-next-file-tree" aria-label="Example project files">
                  <strong>CHALLENGE</strong>
                  <div><Braces size={14} aria-hidden="true" /> Your work</div>
                  <div className="is-active"><FileCode2 size={14} aria-hidden="true" /> Checkout</div>
                  <div><FileCode2 size={14} aria-hidden="true" /> Pricing</div>
                  <div><FileCode2 size={14} aria-hidden="true" /> Checks</div>
                  <div><FileCode2 size={14} aria-hidden="true" /> Challenge brief</div>
                </aside>

                <div className="landing-next-editor">
                  <div className="landing-next-tab">
                    <FileCode2 size={14} aria-hidden="true" />
                    Checkout
                  </div>
                  <div className="landing-next-code" aria-hidden="true">
                    <ol>
                      <li><span className="code-purple">export async function</span> <span className="code-blue">applyDiscount</span>(cart, code) {'{'}</li>
                      <li>  <span className="code-purple">const</span> rule = <span className="code-purple">await</span> pricing.<span className="code-blue">findRule</span>(code);</li>
                      <li>  <span className="code-purple">if</span> (!rule || rule.expired) {'{'}</li>
                      <li>    <span className="code-purple">return</span> cart;</li>
                      <li>  {'}'}</li>
                      <li>  <span className="code-comment">// keep totals deterministic</span></li>
                      <li>  <span className="code-purple">return</span> recalculate(cart, rule);</li>
                      <li>{'}'}</li>
                    </ol>
                  </div>

                  <div className="landing-next-terminal">
                    <div className="landing-next-terminal-head">
                      <span>PROGRESS</span>
                      <span>RESULTS</span>
                    </div>
                    <div className="landing-next-terminal-line">
                      <span>→</span> Checking your solution…
                    </div>
                    <div className="landing-next-test-line">
                      <CheckCircle2 size={14} aria-hidden="true" />
                      discount rules
                      <span>passed</span>
                    </div>
                  </div>
                </div>

                <aside className="landing-next-review-panel">
                  <div className="landing-next-review-heading">
                    <Sparkles size={16} aria-hidden="true" />
                    AI assistant
                  </div>
                  <div className="landing-next-review-bubble">
                    I found where the result changes unexpectedly. Would you like a hint or a plan for checking it?
                  </div>
                  <div className="landing-next-review-meta">
                    <Clock3 size={14} aria-hidden="true" />
                    Guidance set by your hiring team
                  </div>
                  <div className="landing-next-composer" aria-hidden="true">
                    Ask for help with this challenge
                    <ArrowRight size={15} />
                  </div>
                </aside>
              </div>
            </div>

            <div className="landing-next-floating-card landing-next-floating-card--runtime">
              <Container size={18} aria-hidden="true" />
              <span>
                <small>Challenge</small>
                Ready before the invitation
              </span>
              <CheckCircle2 size={17} aria-hidden="true" />
            </div>

            <div className="landing-next-floating-card landing-next-floating-card--evidence">
              <BarChart3 size={18} aria-hidden="true" />
              <span>
                <small>Problem-solving insight</small>
                Ask → check → improve
              </span>
            </div>
          </div>
        </section>

        <section className="landing-next-signal-strip" aria-label="Mutex platform capabilities">
          <div>
            <span>Job-relevant challenges</span>
            <span>Prepared automatically</span>
            <span>Consistent candidate experience</span>
            <span>Private invitations</span>
            <span>Recorded review</span>
            <span>Clearer hiring decisions</span>
          </div>
        </section>

        <section className="landing-next-section" id="platform" aria-labelledby="platform-title">
          <div className="landing-next-section-heading">
            <div>
              <span className="landing-next-kicker">Everything your hiring team needs</span>
              <h2 id="platform-title">Generic tests show what candidates remember. Mutex shows how they work.</h2>
            </div>
            <p>
              Create the assessment, invite candidates, follow progress, and
              review every meaningful result without stitching together
              separate tools.
            </p>
          </div>

          <div className="landing-next-bento">
            {platformFeatures.map(({ icon: Icon, title, description, className }) => (
              <article className={`landing-next-card ${className ?? ''}`} key={title}>
                <span className="landing-next-card-icon">
                  <Icon size={21} aria-hidden="true" />
                </span>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="landing-next-section landing-next-workflow" aria-labelledby="workflow-title">
          <div className="landing-next-workflow-copy">
            <span className="landing-next-kicker">A smoother hiring workflow</span>
            <h2 id="workflow-title">Create once. Give every candidate a consistent experience.</h2>
            <p>
              Set up the challenge once, then invite with confidence. Every
              candidate gets a fair, job-relevant experience from the moment
              they begin.
            </p>
            <a
              className="landing-next-inline-link"
              href={DEMO_VIDEO_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              See the full workflow
              <ExternalLink size={17} aria-hidden="true" />
            </a>
          </div>

          <ol className="landing-next-steps">
            {workflowSteps.map(step => (
              <li key={step.number}>
                <span className="landing-next-step-number">{step.number}</span>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="landing-next-section" id="experience" aria-labelledby="experience-title">
          <div className="landing-next-section-heading landing-next-section-heading--center">
            <div>
              <span className="landing-next-kicker">Built for both sides</span>
              <h2 id="experience-title">Easy for candidates. Clear for hiring teams.</h2>
            </div>
          </div>

          <div className="landing-next-role-grid">
            <article className="landing-next-role landing-next-role--candidate">
              <div className="landing-next-role-label">
                <Terminal size={18} aria-hidden="true" />
                For candidates
              </div>
              <h3>Everything candidates need to do their best work, ready when they arrive.</h3>
              <p>
                Candidates open a private invitation, confirm their identity,
                share their screen once, and begin a focused assessment that
                is ready from the first click.
              </p>
              <ul>
                <li><CheckCircle2 size={18} aria-hidden="true" /> The brief, their work, progress, and results in one place</li>
                <li><CheckCircle2 size={18} aria-hidden="true" /> AI guidance that understands the challenge</li>
                <li><CheckCircle2 size={18} aria-hidden="true" /> One clear deadline for the entire assessment</li>
              </ul>
              <div className="landing-next-role-note">
                <KeyRound size={18} aria-hidden="true" />
                Every candidate starts from the private invitation sent to their email.
              </div>
            </article>

            <article className="landing-next-role landing-next-role--recruiter">
              <div className="landing-next-role-label">
                <Users size={18} aria-hidden="true" />
                For hiring teams
              </div>
              <h3>Run every assessment from one place—and give engineers their time back.</h3>
              <p>
                Create a reusable challenge, invite candidates, follow
                progress, and compare results without chasing updates across
                scattered tools.
              </p>
              <ul>
                <li><CheckCircle2 size={18} aria-hidden="true" /> Reusable challenges ready for every candidate</li>
                <li><CheckCircle2 size={18} aria-hidden="true" /> Progress, conversations, results, and recordings together</li>
                <li><CheckCircle2 size={18} aria-hidden="true" /> Clear insight into problem-solving and responsible AI use</li>
              </ul>
              <div className="landing-next-role-insight">
                <BarChart3 size={20} aria-hidden="true" />
                <div>
                  <strong>See judgment, not just the final answer.</strong>
                  <span>Understand how each candidate approached the work, checked suggestions, and improved the result.</span>
                </div>
              </div>
            </article>
          </div>
        </section>

        <section className="landing-next-trust" id="trust" aria-labelledby="trust-title">
          <div className="landing-next-trust-intro">
            <div className="landing-next-trust-icon">
              <ShieldCheck size={28} aria-hidden="true" />
            </div>
            <span className="landing-next-kicker">Built for trust</span>
            <h2 id="trust-title">Protect candidate privacy and your hiring process.</h2>
            <p>
              Every candidate interaction reflects your company. Mutex keeps
              invitations private, access controlled, and sensitive
              information protected from start to finish.
            </p>
          </div>

          <div className="landing-next-trust-grid">
            {trustItems.map(({ icon: Icon, title, description }) => (
              <article key={title}>
                <Icon size={21} aria-hidden="true" />
                <div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </div>
              </article>
            ))}
          </div>

          <p className="landing-next-trust-note">
            <LockKeyhole size={17} aria-hidden="true" />
            Candidates see only what they need, while your company’s sensitive
            information stays protected.
          </p>
        </section>

        <section className="landing-next-cta" aria-labelledby="cta-title">
          <div>
            <span className="landing-next-kicker">The cost of guessing</span>
            <h2 id="cta-title">The wrong evidence can cost you the right candidate.</h2>
            <p>
              A final answer can hide how someone reasoned, checked AI
              suggestions, or recovered from mistakes. Without that context,
              strong candidates are easier to overlook and uncertain decisions
              take longer.
            </p>
          </div>
          <div className="landing-next-cta-actions">
            <a className="landing-next-button landing-next-button--light" href="#contact">
              Contact us
              <Mail size={18} aria-hidden="true" />
            </a>
          </div>
        </section>

        <section className="landing-next-contact" id="contact" aria-labelledby="contact-title">
          <div className="landing-next-contact-copy">
            <span className="landing-next-kicker">See Mutex in your hiring workflow</span>
            <h2 id="contact-title">Make your next technical hire easier to trust.</h2>
            <p>
              Tell us what roles you hire for and where your current process
              slows down. We’ll show you how Mutex can bring each challenge,
              candidate experience, and hiring review into one place.
            </p>
            <div className="landing-next-contact-note">
              <Mail size={20} aria-hidden="true" />
              <span>
                <strong>Planning your next hiring round?</strong>
                Share your workflow and we’ll show you where Mutex can save
                time and remove guesswork.
              </span>
            </div>
          </div>

          <form className="landing-next-contact-form" onSubmit={submitContact}>
            <div className="landing-next-field-grid">
              <label>
                <span>
                  Name <b className="landing-next-required" aria-hidden="true">*</b>
                </span>
                <input
                  type="text"
                  name="name"
                  value={contactForm.name}
                  onChange={event => updateContactField('name', event.target.value)}
                  autoComplete="name"
                  maxLength={100}
                  aria-required="true"
                  required
                />
              </label>
              <label>
                <span>
                  Work email <b className="landing-next-required" aria-hidden="true">*</b>
                </span>
                <input
                  type="email"
                  name="email"
                  value={contactForm.email}
                  onChange={event => updateContactField('email', event.target.value)}
                  autoComplete="email"
                  maxLength={254}
                  aria-required="true"
                  required
                />
              </label>
            </div>

            <label>
              <span>
                Company <b className="landing-next-required" aria-hidden="true">*</b>
              </span>
              <input
                type="text"
                name="company"
                value={contactForm.company}
                onChange={event => updateContactField('company', event.target.value)}
                autoComplete="organization"
                maxLength={160}
                aria-required="true"
                required
              />
            </label>

            <label>
              <span>
                How can we help? <b className="landing-next-required" aria-hidden="true">*</b>
              </span>
              <textarea
                name="message"
                value={contactForm.message}
                onChange={event => updateContactField('message', event.target.value)}
                rows={6}
                maxLength={2000}
                aria-required="true"
                required
              />
              <small>{contactForm.message.length}/2000</small>
            </label>

            <label className="landing-next-honeypot" aria-hidden="true">
              <span>Website</span>
              <input
                type="text"
                value={contactForm.website}
                onChange={event => updateContactField('website', event.target.value)}
                tabIndex={-1}
                autoComplete="off"
              />
            </label>

            {contactStatus.type !== 'idle' && (
              <p
                className={`landing-next-form-status is-${contactStatus.type}`}
                role={contactStatus.type === 'error' ? 'alert' : 'status'}
              >
                {contactStatus.type === 'success' && (
                  <CheckCircle2 size={18} aria-hidden="true" />
                )}
                {contactStatus.message}
              </p>
            )}

            <button
              className="landing-next-button landing-next-contact-submit"
              type="submit"
              disabled={contactSubmitting}
            >
              {contactSubmitting ? 'Sending request…' : 'Request a walkthrough'}
              {!contactSubmitting && <Send size={18} aria-hidden="true" />}
            </button>
          </form>
        </section>
      </main>

      <footer className="landing-next-footer">
        <div className="landing-next-footer-grid">
          <div className="landing-next-footer-brand">
            <Link className="landing-next-brand" to="/" aria-label="Mutex home">
              <span className="landing-brand-mark landing-brand-mark--footer">
                <BrandLogo />
              </span>
              <span>Mutex</span>
            </Link>
            <p>
              Replace guesswork with clear evidence of how candidates think,
              solve, and work with AI.
            </p>
            <div className="landing-next-socials" aria-label="Mutex social links">
              {SOCIAL_LINKS.map(({ label, url }) => (
                <a
                  key={label}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Mutex on ${label}`}
                >
                  {label}
                  <ExternalLink size={13} aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h3>Why Mutex</h3>
            <a href="#platform">What your team gets</a>
            <a href="#experience">Candidate experience</a>
            <a href="#trust">Trust and privacy</a>
            <a
              href={DEMO_VIDEO_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              Product demo
            </a>
          </div>

          <div>
            <h3>Product</h3>
            <a href="#platform">Job-relevant challenges</a>
            <a href="#platform">AI guidance</a>
            <a href="#experience">Problem-solving insights</a>
            <a href="#experience">Recorded review</a>
          </div>

          <div>
            <h3>Company</h3>
            <a href="#contact">Contact us</a>
            <a href="#trust">Security and privacy</a>
            <a
              href={DEMO_VIDEO_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              See how it works
            </a>
            <span>Private candidate invitations</span>
          </div>
        </div>

        <div className="landing-next-footer-bottom">
          <p>© {new Date().getFullYear()} Mutex. All rights reserved.</p>
          <p>Hire for how people solve—not what they memorize.</p>
        </div>
      </footer>
    </div>
  );
};
