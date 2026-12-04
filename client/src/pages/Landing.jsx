import { Rocket, LogIn, Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import mainLogo from '../assets/logos/Main Logo.png';

const Landing = () => {
  return (
    <div className="min-h-screen bg-dark-bg text-dark-text flex flex-col items-center justify-center p-6 font-sans">
      {/* Hero Section */}
      <div className="max-w-4xl w-full text-center mb-20 animate-in fade-in slide-in-from-bottom-8 duration-1000">
        <div className="flex flex-col items-center justify-center mb-12">
          <img 
            src={mainLogo} 
            alt="Rovix Main Logo" 
            className="w-full max-w-2xl mb-6 drop-shadow-[0_20px_50px_rgba(83,155,245,0.15)] select-none pointer-events-none" 
          />
        </div>
        
        <p className="text-xl md:text-2xl text-dark-text/70 max-w-2xl mx-auto mb-14 leading-relaxed font-light">
          The modern community-driven social platform for sharing what matters. Join thousands of users in discovering interesting content and engaging in meaningful discussions.
        </p>
        
        <div className="flex justify-center">
          <Link 
            to="/home" 
            className="group relative px-12 py-5 bg-dark-accent hover:bg-dark-accent/90 text-white font-bold text-xl rounded-2xl transition-all flex items-center shadow-[0_0_40px_rgba(83,155,245,0.25)] hover:shadow-[0_0_60px_rgba(83,155,245,0.4)] hover:-translate-y-1 active:translate-y-0 overflow-hidden"
          >
            <div className="absolute inset-0 w-full h-full bg-linear-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:animate-[shimmer_1.5s_infinite]"></div>
            <Compass className="w-7 h-7 mr-4 group-hover:rotate-90 transition-transform duration-500" />
            Explore Feed
          </Link>
        </div>
      </div>

      {/* Auth Cards Container */}
      <div className="grid md:grid-cols-2 gap-10 w-full max-w-5xl animate-in fade-in slide-in-from-bottom-12 duration-1000 delay-300">
        {/* Login Card */}
        <div className="group bg-dark-surface border border-dark-border p-10 rounded-[2rem] shadow-2xl hover:border-dark-accent/40 transition-all hover:shadow-dark-accent/5">
          <div className="flex items-center mb-8">
            <div className="p-4 bg-dark-accent/5 rounded-2xl mr-5 group-hover:scale-110 transition-transform">
              <LogIn className="text-dark-accent w-8 h-8" />
            </div>
            <h2 className="text-3xl font-bold text-dark-heading tracking-tight">Welcome Back</h2>
          </div>
          <p className="text-dark-text/60 text-lg mb-10 leading-relaxed">Access your saved posts, joined communities, and personalized feed.</p>
          <Link 
            to="/login"
            className="w-full py-4 border-2 border-dark-border hover:bg-dark-border/40 text-dark-heading font-bold text-lg rounded-xl transition-all block text-center"
          >
            Sign In
          </Link>
        </div>

        {/* Register Card */}
        <div className="group bg-dark-surface border border-dark-border p-10 rounded-[2rem] shadow-2xl hover:border-dark-accent/40 transition-all hover:shadow-dark-accent/5">
          <div className="flex items-center mb-8">
            <div className="p-4 bg-dark-accent/5 rounded-2xl mr-5 group-hover:scale-110 transition-transform">
              <Rocket className="text-dark-accent w-8 h-8" />
            </div>
            <h2 className="text-3xl font-bold text-dark-heading tracking-tight">Get Started</h2>
          </div>
          <p className="text-dark-text/60 text-lg mb-10 leading-relaxed">Create your identity, start communities, and share your favorite links.</p>
          <Link 
            to="/register"
            className="w-full py-4 bg-dark-accent/10 border-2 border-dark-accent/20 hover:bg-dark-accent/20 text-dark-accent font-bold text-lg rounded-xl transition-all block text-center"
          >
            Create Account
          </Link>
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-16 text-dark-text/40 text-sm">
        &copy; 2026 Rovix. All rights reserved.
      </footer>
    </div>
  );
};

export default Landing;
