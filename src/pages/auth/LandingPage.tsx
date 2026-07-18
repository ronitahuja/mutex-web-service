import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Code2, Briefcase, Terminal, Users, ArrowRight, Zap, Shield, BarChart3 } from 'lucide-react';
import { BrandLogo } from '../../components/BrandLogo';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans text-gray-900">
      {/* Navbar */}
      <nav className="w-full bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between shadow-sm sticky top-0 z-50">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/')}>
          <div className="landing-brand-mark">
            <BrandLogo />
          </div>
          <span className="text-xl font-bold tracking-tight text-gray-900">mutex</span>
        </div>
        <div className="flex items-center gap-4">
          <button 
            className="text-gray-600 hover:text-gray-900 font-medium px-4 py-2 transition-colors" 
            onClick={() => navigate('/login')}
          >
            Log in
          </button>
          <button 
            className="bg-orange-500 hover:bg-orange-600 text-white font-medium px-5 py-2.5 rounded-full transition-all shadow-md hover:shadow-lg flex items-center gap-2" 
            onClick={() => navigate('/signup/practice')}
          >
            Get Started
            <ArrowRight size={16} />
          </button>
        </div>
      </nav>

      <main className="flex-grow flex flex-col items-center">
        {/* Hero Section */}
        <section className="w-full max-w-6xl mx-auto px-6 py-20 flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-orange-100 text-orange-700 font-medium text-sm mb-8">
            <Zap size={16} className="text-orange-500" />
            <span>The next-gen coding interview platform</span>
          </div>
          
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-gray-900 mb-6 leading-tight">
            Where Real Projects <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-amber-500">
              Meet Real Talent
            </span>
          </h1>
          
          <p className="text-xl text-gray-600 max-w-3xl mb-16 leading-relaxed">
            Practice on real-world codebases. Recruiters create actual project challenges. 
            No more toy problems — just authentic engineering.
          </p>

          {/* Role Selection Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-5xl">
            
            {/* Practice Card */}
            <div 
              onClick={() => navigate('/signup/practice')}
              className="group cursor-pointer bg-white rounded-2xl p-8 border border-gray-200 shadow-sm hover:shadow-xl hover:border-orange-300 transition-all duration-300 flex flex-col text-left relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-orange-400 to-orange-500 transform origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-300"></div>
              
              <div className="flex items-center justify-between mb-6">
                <div className="bg-orange-100 text-orange-600 p-4 rounded-2xl">
                  <Terminal size={32} />
                </div>
                <span className="bg-gray-100 text-gray-600 text-xs font-bold uppercase tracking-wider py-1 px-3 rounded-full">For Engineers</span>
              </div>
              
              <h2 className="text-2xl font-bold text-gray-900 mb-3">Practice & Grow</h2>
              <p className="text-gray-600 mb-8 flex-grow leading-relaxed">
                Work on real project challenges. Debug actual codebases. Get AI assistance. 
                Build a portfolio that showcases your real skills.
              </p>
              
              <ul className="space-y-3 mb-8">
                {['Real project environments', 'AI-powered code assistant', 'Instant test feedback', 'Docker sandboxed execution'].map((feature, i) => (
                  <li key={i} className="flex items-center gap-3 text-gray-700 font-medium">
                    <div className="w-1.5 h-1.5 rounded-full bg-orange-500"></div>
                    {feature}
                  </li>
                ))}
              </ul>
              
              <div className="mt-auto flex items-center text-orange-600 font-bold group-hover:translate-x-2 transition-transform duration-300">
                <span>Start Practicing</span>
                <ArrowRight size={20} className="ml-2" />
              </div>
            </div>

            {/* Recruiter Card */}
            <div 
              onClick={() => navigate('/signup/recruiter')}
              className="group cursor-pointer bg-white rounded-2xl p-8 border border-gray-200 shadow-sm hover:shadow-xl hover:border-blue-300 transition-all duration-300 flex flex-col text-left relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-400 to-blue-500 transform origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-300"></div>
              
              <div className="flex items-center justify-between mb-6">
                <div className="bg-blue-100 text-blue-600 p-4 rounded-2xl">
                  <Briefcase size={32} />
                </div>
                <span className="bg-gray-100 text-gray-600 text-xs font-bold uppercase tracking-wider py-1 px-3 rounded-full">For Companies</span>
              </div>
              
              <h2 className="text-2xl font-bold text-gray-900 mb-3">Hire with Confidence</h2>
              <p className="text-gray-600 mb-8 flex-grow leading-relaxed">
                Create real coding assessments from your actual codebase. Monitor candidates
                in real-time. Make data-driven hiring decisions.
              </p>
              
              <ul className="space-y-3 mb-8">
                {['Upload your own project', 'AI-generated challenges', 'Live candidate monitoring', 'Configurable AI assistance'].map((feature, i) => (
                  <li key={i} className="flex items-center gap-3 text-gray-700 font-medium">
                    <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
                    {feature}
                  </li>
                ))}
              </ul>
              
              <div className="mt-auto flex items-center text-blue-600 font-bold group-hover:translate-x-2 transition-transform duration-300">
                <span>Start Hiring</span>
                <ArrowRight size={20} className="ml-2" />
              </div>
            </div>

          </div>

          <p className="mt-12 text-gray-500">
            Already have an account?{' '}
            <button className="text-orange-600 font-semibold hover:underline" onClick={() => navigate('/login')}>
              Sign in
            </button>
          </p>
        </section>

        {/* Stats Section */}
        <section className="w-full bg-white border-y border-gray-200 py-16 mt-8">
          <div className="max-w-6xl mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-8 text-center divide-y md:divide-y-0 md:divide-x divide-gray-200">
            <div className="flex flex-col items-center pt-8 md:pt-0">
              <span className="text-4xl font-extrabold text-gray-900 mb-2">120+</span>
              <span className="text-gray-500 font-medium uppercase tracking-wider text-sm">Real Projects</span>
            </div>
            <div className="flex flex-col items-center pt-8 md:pt-0">
              <span className="text-4xl font-extrabold text-gray-900 mb-2">4</span>
              <span className="text-gray-500 font-medium uppercase tracking-wider text-sm">AI Providers</span>
            </div>
            <div className="flex flex-col items-center pt-8 md:pt-0">
              <span className="text-4xl font-extrabold text-gray-900 mb-2">∞</span>
              <span className="text-gray-500 font-medium uppercase tracking-wider text-sm">Skill Ceiling</span>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="w-full max-w-6xl mx-auto px-6 py-24">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">Why mutex?</h2>
            <p className="text-lg text-gray-600">Built for how engineers actually work in the real world.</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              { icon: <Terminal size={24} />, title: 'Real Terminal', desc: 'A full shell terminal running in Docker. Run commands, install packages, see real output.' },
              { icon: <Zap size={24} />, title: 'AI Code Assistant', desc: 'Context-aware AI that understands your entire project. Bring your own API key.' },
              { icon: <Shield size={24} />, title: 'Secure Sandboxing', desc: 'Every session is isolated in Docker. Safe, reproducible, and ephemeral environments.' },
              { icon: <BarChart3 size={24} />, title: 'Automated Tests', desc: 'Custom test suites that run automatically. Know instantly if a candidate\'s solution works.' },
              { icon: <Users size={24} />, title: 'Real-time Monitoring', desc: 'Recruiters can watch candidates code live. Screen recording for later review.' },
              { icon: <Code2 size={24} />, title: 'VS Code Editor', desc: 'Monaco editor with syntax highlighting, IntelliSense, and multi-file support.' }
            ].map((feature, i) => (
              <div key={i} className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
                <div className="bg-gray-50 w-14 h-14 rounded-xl flex items-center justify-center text-gray-800 mb-6">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">{feature.title}</h3>
                <p className="text-gray-600 leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="w-full bg-white border-t border-gray-200 py-10 mt-auto">
        <div className="max-w-6xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between text-gray-500">
          <div className="flex items-center gap-2 mb-4 md:mb-0 text-gray-900">
            <span className="landing-brand-mark landing-brand-mark--footer"><BrandLogo /></span>
            <span className="font-bold tracking-tight">mutex</span>
          </div>
          <p className="text-sm">The next-gen coding interview platform</p>
          <p className="text-sm mt-4 md:mt-0">© {new Date().getFullYear()} Mutex. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};
