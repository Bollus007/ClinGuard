import React, { useState, useEffect, useRef } from 'react';
import { 
  Activity, 
  Users, 
  Plus, 
  Search, 
  Settings, 
  ChevronRight, 
  Stethoscope, 
  Microscope, 
  Image as ImageIcon,
  MessageSquare,
  MapPin,
  Mic,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
  Zap,
  Video,
  Send,
  ExternalLink,
  Volume2,
  VolumeX,
  Pill,
  Droplet
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Card, Button, Input, TextArea, cn } from './components/UI';
import { 
  analyzePatientData, 
  quickSymptomCheck, 
  searchMedicalKnowledge, 
  findNearbyClinics,
  chatWithAI,
  transcribeAudio
} from './services/geminiService';
import { User, Patient, DiagnosticSession, ProviderType } from './types';
import { useAuth } from './FirebaseProvider';

// Mock Data
const MOCK_USER: User = {
  id: '1',
  email: 'dr.kemi@example.com',
  name: 'Dr. Kemi Adebayo',
  providerType: 'human',
  isPremium: false
};

const MOCK_PATIENTS: Patient[] = [
  { id: '1', name: 'John Doe', age: '45', gender: 'Male', history: 'Hypertension, Type 2 Diabetes', createdAt: Date.now() - 86400000 },
  { id: '2', name: 'Sarah Smith', age: '28', gender: 'Female', history: 'Asthma', createdAt: Date.now() - 172800000 },
];

const Logo = ({ className = "" }: { className?: string }) => (
  <div className={cn("flex items-center gap-2", className)}>
    <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M2 16C2 16 7 6 16 6C25 6 30 16 30 16C30 16 25 26 16 26C7 26 2 16 2 16Z" stroke="#16A34A" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
      <circle cx="16" cy="16" r="4" stroke="#16A34A" strokeWidth="2.5"/>
      <path d="M16 14V18M14 16H18" stroke="#16A34A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
    <div className="font-bold text-xl tracking-tight flex font-sans">
      <span className="text-black">Dia</span>
      <span className="text-[#16A34A]">Sight</span>
      <span className="text-black">AI</span>
    </div>
  </div>
);

const PhoneMockup = ({ children, className = "" }: { children?: React.ReactNode, className?: string }) => (
  <div className={cn("relative mx-auto w-[280px] h-[560px] bg-zinc-900 rounded-[3rem] p-3 shadow-2xl border-4 border-zinc-800", className)}>
    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-zinc-900 rounded-b-2xl z-20" />
    <div className="w-full h-full bg-white rounded-[2.2rem] overflow-hidden relative flex flex-col">
      {children}
    </div>
  </div>
);

const BrowserMockup = ({ children, className = "" }: { children?: React.ReactNode, className?: string }) => (
  <div className={cn("relative mx-auto w-full max-w-5xl aspect-[16/8] bg-white rounded-xl shadow-2xl border border-zinc-200 overflow-hidden flex flex-col", className)}>
    <div className="h-12 bg-zinc-50 border-b border-zinc-200 flex items-center px-4 gap-4">
      <div className="flex gap-1.5">
        <div className="w-3 h-3 rounded-full bg-[#FF5F57]" />
        <div className="w-3 h-3 rounded-full bg-[#FFBD2E]" />
        <div className="w-3 h-3 rounded-full bg-[#28C840]" />
      </div>
      <div className="flex-1 max-w-md mx-auto h-7 bg-white rounded-md border border-zinc-200 flex items-center justify-center px-3">
        <div className="text-[10px] text-zinc-400 font-medium">diasight.ai/dashboard</div>
      </div>
    </div>
    <div className="flex-1 bg-white p-8">
      {children}
    </div>
  </div>
);

const ComingSoonBadge = () => (
  <span className="absolute -top-3 -right-1 bg-[#B91C1C] text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow-lg z-10">
    Coming Soon
  </span>
);

