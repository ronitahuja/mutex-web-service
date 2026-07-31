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
    title: 'Real codebase challenges',
    description:
      'Turn an owned project archive into a focused assessment with a README, tests, timing, and a prepared Docker runtime.',
    className: 'landing-next-card--wide',
  },
  {
    icon: Layers3,
    title: 'Ready before invite',
    description:
      'Candidate access stays locked until project indexing and the final saved runtime are actually ready.',
  },
  {
    icon: Terminal,
    title: 'A complete browser workspace',
    description:
      'Candidates work across files, editor, terminal, preview, README, and test results without leaving the challenge.',
  },
  {
    icon: Sparkles,
    title: 'AI on your terms',
    description:
      'Choose the model, token allowances, system guardrails, and approved tools available during each challenge.',
    className: 'landing-next-card--wide',
  },
  {
    icon: BarChart3,
    title: 'AI-use analytics',
    description:
      'Review how deliberately candidates use AI, validate its suggestions, manage their allowance, and convert assistance into tested results.',
  },
  {
    icon: Monitor,
    title: 'Live and recorded review',
    description:
      'Follow an active screen session, continue the conversation, or review the completed recording from the candidate row.',
  },
  {
    icon: ShieldCheck,
    title: 'Tenant-aware controls',
    description:
      'Organization branding, role boundaries, challenge ownership, and candidate invitation scope stay server-controlled.',
  },
];

const workflowSteps = [
  {
    number: '01',
    title: 'Create the challenge',
    description:
      'Start with a server-saved draft, add the brief and tests, then upload the codebase candidates should actually work in.',
  },
  {
    number: '02',
    title: 'Prepare it once',
    description:
      'Mutex builds project context in the background. Final Save publishes the versioned runtime used by every candidate.',
  },
  {
    number: '03',
    title: 'Invite candidates',
    description:
      'Add candidate emails individually. Each person receives a private link that resolves their identity and sends an OTP only after Start test.',
  },
  {
    number: '04',
    title: 'Review the evidence',
    description:
      'See completion, tests, live screen, recording, chat, approvals, and AI-use signals together—not just a final answer.',
  },
];