export default function App() {
  const { user: firebaseUser, loading: authLoading, signIn, logout } = useAuth();
  const [view, setView] = useState<'landing' | 'auth' | 'dashboard' | 'patient-detail' | 'new-patient' | 'analysis' | 'chat' | 'specialists'>('landing');
  const [user, setUser] = useState<User | null>(null);
  const [providerType, setProviderType] = useState<ProviderType>('human');
  const [patients, setPatients] = useState<Patient[]>(MOCK_PATIENTS);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [nearbyClinics, setNearbyClinics] = useState<any[]>([]);
  const [isSearchingClinics, setIsSearchingClinics] = useState(false);
  
  // Chat States
  const [chatMessages, setChatMessages] = useState<{role: 'user' | 'model', text: string}[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Form States
  const [signupForm, setSignupForm] = useState({ firstName: '', lastName: '', email: '' });
  const [newPatient, setNewPatient] = useState<Partial<Patient>>({ name: '', age: '', gender: '', history: '' });
  const [symptoms, setSymptoms] = useState('');
  const [labs, setLabs] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [video, setVideo] = useState<string | null>(null);

  useEffect(() => {
    if (firebaseUser) {
      setUser({
        id: firebaseUser.uid,
        email: firebaseUser.email || '',
        name: firebaseUser.displayName || 'Doctor',
        providerType: providerType,
        isPremium: false
      });
    } else {
      setUser(null);
    }
  }, [firebaseUser, providerType]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleOnboarding = () => {
    if (firebaseUser) {
      setUser({
        id: firebaseUser.uid,
        email: firebaseUser.email || '',
        name: firebaseUser.displayName || 'Doctor',
        providerType: providerType,
        isPremium: false
      });
      setView('dashboard');
    } else {
      signIn();
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin" />
          <p className="text-zinc-500 font-medium animate-pulse">Initializing DiaSight AI...</p>
        </div>
      </div>
    );
  }

  const LandingPage = () => (
    <motion.div 
      key="landing"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-screen flex flex-col bg-white font-sans scroll-smooth"
    >
      {/* Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-zinc-100 px-6 py-4 flex items-center justify-between max-w-7xl mx-auto w-full">
        <Logo />
        <div className="hidden md:flex items-center gap-8 text-sm font-bold text-zinc-600">
          <a href="#" className="hover:text-[#16A34A] transition-colors">Home</a>
          <a href="#features" className="hover:text-[#16A34A] transition-colors">Features</a>
          <a href="#pricing" className="hover:text-[#16A34A] transition-colors">Pricing</a>
          <a href="#help" className="hover:text-[#16A34A] transition-colors">Help</a>
        </div>
        <div className="flex items-center gap-4">
          {firebaseUser ? (
            <div className="flex items-center gap-4">
              <span className="hidden sm:inline text-sm font-medium text-zinc-600">
                {firebaseUser.displayName}
              </span>
              <button 
                onClick={logout}
                className="text-zinc-600 hover:text-red-600 text-sm font-bold transition-colors"
              >
                Logout
              </button>
              <button 
                onClick={() => setView('dashboard')}
                className="bg-[#16A34A] text-white px-6 py-2.5 rounded-full text-sm font-bold hover:bg-[#15803d] transition-all shadow-lg shadow-emerald-100"
              >
                Dashboard
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <button 
                onClick={() => setView('auth')}
                className="text-[#16A34A] border border-[#16A34A] px-6 py-2.5 rounded-full text-sm font-bold hover:bg-emerald-50 transition-all"
              >
                Log In
              </button>
              <button 
                onClick={() => setView('auth')}
                className="bg-[#16A34A] text-white px-6 py-2.5 rounded-full text-sm font-bold hover:bg-[#15803d] transition-all shadow-lg shadow-emerald-100"
              >
                Sign Up
              </button>
            </div>
          )}
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-40 pb-24 px-6 bg-gradient-to-b from-emerald-50/50 to-white overflow-hidden">
        <div className="max-w-7xl mx-auto flex flex-col items-center text-center">
          <div className="inline-flex items-center px-4 py-1.5 rounded-full bg-zinc-100 border border-zinc-200 text-[#16A34A] text-xs font-bold uppercase tracking-wider mb-8 shadow-sm">
            AI DIAGNOSTICS FOR HEALTHCARE PROs
          </div>
          
          <h1 className="text-[32px] md:text-[56px] font-black text-zinc-900 tracking-tight leading-[1.1] mb-6 max-w-6xl">
            Smarter Diagnostics. Faster Decisions.<br />
            <span className="text-[#16A34A]">Better Outcomes.</span>
          </h1>
          
          <p className="text-lg md:text-xl text-zinc-600 max-w-3xl mb-10 leading-relaxed">
            Input symptoms, labs, or imaging — and get real-time AI-powered diagnostic insights. 
            No specialist required. No advanced infrastructure needed.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <button 
              onClick={() => {
                if (firebaseUser) {
                  setView('dashboard');
                } else {
                  setView('auth');
                }
              }}
              className="bg-[#22C55E] text-white px-10 py-4 rounded-full text-lg font-bold hover:bg-[#16A34A] transition-all shadow-xl shadow-emerald-200 flex items-center justify-center gap-2"
            >
              {firebaseUser ? 'Go to Dashboard' : 'Get Started Free'} <ChevronRight size={20} />
            </button>
            <div className="relative inline-block">
              <button className="bg-white text-zinc-900 border-2 border-zinc-200 px-10 py-4 rounded-full text-lg font-bold hover:bg-zinc-50 transition-all flex items-center gap-2">
                <Activity size={20} /> Download App
              </button>
              <ComingSoonBadge />
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-6 text-sm font-bold text-zinc-400 mb-20">
            <span className="flex items-center gap-1.5">✓ Free forever plan</span>
            <span className="flex items-center gap-1.5">✓ No credit card needed</span>
            <span className="flex items-center gap-1.5">✓ Works in your browser</span>
          </div>

          <motion.div
            initial={{ y: 60, opacity: 0 }}
            whileInView={{ y: 0, opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="w-full"
          >
            <BrowserMockup>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 h-full">
                <div className="md:col-span-2 space-y-6">
                  <h3 className="text-center text-zinc-500 font-bold text-lg mb-4">Recent Patients</h3>
                  <div className="space-y-4">
                    <div className="p-5 bg-white border border-zinc-100 rounded-2xl shadow-sm flex justify-between items-start">
                      <div>
                        <h4 className="font-bold text-zinc-800 text-lg">Aisha M., 34F</h4>
                        <p className="text-zinc-400 text-sm">Malaria suspected</p>
                      </div>
                      <span className="text-zinc-400 text-xs font-medium">2 min ago</span>
                    </div>
                    <div className="p-5 bg-white border border-zinc-100 rounded-2xl shadow-sm flex justify-between items-start">
                      <div>
                        <h4 className="font-bold text-zinc-800 text-lg">Rex (Canine, 5yr)</h4>
                        <p className="text-zinc-400 text-sm">Tick fever - pending labs</p>
                      </div>
                      <span className="text-zinc-400 text-xs font-medium">18 min ago</span>
                    </div>
                    <div className="p-5 bg-white border border-zinc-100 rounded-2xl shadow-sm flex justify-between items-start">
                      <div>
                        <h4 className="font-bold text-zinc-800 text-lg">Emeka O., 61M</h4>
                        <p className="text-zinc-400 text-sm">Hypertension follow-up</p>
                      </div>
                      <span className="text-zinc-400 text-xs font-medium">1 hr ago</span>
                    </div>
                  </div>
                </div>
                <div className="md:col-span-1">
                  <div className="h-full bg-[#22C55E] rounded-[2rem] p-8 text-white flex flex-col items-center justify-center text-center space-y-6 shadow-xl">
                    <div className="space-y-1">
                      <p className="text-sm font-bold opacity-90">AI Diagnosis</p>
                      <h4 className="text-2xl font-black tracking-tight">Plasmodium falciparum</h4>
                      <p className="text-sm font-bold opacity-90">Confidence: 94%</p>
                    </div>
                    
                    <div className="mt-auto w-full bg-white/20 backdrop-blur-sm rounded-2xl p-4 border border-white/10">
                      <p className="text-xs font-bold leading-relaxed">
                        Recommended: Artemether-Lumefantrine
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </BrowserMockup>
          </motion.div>
        </div>
      </section>

      {/* Why DiaSight AI Section */}
      <section id="features" className="py-32 bg-white overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 flex flex-col items-center text-center">
          <div className="space-y-12 w-full">
            <div className="space-y-4 max-w-3xl mx-auto">
              <h2 className="text-4xl font-black text-zinc-900 tracking-tight">Why DiaSight AI?</h2>
              <p className="text-lg text-zinc-600">Empowering healthcare providers with the world's most accessible diagnostic intelligence.</p>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { title: "AI Diagnosis Engine", desc: "Real-time insights from symptoms, labs & imaging.", icon: <Zap className="text-[#16A34A]" /> },
                { title: "Multimodal Data Input", desc: "Text, OCR lab results, and radiology uploads.", icon: <Activity className="text-[#16A34A]" /> },
                { title: "Drug Insight", desc: "Check drug interactions and look up the full drug index instantly.", icon: <Pill className="text-[#16A34A]" /> },
                { title: "Fluid Insight", desc: "Calculate fluid therapy volumes and emergency dosing for human and animal patients.", icon: <Droplet className="text-[#16A34A]" /> }
              ].map((feature, i) => (
                <div key={i} className="p-8 bg-white rounded-3xl border border-zinc-100 shadow-sm hover:shadow-xl hover:border-emerald-100 transition-all group text-left">
                  <div className="w-14 h-14 bg-emerald-50 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                    {feature.icon}
                  </div>
                  <h3 className="text-lg font-black text-zinc-900 mb-2">{feature.title}</h3>
                  <p className="text-sm text-zinc-500 leading-relaxed font-medium">{feature.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Get Insights Fast Section */}
      <section className="py-32 bg-zinc-50">
        <div className="max-w-7xl mx-auto px-6 flex flex-col items-center text-center">
          <div className="space-y-10 max-w-3xl">
            <h2 className="text-4xl md:text-5xl font-black text-zinc-900 tracking-tight leading-tight">
              Get the Right Diagnosis. <br />
              <span className="text-[#16A34A]">Right Now.</span>
            </h2>
            
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-left">
              {[
                "Instant AI Analysis",
                "Species-Specific (Human & Animal)",
                "Lab & Imaging Upload",
                "Export & Share Reports"
              ].map((item, i) => (
                <li key={i} className="flex items-center gap-4 text-xl font-bold text-zinc-700">
                  <div className="w-7 h-7 bg-[#16A34A] rounded-full flex items-center justify-center text-white shadow-lg shadow-emerald-100 flex-shrink-0">
                    <CheckCircle2 size={18} />
                  </div>
                  {item}
                </li>
              ))}
            </ul>

            <div className="pt-4">
              <button 
                onClick={() => {
                  const el = document.getElementById('signup');
                  el?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="bg-[#16A34A] text-white px-10 py-4 rounded-full text-lg font-bold hover:bg-[#15803d] transition-all shadow-xl shadow-emerald-200 flex items-center gap-2 mx-auto"
              >
                Create Account <ChevronRight size={20} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-32 bg-white">
        <div className="max-w-7xl mx-auto px-6 text-center mb-16">
          <h2 className="text-4xl font-black text-zinc-900 tracking-tight mb-4">Simple, Transparent Pricing</h2>
          <p className="text-lg text-zinc-500 font-medium">Choose the plan that's right for your clinic.</p>
        </div>
        
        <div className="max-w-5xl mx-auto px-6 grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Free Plan */}
          <div className="p-10 bg-white rounded-[3rem] border-2 border-emerald-100 shadow-xl shadow-emerald-50/50 flex flex-col items-center text-center space-y-8">
            <div className="space-y-2">
              <h3 className="text-2xl font-black text-zinc-900">Free Plan</h3>
              <div className="text-4xl font-black text-[#16A34A]">$0</div>
              <p className="text-zinc-500 font-bold uppercase tracking-widest text-xs">Forever Free</p>
            </div>
            <ul className="space-y-4 text-zinc-600 font-bold text-sm w-full">
              <li className="flex items-center justify-center gap-2">✓ Unlimited basic analyses</li>
              <li className="flex items-center justify-center gap-2">✓ 3 patients</li>
              <li className="flex items-center justify-center gap-2">✓ Browser access</li>
            </ul>
            <button 
              onClick={() => {
                const el = document.getElementById('signup');
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="w-full bg-[#16A34A] text-white py-4 rounded-full font-black hover:bg-[#15803d] transition-all shadow-lg shadow-emerald-100"
            >
              Create Account
            </button>
          </div>

          {/* Premium Plan */}
          <div className="relative p-10 bg-[#16A34A] rounded-[3rem] shadow-2xl shadow-emerald-200 flex flex-col items-center text-center space-y-8 text-white">
            <div className="space-y-2">
              <h3 className="text-2xl font-black">Premium Plan</h3>
              <div className="text-4xl font-black">$9.99<span className="text-lg font-bold opacity-60">/mo</span></div>
              <p className="text-white/80 font-bold uppercase tracking-widest text-xs">Advanced Diagnostics</p>
            </div>
            <ul className="space-y-4 text-white/90 font-bold text-sm w-full">
              <li className="flex items-center justify-center gap-2">✓ Unlimited patients</li>
              <li className="flex items-center justify-center gap-2">✓ Drug Insight Tool</li>
              <li className="flex items-center justify-center gap-2">✓ Fluid Insight Tool</li>
              <li className="flex items-center justify-center gap-2">✓ Lab/imaging upload</li>
              <li className="flex items-center justify-center gap-2">✓ Export reports</li>
              <li className="flex items-center justify-center gap-2">✓ Priority support</li>
            </ul>
            <button className="w-full bg-white text-[#16A34A] py-4 rounded-full font-black hover:bg-zinc-50 transition-all shadow-xl">
              Upgrade to Premium
            </button>
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="py-20 px-6">
        <div className="max-w-7xl mx-auto bg-[#16A34A] rounded-[3rem] p-12 md:p-20 text-center space-y-8 shadow-2xl shadow-emerald-200">
          <div className="space-y-4">
            <h4 className="text-[48px] font-black text-white tracking-tight">
              Join Clinics Already Using DiaSight AI
            </h4>
            <p className="text-emerald-50 text-xl font-bold">Start for free. Upgrade when you're ready.</p>
          </div>
          <button 
            onClick={() => {
              if (firebaseUser) {
                setView('dashboard');
              } else {
                setView('auth');
              }
            }}
            className="bg-white text-[#16A34A] px-12 py-5 rounded-full text-xl font-bold hover:bg-zinc-50 transition-all shadow-xl flex items-center gap-2 mx-auto"
          >
            Create Account <ChevronRight size={24} />
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-zinc-100 pt-24 pb-12">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-12 mb-20">
          <div className="lg:col-span-2 space-y-6">
            <Logo />
            <p className="text-zinc-500 font-bold text-lg leading-relaxed max-w-sm">
              Smarter Diagnostics for Every Clinic, Everywhere.
            </p>
          </div>
          
          <div>
            <h4 className="font-black text-zinc-900 mb-6 uppercase tracking-widest text-xs">Useful Links</h4>
            <ul className="space-y-4 text-zinc-500 font-bold text-sm">
              <li><a href="#" className="hover:text-[#16A34A] transition-colors">Home</a></li>
              <li><a href="#features" className="hover:text-[#16A34A] transition-colors">Features</a></li>
              <li><a href="#pricing" className="hover:text-[#16A34A] transition-colors">Pricing</a></li>
              <li><a href="#help" className="hover:text-[#16A34A] transition-colors">Help</a></li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-black text-zinc-900 mb-6 uppercase tracking-widest text-xs">Product</h4>
            <ul className="space-y-4 text-zinc-500 font-bold text-sm">
              <li><a href="#signup" className="hover:text-[#16A34A] transition-colors">Web App</a></li>
              <li className="flex items-center gap-2">
                <span className="text-zinc-300">Download App</span>
                <span className="bg-[#DC2626] text-white text-[8px] px-1.5 py-0.5 rounded-full">Soon</span>
              </li>
              <li><a href="#" className="hover:text-[#16A34A] transition-colors">Changelog</a></li>
              <li><a href="#" className="hover:text-[#16A34A] transition-colors">Roadmap</a></li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-black text-zinc-900 mb-6 uppercase tracking-widest text-xs">Company</h4>
            <ul className="space-y-4 text-zinc-500 font-bold text-sm">
              <li><a href="#" className="hover:text-[#16A34A] transition-colors">About</a></li>
              <li><a href="#" className="hover:text-[#16A34A] transition-colors">Careers</a></li>
              <li><a href="#" className="hover:text-[#16A34A] transition-colors">Terms</a></li>
              <li><a href="#" className="hover:text-[#16A34A] transition-colors">Privacy</a></li>
              <li><a href="#" className="hover:text-[#16A34A] transition-colors">Contact</a></li>
            </ul>
          </div>
        </div>
        
        <div className="max-w-7xl mx-auto px-6 pt-12 border-t border-zinc-100 flex flex-col md:flex-row justify-between items-center gap-4 text-zinc-400 text-sm font-bold">
          <p>© 2026 DiaSight AI. All rights reserved.</p>
          <div className="flex gap-8">
            <a href="#" className="hover:text-zinc-600 transition-colors">Twitter</a>
            <a href="#" className="hover:text-zinc-600 transition-colors">LinkedIn</a>
            <a href="#" className="hover:text-zinc-600 transition-colors">TikTok</a>
          </div>
        </div>
      </footer>
    </motion.div>
  );

  const AuthPage = () => (
    <motion.div 
      key="auth"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="min-h-screen flex flex-col items-center justify-center px-6 py-12 bg-emerald-50/30 relative"
    >
      <button 
        onClick={() => setView('landing')}
        className="absolute top-8 left-8 flex items-center gap-2 text-zinc-500 font-bold hover:text-emerald-600 transition-colors"
      >
        <ArrowLeft size={20} /> Back to Home
      </button>
      <div className="w-full max-w-md space-y-8 bg-white p-10 rounded-[3rem] shadow-2xl border border-emerald-100">
        <div className="text-center space-y-2">
          <Logo className="mx-auto mb-6 scale-125" />
          <h2 className="text-3xl font-black tracking-tight">Welcome to DiaSight AI</h2>
          <p className="text-zinc-500 font-medium">Join thousands of providers worldwide.</p>
        </div>

        <div className="space-y-6">
          <div className="space-y-1.5">
            <label className="text-xs font-black text-zinc-400 uppercase tracking-widest ml-1">Provider Type</label>
            <div className="relative w-full h-14 bg-zinc-100 rounded-2xl p-1 flex items-center overflow-hidden">
              <div 
                className={cn(
                  "absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-xl transition-all duration-300 ease-out z-0 shadow-sm bg-emerald-500",
                  providerType === 'human' ? "left-1" : "left-[calc(50%+2px)]"
                )}
              />
              <button 
                onClick={() => setProviderType('human')}
                className={cn(
                  "flex-1 h-full flex items-center justify-center gap-2 font-bold text-sm z-10 transition-colors",
                  providerType === 'human' ? "text-white" : "text-zinc-500"
                )}
              >
                <Users size={18} /> Human
              </button>
              <button 
                onClick={() => setProviderType('animal')}
                className={cn(
                  "flex-1 h-full flex items-center justify-center gap-2 font-bold text-sm z-10 transition-colors",
                  providerType === 'animal' ? "text-white" : "text-zinc-500"
                )}
              >
                <Activity size={18} /> Animal
              </button>
            </div>
          </div>

          <Button variant="outline" className="w-full h-14 bg-white border-2 border-zinc-200 hover:bg-zinc-50 text-zinc-700 font-bold shadow-sm" onClick={signIn}>
            <svg width="20" height="20" viewBox="0 0 24 24" className="mr-2">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            Continue with Google
          </Button>

          <div className="relative py-2">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-zinc-100"></div>
            </div>
            <div className="relative flex justify-center text-[10px] uppercase">
              <span className="bg-white px-2 text-zinc-400 font-black tracking-widest">or Sign Up with Email</span>
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Input 
                label="First Name" 
                placeholder="Jane"
                value={signupForm.firstName}
                onChange={(e) => setSignupForm({ ...signupForm, firstName: e.target.value })}
              />
              <Input 
                label="Last Name" 
                placeholder="Doe"
                value={signupForm.lastName}
                onChange={(e) => setSignupForm({ ...signupForm, lastName: e.target.value })}
              />
            </div>
            <Input 
              label="Email Address" 
              type="email" 
              placeholder="jane@clinic.com"
              value={signupForm.email}
              onChange={(e) => setSignupForm({ ...signupForm, email: e.target.value })}
            />
            <Button className="w-full h-14 text-lg bg-[#16A34A] hover:bg-[#15803d]">
              Create Account
            </Button>
          </div>

          <p className="text-center text-xs text-zinc-400 font-medium">
            By signing up, you agree to our Terms and Privacy Policy.
          </p>
        </div>
      </div>
    </motion.div>
  );

  const handleAddPatient = () => {
    const patient: Patient = {
      ...newPatient as Patient,
      id: Math.random().toString(36).substr(2, 9),
      createdAt: Date.now()
    };
    setPatients([patient, ...patients]);
    setSelectedPatient(patient);
    setView('patient-detail');
  };

  const runAnalysis = async () => {
    if (!selectedPatient) return;
    setIsAnalyzing(true);
    try {
      const result = await analyzePatientData({
        symptoms,
        history: selectedPatient.history,
        labs,
        images,
        providerType: user?.providerType || 'human',
        species: selectedPatient.species
      });
      setAnalysisResult(result);
      setView('analysis');
    } catch (error) {
      console.error(error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleChatSend = async () => {
    if (!chatInput.trim()) return;
    const msg = chatInput;
    setChatInput('');
    setChatMessages(prev => [...prev, { role: 'user', text: msg }]);
    setIsChatLoading(true);
    try {
      const response = await chatWithAI(msg, []);
      setChatMessages(prev => [...prev, { role: 'model', text: response || 'No response' }]);
    } catch (error) {
      console.error(error);
    } finally {
      setIsChatLoading(false);
    }
  };

  const searchClinics = async () => {
    setIsSearchingClinics(true);
    setView('specialists');
    try {
      // Default to Lagos coordinates for demo if geolocation fails
      let lat = 6.5244;
      let lng = 3.3792;
      
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition((pos) => {
          lat = pos.coords.latitude;
          lng = pos.coords.longitude;
        });
      }

      const result = await findNearbyClinics(lat, lng, user?.providerType || 'human');
      setNearbyClinics(result.locations);
    } catch (error) {
      console.error(error);
    } finally {
      setIsSearchingClinics(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImages([...images, reader.result as string]);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 font-sans selection:bg-emerald-100 selection:text-emerald-900">
      {/* Mobile Header - Only show if not on landing/auth */}
      {view !== 'landing' && view !== 'auth' && (
        <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-zinc-200 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {view !== 'dashboard' ? (
              <button onClick={() => setView('dashboard')} className="p-1 -ml-1 text-zinc-500">
                <ArrowLeft size={20} />
              </button>
            ) : null}
            <div className="flex items-center gap-2">
              <Logo className="scale-75 -ml-4" />
            </div>
          </div>
          {firebaseUser && (
            <div className="flex items-center gap-3">
               <div className="text-right hidden sm:block">
                <p className="text-xs font-bold text-zinc-900">{firebaseUser.displayName}</p>
                <p className="text-[10px] text-zinc-500 uppercase tracking-wider">{user?.providerType || 'Healthcare'} Provider</p>
              </div>
              <button 
                onClick={() => {
                  logout();
                  setView('landing');
                }}
                className="w-8 h-8 rounded-full bg-zinc-200 border border-zinc-300 overflow-hidden"
              >
                {firebaseUser.photoURL ? (
                  <img src={firebaseUser.photoURL} alt="avatar" referrerPolicy="no-referrer" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs font-bold text-zinc-500">
                    {firebaseUser.displayName?.charAt(0)}
                  </div>
                )}
              </button>
            </div>
          )}
        </header>
      )}

      <main className={cn("max-w-md mx-auto p-4 pb-24", (view === 'landing' || view === 'auth') && "max-w-none p-0 pb-0")}>
        <AnimatePresence mode="wait">
          {view === 'landing' && <LandingPage />}
          {view === 'auth' && <AuthPage />}
          
          {view === 'dashboard' && (
            <motion.div 
              key="dashboard"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-6"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold">Recent Patients</h2>
                <Button onClick={() => setView('new-patient')} className="h-9 px-3 text-sm">
                  <Plus size={16} /> New Patient
                </Button>
              </div>

              <div className="space-y-3">
                {patients.map(p => (
                  <Card key={p.id} className="p-4 hover:bg-zinc-50 cursor-pointer transition-colors" onClick={() => { setSelectedPatient(p); setView('patient-detail'); }}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-zinc-100 rounded-full flex items-center justify-center text-zinc-500">
                          {user?.providerType === 'human' ? <Users size={20} /> : <Activity size={20} />}
                        </div>
                        <div>
                          <h4 className="font-bold">{p.name}</h4>
                          <p className="text-xs text-zinc-500">{p.age}y • {p.gender} {p.species ? `• ${p.species}` : ''}</p>
                        </div>
                      </div>
                      <ChevronRight size={18} className="text-zinc-300" />
                    </div>
                  </Card>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Card className="p-4 bg-emerald-50 border-emerald-100">
                  <div className="w-8 h-8 bg-emerald-600 text-white rounded-lg flex items-center justify-center mb-3">
                    <Sparkles size={16} />
                  </div>
                  <h4 className="font-bold text-sm">AI Insights</h4>
                  <p className="text-[10px] text-emerald-700 mt-1">12 analyses this week</p>
                </Card>
                <Card className="p-4 bg-blue-50 border-blue-100">
                  <div className="w-8 h-8 bg-blue-600 text-white rounded-lg flex items-center justify-center mb-3">
                    <Pill size={16} />
                  </div>
                  <h4 className="font-bold text-sm">Drug Insight</h4>
                  <p className="text-[10px] text-blue-700 mt-1">Premium Feature</p>
                </Card>
              </div>
            </motion.div>
          )}

          {view === 'new-patient' && (
            <motion.div 
              key="new-patient"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="space-y-6"
            >
              <h2 className="text-xl font-bold">Create New Patient</h2>
              <div className="space-y-4">
                <Input label="Full Name" placeholder="e.g. John Smith" value={newPatient.name} onChange={e => setNewPatient({...newPatient, name: e.target.value})} />
                <div className="grid grid-cols-2 gap-4">
                  <Input label="Age" placeholder="e.g. 35" value={newPatient.age} onChange={e => setNewPatient({...newPatient, age: e.target.value})} />
                  <Input label="Gender" placeholder="e.g. Male" value={newPatient.gender} onChange={e => setNewPatient({...newPatient, gender: e.target.value})} />
                </div>
                {user?.providerType === 'animal' && (
                  <Input label="Species" placeholder="e.g. Canine, Bovine" value={newPatient.species} onChange={e => setNewPatient({...newPatient, species: e.target.value})} />
                )}
                <TextArea label="Medical History" placeholder="Previous conditions, allergies, medications..." value={newPatient.history} onChange={e => setNewPatient({...newPatient, history: e.target.value})} />
                <Button className="w-full" onClick={handleAddPatient}>Create Patient</Button>
              </div>
            </motion.div>
          )}

          {view === 'patient-detail' && selectedPatient && (
            <motion.div 
              key="patient-detail"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-6"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold">{selectedPatient.name}</h2>
                  <p className="text-zinc-500 text-sm">{selectedPatient.age}y • {selectedPatient.gender} {selectedPatient.species ? `• ${selectedPatient.species}` : ''}</p>
                </div>
                <Button variant="outline" className="h-9 w-9 p-0 rounded-full">
                  <Settings size={16} />
                </Button>
              </div>

              <Card className="p-4 bg-zinc-900 text-white">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-6 h-6 bg-emerald-500 rounded flex items-center justify-center">
                    <Zap size={14} />
                  </div>
                  <h3 className="font-bold text-sm">Start AI Diagnostic</h3>
                </div>
                <div className="space-y-4">
                  <TextArea 
                    className="bg-zinc-800 border-zinc-700 text-white placeholder:text-zinc-500"
                    placeholder="Describe current symptoms in detail..." 
                    value={symptoms}
                    onChange={e => setSymptoms(e.target.value)}
                  />
                  <div className="flex gap-2">
                    <Button variant="outline" className="flex-1 bg-zinc-800 border-zinc-700 text-white hover:bg-zinc-700" onClick={() => document.getElementById('image-upload')?.click()}>
                      <ImageIcon size={16} /> Image
                    </Button>
                    <Button variant="outline" className="flex-1 bg-zinc-800 border-zinc-700 text-white hover:bg-zinc-700" onClick={() => document.getElementById('video-upload')?.click()}>
                      <Video size={16} /> Video
                    </Button>
                  </div>
                  <input type="file" id="image-upload" hidden onChange={handleImageUpload} accept="image/*" />
                  <input type="file" id="video-upload" hidden accept="video/*" />
                  
                  {(images.length > 0 || video) && (
                    <div className="flex gap-2 overflow-x-auto pb-2">
                      {images.map((img, i) => (
                        <img key={i} src={img} className="w-16 h-16 rounded-lg object-cover border border-zinc-700" />
                      ))}
                      {video && (
                        <div className="w-16 h-16 rounded-lg bg-zinc-800 border border-zinc-700 flex items-center justify-center">
                          <Video size={20} className="text-zinc-500" />
                        </div>
                      )}
                    </div>
                  )}
                  <Button className="w-full bg-emerald-500 hover:bg-emerald-600" onClick={runAnalysis} disabled={isAnalyzing || !symptoms}>
                    {isAnalyzing ? 'Analyzing...' : 'Run Diagnostic Analysis'}
                  </Button>
                </div>
              </Card>

              <div className="space-y-3">
                <h3 className="font-bold text-sm uppercase tracking-wider text-zinc-500">Medical History</h3>
                <Card className="p-4">
                  <p className="text-sm text-zinc-600 leading-relaxed">{selectedPatient.history}</p>
                </Card>
              </div>
            </motion.div>
          )}

          {view === 'analysis' && analysisResult && (
            <motion.div 
              key="analysis"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-6"
            >
              <div className="text-center space-y-2">
                <div className={cn(
                  "w-16 h-16 mx-auto rounded-full flex items-center justify-center mb-4",
                  analysisResult.urgency === 'high' ? 'bg-red-100 text-red-600' : 
                  analysisResult.urgency === 'medium' ? 'bg-amber-100 text-amber-600' : 'bg-emerald-100 text-emerald-600'
                )}>
                  <AlertCircle size={32} />
                </div>
                <h2 className="text-2xl font-bold">Diagnostic Insight</h2>
                <div className="flex items-center justify-center gap-2">
                  <span className={cn(
                    "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider",
                    analysisResult.urgency === 'high' ? 'bg-red-100 text-red-700' : 
                    analysisResult.urgency === 'medium' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
                  )}>
                    {analysisResult.urgency} Urgency
                  </span>
                  <span className="text-zinc-400">•</span>
                  <span className="text-xs font-medium text-zinc-500">{(analysisResult.confidence * 100).toFixed(0)}% Confidence</span>
                </div>
              </div>

              <Card className="p-6 space-y-4">
                <div>
                  <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-1">Potential Diagnosis</h3>
                  <p className="text-xl font-bold text-zinc-900">{analysisResult.diagnosis}</p>
                </div>

                <div className="h-px bg-zinc-100" />

                <div>
                  <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-3">Recommendations</h3>
                  <ul className="space-y-3">
                    {analysisResult.recommendations.map((rec: string, i: number) => (
                      <li key={i} className="flex gap-3 text-sm text-zinc-600">
                        <CheckCircle2 size={18} className="text-emerald-500 shrink-0" />
                        {rec}
                      </li>
                    ))}
                  </ul>
                </div>
              </Card>

              <div className="grid grid-cols-2 gap-3">
                <Button variant="outline" className="w-full" onClick={() => setView('chat')}>
                  <MessageSquare size={16} /> Ask AI
                </Button>
                <Button variant="outline" className="w-full" onClick={searchClinics}>
                  <MapPin size={16} /> Find Specialist
                </Button>
              </div>

              <p className="text-[10px] text-zinc-400 text-center italic">
                Disclaimer: This is an AI-generated insight for decision support only. Always consult with a qualified specialist.
              </p>
            </motion.div>
          )}

          {view === 'chat' && (
            <motion.div 
              key="chat"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4 h-[calc(100vh-180px)] flex flex-col"
            >
              <div className="flex-1 overflow-y-auto space-y-4 p-2">
                <div className="flex gap-3 max-w-[85%]">
                  <div className="w-8 h-8 bg-emerald-600 rounded-full flex items-center justify-center text-white shrink-0">
                    <Activity size={14} />
                  </div>
                  <div className="bg-white p-3 rounded-2xl rounded-tl-none border border-zinc-200 text-sm shadow-sm">
                    Hello! I'm your DiaSight assistant. How can I help you with {selectedPatient?.name}'s case?
                  </div>
                </div>
                {chatMessages.map((msg, i) => (
                  <div key={i} className={cn("flex gap-3 max-w-[85%]", msg.role === 'user' ? "ml-auto flex-row-reverse" : "")}>
                    <div className={cn("w-8 h-8 rounded-full flex items-center justify-center text-white shrink-0", msg.role === 'user' ? "bg-zinc-900" : "bg-emerald-600")}>
                      {msg.role === 'user' ? <Users size={14} /> : <Activity size={14} />}
                    </div>
                    <div className={cn(
                      "p-3 rounded-2xl text-sm shadow-sm border",
                      msg.role === 'user' ? "bg-zinc-900 text-white border-zinc-800 rounded-tr-none" : "bg-white border-zinc-200 rounded-tl-none"
                    )}>
                      {msg.text}
                    </div>
                  </div>
                ))}
                {isChatLoading && (
                  <div className="flex gap-3 max-w-[85%]">
                    <div className="w-8 h-8 bg-emerald-600 rounded-full flex items-center justify-center text-white shrink-0 animate-pulse">
                      <Activity size={14} />
                    </div>
                    <div className="bg-white p-3 rounded-2xl rounded-tl-none border border-zinc-200 text-sm shadow-sm italic text-zinc-400">
                      Thinking...
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              <div className="p-2 bg-white border border-zinc-200 rounded-2xl flex items-center gap-2 shadow-lg">
                <input 
                  className="flex-1 bg-transparent border-none focus:ring-0 text-sm px-2" 
                  placeholder="Type your question..."
                  value={chatInput}
                  onChange={e => setChatInput(e.target.value)}
                  onKeyPress={e => e.key === 'Enter' && handleChatSend()}
                />
                <Button className="h-10 w-10 p-0 rounded-xl bg-emerald-600" onClick={handleChatSend} disabled={isChatLoading || !chatInput.trim()}>
                  <Send size={18} />
                </Button>
              </div>
            </motion.div>
          )}

          {view === 'specialists' && (
            <motion.div 
              key="specialists"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-6"
            >
              <div className="space-y-2">
                <h2 className="text-2xl font-bold">Nearby Specialists</h2>
                <p className="text-sm text-zinc-500">Finding the best care centers for your patient.</p>
              </div>

              {isSearchingClinics ? (
                <div className="space-y-4">
                  {[1,2,3].map(i => (
                    <div key={i} className="h-24 bg-zinc-100 rounded-2xl animate-pulse" />
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
                  {nearbyClinics.length > 0 ? nearbyClinics.map((clinic, i) => (
                    <Card key={i} className="p-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center">
                          <MapPin size={20} />
                        </div>
                        <div>
                          <h4 className="font-bold text-sm">{clinic.title}</h4>
                          <p className="text-[10px] text-zinc-500 uppercase tracking-widest">Specialist Center</p>
                        </div>
                      </div>
                      <a href={clinic.uri} target="_blank" rel="noopener noreferrer" className="p-2 text-zinc-400 hover:text-emerald-600 transition-colors">
                        <ExternalLink size={18} />
                      </a>
                    </Card>
                  )) : (
                    <div className="text-center py-12 space-y-4">
                      <div className="w-16 h-16 bg-zinc-100 rounded-full flex items-center justify-center mx-auto text-zinc-300">
                        <MapPin size={32} />
                      </div>
                      <p className="text-zinc-500 text-sm">No specialists found nearby. Try expanding your search area.</p>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Bottom Nav */}
      {user && (
        <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-zinc-200 px-6 py-3 flex items-center justify-between z-40 max-w-md mx-auto">
          <button onClick={() => setView('dashboard')} className={cn("p-2 rounded-xl transition-colors", view === 'dashboard' ? "text-emerald-600 bg-emerald-50" : "text-zinc-400")}>
            <Activity size={24} />
          </button>
          <button onClick={() => setView('new-patient')} className={cn("p-2 rounded-xl transition-colors", view === 'new-patient' ? "text-emerald-600 bg-emerald-50" : "text-zinc-400")}>
            <Users size={24} />
          </button>
          <button onClick={() => setView('chat')} className={cn("p-2 rounded-xl transition-colors", view === 'chat' ? "text-emerald-600 bg-emerald-50" : "text-zinc-400")}>
            <MessageSquare size={24} />
          </button>
          <button onClick={() => setView('specialists')} className={cn("p-2 rounded-xl transition-colors", view === 'specialists' ? "text-emerald-600 bg-emerald-50" : "text-zinc-400")}>
            <MapPin size={24} />
          </button>
        </nav>
      )}
    </div>
  );
}