const trustItems = [
  {
    icon: KeyRound,
    title: 'Invitation-scoped entry',
    description:
      'Opaque links resolve candidate identity on the server. Candidates never type an email or choose a challenge at entry.',
  },
  {
    icon: LockKeyhole,
    title: 'Backend-enforced access',
    description:
      'Role, tenant, ownership, candidate access, session state, and deadline checks remain authoritative beyond the UI.',
  },
  {
    icon: Container,
    title: 'Candidate-specific runtime',
    description:
      'Each active attempt receives its own deadline-bound workspace from the challenge’s published image mapping.',
  },
  {
    icon: ShieldCheck,
    title: 'Deliberate secret handling',
    description:
      'Provider credentials and challenge environment configuration are encrypted at rest and omitted from candidate APIs.',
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
        message: 'Thanks—your message has been sent. We will get back to you soon.',
      });
    } catch (error) {
      setContactStatus({
        type: 'error',
        message: getApiErrorMessage(
          error,
          'Your message could not be sent. Please try again.',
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
            <span>mutex</span>
          </a>

          <nav className="landing-next-nav-links" aria-label="Primary navigation">
            <a href="#platform">Platform</a>
            <a href="#experience">Experience</a>
            <a href="#trust">Trust</a>
            <a href="#contact">Contact</a>
          </nav>

          <div className="landing-next-nav-actions">
            <a
              className="landing-next-button landing-next-button--compact"
              href={DEMO_VIDEO_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className="landing-next-demo-label landing-next-demo-label--full">
                See how it works
              </span>
              <span className="landing-next-demo-label landing-next-demo-label--short">
                See demo
              </span>
              <PlayCircle size={17} aria-hidden="true" />
            </a>
          </div>
        </div>
      </header>

      <main id="main-content">
        <section className="landing-next-hero" aria-labelledby="landing-title">
          <div className="landing-next-hero-copy">
            <div className="landing-next-eyebrow">
              <span aria-hidden="true" />
              AI-era technical assessments
            </div>
            <h1 id="landing-title">
              In the AI era, judge
              <span> how well people think with AI.</span>
            </h1>
            <p>
              Measure how candidates frame hard problems, use AI deliberately,
              validate its output, and turn assistance into correct,
              production-minded solutions.
            </p>

            <div className="landing-next-hero-actions">
              <a
                className="landing-next-button"
                href={DEMO_VIDEO_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                Watch the product demo
                <PlayCircle size={19} aria-hidden="true" />
              </a>
              <a className="landing-next-button landing-next-button--outlined" href="#platform">
                Explore the platform
              </a>
            </div>

            <div className="landing-next-hero-proof" aria-label="Platform highlights">
              <span><CheckCircle2 size={17} aria-hidden="true" /> Real codebases</span>
              <span><CheckCircle2 size={17} aria-hidden="true" /> Prepared runtimes</span>
              <span><CheckCircle2 size={17} aria-hidden="true" /> AI-use evidence</span>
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
                  checkout-service / candidate-workspace
                </div>
                <div className="landing-next-live-pill">
                  <span aria-hidden="true" />
                  Session active
                </div>
              </div>

              <div className="landing-next-ide-body">
                <aside className="landing-next-file-tree" aria-label="Example project files">
                  <strong>EXPLORER</strong>
                  <div><Braces size={14} aria-hidden="true" /> src</div>
                  <div className="is-active"><FileCode2 size={14} aria-hidden="true" /> checkout.ts</div>
                  <div><FileCode2 size={14} aria-hidden="true" /> pricing.ts</div>
                  <div><FileCode2 size={14} aria-hidden="true" /> checkout.test.ts</div>
                  <div><FileCode2 size={14} aria-hidden="true" /> README.md</div>
                </aside>

                <div className="landing-next-editor">
                  <div className="landing-next-tab">
                    <FileCode2 size={14} aria-hidden="true" />
                    checkout.ts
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
                      <span>TERMINAL</span>
                      <span>TEST RESULTS</span>
                    </div>
                    <div className="landing-next-terminal-line">
                      <span>$</span> npm test -- checkout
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
                    I found the failing path in <code>checkout.ts</code>. Want a hint or a test-first plan?
                  </div>
                  <div className="landing-next-review-meta">
                    <Clock3 size={14} aria-hidden="true" />
                    Budget and tools set by recruiter
                  </div>
                  <div className="landing-next-composer" aria-hidden="true">
                    Ask about this challenge
                    <ArrowRight size={15} />
                  </div>
                </aside>
              </div>
            </div>

            <div className="landing-next-floating-card landing-next-floating-card--runtime">
              <Container size={18} aria-hidden="true" />
              <span>
                <small>Runtime</small>
                Prepared before invite
              </span>
              <CheckCircle2 size={17} aria-hidden="true" />
            </div>

            <div className="landing-next-floating-card landing-next-floating-card--evidence">
              <BarChart3 size={18} aria-hidden="true" />
              <span>
                <small>AI-use signal</small>
                Ask → verify → solve
              </span>
            </div>
          </div>
        </section>

        <section className="landing-next-signal-strip" aria-label="Mutex platform capabilities">
          <div>
            <span>Real codebase</span>
            <span>Background indexing</span>
            <span>Versioned runtime</span>
            <span>Private invite + OTP</span>
            <span>Live review</span>
            <span>AI-use analytics</span>
          </div>
        </section>

        <section className="landing-next-section" id="platform" aria-labelledby="platform-title">
          <div className="landing-next-section-heading">
            <div>
              <span className="landing-next-kicker">One assessment workspace</span>
              <h2 id="platform-title">From codebase to defensible hiring signal.</h2>
            </div>
            <p>
              Mutex keeps challenge authoring, candidate execution, AI policy,
              live evidence, and review in one focused workflow.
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
            <span className="landing-next-kicker">A deliberate workflow</span>
            <h2 id="workflow-title">Prepare once. Evaluate every candidate in context.</h2>
            <p>
              Runtime construction does not wait for the candidate. Invitation
              controls unlock only when the challenge is ready to run.
            </p>
            <a
              className="landing-next-inline-link"
              href={DEMO_VIDEO_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              Watch the workflow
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
              <span className="landing-next-kicker">Two focused experiences</span>
              <h2 id="experience-title">Clear for candidates. Complete for hiring teams.</h2>
            </div>
          </div>

          <div className="landing-next-role-grid">
            <article className="landing-next-role landing-next-role--candidate">
              <div className="landing-next-role-label">
                <Terminal size={18} aria-hidden="true" />
                Candidate workspace
              </div>
              <h3>Everything needed to solve the challenge—nothing to configure.</h3>
              <p>
                Candidates open their private link, choose Start test, verify
                the OTP, share the required screen once, and enter a timed
                workspace prepared for that challenge.
              </p>
              <ul>
                <li><CheckCircle2 size={18} aria-hidden="true" /> Files, terminal, preview, README, and tests</li>
                <li><CheckCircle2 size={18} aria-hidden="true" /> Project-aware AI in the selected mode</li>
                <li><CheckCircle2 size={18} aria-hidden="true" /> One deadline derived from the server session</li>
              </ul>
              <div className="landing-next-role-note">
                <KeyRound size={18} aria-hidden="true" />
                Candidate access starts from the invitation in their email.
              </div>
            </article>

            <article className="landing-next-role landing-next-role--recruiter">
              <div className="landing-next-role-label">
                <Users size={18} aria-hidden="true" />
                Hiring-team workspace
              </div>
              <h3>Author, invite, monitor, and review without stitching tools together.</h3>
              <p>
                Build a repeatable challenge, invite candidates, observe active
                work, and review the full evidence behind each outcome.
              </p>
              <ul>
                <li><CheckCircle2 size={18} aria-hidden="true" /> Persistent drafts and readiness-aware final save</li>
                <li><CheckCircle2 size={18} aria-hidden="true" /> Candidate status, live screen, recording, and chat</li>
                <li><CheckCircle2 size={18} aria-hidden="true" /> AI-use analytics, approvals, and policy controls</li>
              </ul>
              <div className="landing-next-role-insight">
                <BarChart3 size={20} aria-hidden="true" />
                <div>
                  <strong>Evaluate AI judgment, not AI avoidance.</strong>
                  <span>See whether assistance made the solution faster, safer, and more correct.</span>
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
            <span className="landing-next-kicker">Security and privacy by boundary</span>
            <h2 id="trust-title">Access is enforced where the data lives.</h2>
            <p>
              Mutex does not rely on hidden buttons for protection. Sensitive
              actions are checked against current identity, tenant, challenge
              owner, invitation, session status, and deadline.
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
            Runtime environment values are process-visible inside their
            candidate container, so assessment-scoped credentials should still
            be short-lived and least-privileged.
          </p>
        </section>

        <section className="landing-next-cta" aria-labelledby="cta-title">
          <div>
            <span className="landing-next-kicker">Hiring signal for the AI era</span>
            <h2 id="cta-title">Make the interview feel like the job.</h2>
            <p>
              See the complete workflow in the product demo or contact us to
              discuss access for your hiring team.
            </p>
          </div>
          <div className="landing-next-cta-actions">
            <a className="landing-next-button landing-next-button--light" href="#contact">
              Contact us
              <Mail size={18} aria-hidden="true" />
            </a>
            <a
              className="landing-next-cta-secondary"
              href={DEMO_VIDEO_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              Watch demo
              <ExternalLink size={15} aria-hidden="true" />
            </a>
          </div>
        </section>

        <section className="landing-next-contact" id="contact" aria-labelledby="contact-title">
          <div className="landing-next-contact-copy">
            <span className="landing-next-kicker">Contact us</span>
            <h2 id="contact-title">Build a more realistic technical interview.</h2>
            <p>
              Tell us about your hiring workflow, team, or access question. We
              will reply to the email address you provide.
            </p>
            <div className="landing-next-contact-note">
              <Mail size={20} aria-hidden="true" />
              <span>
                <strong>Need an account?</strong>
                Use this form and we will help you find the right access path.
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
              {contactSubmitting ? 'Sending…' : 'Send message'}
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
              <span>mutex</span>
            </Link>
            <p>
              Real-world technical interviews with prepared runtimes,
              controlled AI, and reviewable evidence.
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
            <h3>Platform</h3>
            <a href="#platform">Capabilities</a>
            <a href="#experience">Candidate experience</a>
            <a href="#trust">Security model</a>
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
            <a href="#platform">Real codebases</a>
            <a href="#platform">AI policy controls</a>
            <a href="#experience">AI-use analytics</a>
            <a href="#experience">Live and recorded review</a>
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
            <span>Candidate access is invitation-only</span>
          </div>
        </div>

        <div className="landing-next-footer-bottom">
          <p>© {new Date().getFullYear()} Mutex. All rights reserved.</p>
          <p>Measure how people solve—not what they memorize.</p>
        </div>
      </footer>
    </div>
  );
};
