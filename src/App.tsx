import React, { useState, useEffect, useRef } from 'react';
import { 
  Activity, 
  Brain,
  Users, 
  Plus, 
  Search, 
  Settings, 
  Shield,
  ShieldCheck,
  ChevronRight, 
  ChevronDown,
  Mail,
  Stethoscope, 
  Microscope, 
  Image as ImageIcon,
  MessageSquare,
  MapPin,
  Mic,
  ArrowLeft,
  ArrowRight,
  Check,
  Crown,
  CheckCircle2,
  Smartphone,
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
  Droplet,
  Menu,
  X,
  Twitter,
  Linkedin,
  Instagram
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
import { createCheckoutSession } from './services/paymentService';
import { checkDrugInteractions, searchDrugIndex } from './services/drugService';
import { calculateFluidTherapy } from './services/fluidService';
import { User, Patient, DiagnosticSession, ProviderType, SubscriptionStatus } from './types';
import { useAuth } from './FirebaseProvider';
import { 
  db, 
  collection, 
  query, 
  where, 
  onSnapshot, 
  orderBy, 
  addDoc,
  updateDoc,
  setDoc,
  doc,
  getDocs,
  increment,
  sendEmailVerification
} from './firebase';

// Mock Data
const MOCK_USER: User = {
  uid: '1',
  email: 'dr.kemi@example.com',
  displayName: 'Dr. Kemi Adebayo',
  providerType: 'human',
  subscriptionStatus: 'free',
  role: 'user',
  createdAt: new Date().toISOString()
};

const MOCK_PATIENTS: Patient[] = [
  { id: '1', ownerUid: '1', name: 'John Doe', age: '45', gender: 'Male', history: 'Hypertension, Type 2 Diabetes', createdAt: Date.now() - 86400000 },
  { id: '2', ownerUid: '1', name: 'Sarah Smith', age: '28', gender: 'Female', history: 'Asthma', createdAt: Date.now() - 172800000 },
];

const Logo = ({ className = "" }: { className?: string }) => (
  <div className={cn("flex items-center gap-2", className)}>
    <div className="relative w-10 h-10 flex items-center justify-center">
      <svg width="40" height="40" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Outer Border */}
        <rect x="5" y="5" width="90" height="90" rx="20" stroke="#DC2626" strokeWidth="4" fill="white"/>
        
        {/* Robot Head Structure */}
        <rect x="20" y="20" width="60" height="60" rx="15" stroke="#DC2626" strokeWidth="4" fill="white"/>
        
        {/* Antennas */}
        <circle cx="25" cy="20" r="4" fill="#DC2626"/>
        <path d="M25 20L28 25" stroke="#DC2626" strokeWidth="2"/>
        <circle cx="75" cy="20" r="4" fill="#DC2626"/>
        <path d="M75 20L72 25" stroke="#DC2626" strokeWidth="2"/>
        
        {/* Ears */}
        <rect x="15" y="40" width="5" height="20" rx="2.5" fill="#DC2626"/>
        <rect x="80" y="40" width="5" height="20" rx="2.5" fill="#DC2626"/>
        
        {/* Shield */}
        <path d="M50 30C50 30 35 34 35 45V55C35 65 50 75 50 75C50 75 65 65 65 55V45C65 34 50 30 50 30Z" fill="#DC2626"/>
        
        {/* Cross */}
        <path d="M50 42V63M39 52.5H61" stroke="white" strokeWidth="6" strokeLinecap="round"/>
        
        {/* Bottom Line */}
        <rect x="40" y="80" width="20" height="4" rx="2" fill="#DC2626"/>
      </svg>
    </div>
    <div className="font-black text-2xl tracking-tighter text-[#DC2626]">
      ClinGuard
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
        <div className="w-3 h-3 rounded-full bg-red-500" />
      </div>
      <div className="flex-1 max-w-md mx-auto h-7 bg-white rounded-md border border-zinc-200 flex items-center justify-center px-3">
        <div className="text-[10px] text-zinc-400 font-medium">clinguard.ai/dashboard</div>
      </div>
    </div>
    <div className="flex-1 bg-white p-8">
      {children}
    </div>
  </div>
);

const ComingSoonBadge = () => (
  <span className="absolute -top-3 -right-1 bg-[#EF4444] text-white text-[10px] font-black px-2.5 py-1 rounded-full shadow-lg z-10">
    Coming Soon
  </span>
);

const FAQItem = ({ question, answer }: { question: string, answer: string }) => {
  const [isOpen, setIsOpen] = useState(false);
  
  return (
    <div className="border border-zinc-200 rounded-2xl overflow-hidden bg-white">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-6 py-5 flex items-center justify-between text-left hover:bg-zinc-50 transition-colors"
      >
        <span className="font-bold text-zinc-900">{question}</span>
        <ChevronDown 
          size={20} 
          className={cn("text-zinc-400 transition-transform duration-300", isOpen && "rotate-180")} 
        />
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden"
          >
            <div className="px-6 pb-5 text-zinc-500 font-medium leading-relaxed">
              {answer}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default function App() {
  const { user: firebaseUser, loading: authLoading, signIn, logout, signUpWithEmail, signInWithEmail } = useAuth();
  const [view, setView] = useState<'landing' | 'auth' | 'dashboard' | 'patient-detail' | 'new-patient' | 'analysis' | 'chat' | 'specialists' | 'drug-insight' | 'fluid-insight' | 'safeguard' | 'pricing' | 'settings' | 'admin-dashboard'>('landing');
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [upgradeModalFeature, setUpgradeModalFeature] = useState<string>('');
  const [user, setUser] = useState<User | null>(null);
  const [providerType, setProviderType] = useState<ProviderType>('human');
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [nearbyClinics, setNearbyClinics] = useState<any[]>([]);
  const [isSearchingClinics, setIsSearchingClinics] = useState(false);
  
  // Drug Insight States
  const [drugQuery, setDrugQuery] = useState('');
  const [drugResults, setDrugResults] = useState<any>(null);
  const [drugSearchError, setDrugSearchError] = useState<string | null>(null);
  const [isSearchingDrugs, setIsSearchingDrugs] = useState(false);
  const [selectedDrugsForInteraction, setSelectedDrugsForInteraction] = useState<string[]>([]);
  const [interactionResults, setInteractionResults] = useState<any>(null);
  const [isCheckingInteractions, setIsCheckingInteractions] = useState(false);

  // Fluid Insight States
  const [fluidWeight, setFluidWeight] = useState('');
  const [fluidCondition, setFluidCondition] = useState('');
  const [fluidSpecies, setFluidSpecies] = useState('human');
  const [fluidDehydration, setFluidDehydration] = useState('0');
  const [fluidResult, setFluidResult] = useState<any>(null);
  const [isCalculatingFluid, setIsCalculatingFluid] = useState(false);
  
  // Chat States
  const [chatMessages, setChatMessages] = useState<{role: 'user' | 'model', text: string}[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Form States
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('signup');
  const [signupForm, setSignupForm] = useState({ firstName: '', lastName: '', email: '', password: '' });
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [isAuthSubmitting, setIsAuthSubmitting] = useState(false);
  const [diagnosticHistory, setDiagnosticHistory] = useState<DiagnosticSession[]>([]);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('admin') === 'true') {
      if (!firebaseUser) {
        setView('auth');
        setAuthMode('login');
      } else if (user?.role === 'admin') {
        setView('admin-dashboard');
      }
    }
  }, [firebaseUser, user?.role]);

  const checkFeatureAccess = async (feature: 'drug-insight' | 'fluid-insight' | 'safeguard' | 'analysis') => {
    if (!user) return;
    
    if (user.subscriptionStatus === 'premium') {
      setView(feature);
      return;
    }

    const usageField = feature === 'drug-insight' ? 'drugInsightUsage' : 
                      feature === 'fluid-insight' ? 'fluidInsightUsage' : 
                      feature === 'safeguard' ? 'safeGuardUsage' : 'diagnosticUsage';
    const currentUsage = (user as any)[usageField] || 0;

    if (currentUsage >= 3) {
      setUpgradeModalFeature(feature.replace('-', ' '));
      setShowUpgradeModal(true);
    } else {
      // Increment usage and set view
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        [usageField]: increment(1)
      });
      setView(feature);
    }
  };

  const handleAuthSubmit = async () => {
    setIsAuthSubmitting(true);
    setAuthError(null);
    try {
      if (authMode === 'signup') {
        if (!signupForm.email || !signupForm.password || !signupForm.firstName || !signupForm.lastName) {
          throw new Error('All fields are required');
        }
        await signUpWithEmail(signupForm.email, signupForm.password, signupForm.firstName, signupForm.lastName, providerType);
        alert('Verification email sent! Please check your inbox.');
      } else {
        if (!loginForm.email || !loginForm.password) {
          throw new Error('Email and password are required');
        }
        await signInWithEmail(loginForm.email, loginForm.password);
      }
      setView('dashboard');
    } catch (error: any) {
      console.error('Auth error:', error);
      setAuthError(error.message || 'An error occurred during authentication');
    } finally {
      setIsAuthSubmitting(false);
    }
  };
  const [newPatient, setNewPatient] = useState<Partial<Patient>>({ name: '', age: '', gender: '', history: '', photo: '' });
  const [symptoms, setSymptoms] = useState('');
  const [labs, setLabs] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [video, setVideo] = useState<string | null>(null);

  useEffect(() => {
    if (firebaseUser) {
      // Listen to user document for real-time updates (credits, role, etc.)
      const userRef = doc(db, 'users', firebaseUser.uid);
      const unsubscribeUser = onSnapshot(userRef, (snapshot) => {
        if (snapshot.exists()) {
          setUser(snapshot.data() as User);
        } else {
          // If user doc doesn't exist yet, create it with defaults
          const newUser: User = {
            uid: firebaseUser.uid,
            email: firebaseUser.email || '',
            displayName: firebaseUser.displayName || 'Doctor',
            providerType: providerType,
            subscriptionStatus: 'free',
            role: firebaseUser.email === 'drjoebolu@gmail.com' ? 'admin' : 'user',
            createdAt: new Date().toISOString(),
            aiCreditsUsed: 0,
            diagnosticUsage: 0,
            drugInsightUsage: 0,
            fluidInsightUsage: 0,
            safeGuardUsage: 0,
            lastActive: new Date().toISOString()
          };
          setDoc(userRef, newUser);
          setUser(newUser);
        }
      });

      // Fetch patients
      const q = query(
        collection(db, 'patients'),
        where('ownerUid', '==', firebaseUser.uid),
        orderBy('createdAt', 'desc')
      );

      const unsubscribePatients = onSnapshot(q, (snapshot: any) => {
        const patientData = snapshot.docs.map((doc: any) => ({
          id: doc.id,
          ...doc.data()
        }));
        setPatients(patientData);
      }, (error: any) => {
        console.error("Error fetching patients:", error);
      });

      return () => {
        unsubscribeUser();
        unsubscribePatients();
      };
    } else {
      setUser(null);
      setPatients([]);
    }
  }, [firebaseUser, providerType]);

  useEffect(() => {
    if (firebaseUser && selectedPatient) {
      const q = query(
        collection(db, 'diagnostics'),
        where('patientId', '==', selectedPatient.id),
        orderBy('timestamp', 'desc')
      );

      const unsubscribeHistory = onSnapshot(q, (snapshot: any) => {
        const historyData = snapshot.docs.map((doc: any) => ({
          id: doc.id,
          ...doc.data()
        }));
        setDiagnosticHistory(historyData);
      }, (error: any) => {
        console.error("Error fetching diagnostic history:", error);
      });

      return () => unsubscribeHistory();
    } else {
      setDiagnosticHistory([]);
    }
  }, [firebaseUser, selectedPatient]);

  useEffect(() => {
    if (firebaseUser) {
      if (view === 'auth' || view === 'landing') {
        setView('dashboard');
      }
    } else {
      if (view !== 'auth' && view !== 'landing') {
        setView('landing');
      }
    }
  }, [firebaseUser, view]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleUpgrade = async (plan: 'monthly' | 'yearly' = 'monthly') => {
    if (!firebaseUser) {
      setView('auth');
      return;
    }
    try {
      const session = await createCheckoutSession(firebaseUser.uid, firebaseUser.email || '', plan);
      window.location.href = session.url;
    } catch (error) {
      console.error('Upgrade error:', error);
      alert('Failed to start upgrade process. Please try again.');
    }
  };

  const incrementAICredits = async () => {
    if (!user) return;
    try {
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        aiCreditsUsed: increment(1),
        lastActive: new Date().toISOString()
      });
      // Update local state
      setUser(prev => prev ? { ...prev, aiCreditsUsed: (prev.aiCreditsUsed || 0) + 1 } : null);
    } catch (error) {
      console.error("Error incrementing AI credits:", error);
    }
  };

  const handleDrugSearch = async () => {
    if (!drugQuery || !user) return;
    setIsSearchingDrugs(true);
    setDrugSearchError(null);
    try {
      const results = await searchDrugIndex(drugQuery);
      setDrugResults(results);
      
      // Log search
      await addDoc(collection(db, 'drugInsights'), {
        ownerUid: user.uid,
        query: drugQuery,
        timestamp: new Date().toISOString()
      });

      await incrementAICredits();
    } catch (error: any) {
      console.error(error);
      setDrugSearchError(error.message || 'Drug not found in index');
      setDrugResults(null);
    } finally {
      setIsSearchingDrugs(false);
    }
  };

  const handleCheckInteractions = async () => {
    if (selectedDrugsForInteraction.length < 2) return;
    setIsCheckingInteractions(true);
    try {
      const results = await checkDrugInteractions(selectedDrugsForInteraction);
      setInteractionResults(results);
      
      // Log interaction check
      if (user) {
        await addDoc(collection(db, 'drugInsights'), {
          ownerUid: user.uid,
          drugIds: selectedDrugsForInteraction,
          interactionResults: results,
          timestamp: new Date().toISOString()
        });
        await incrementAICredits();
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsCheckingInteractions(false);
    }
  };

  const handleFluidCalculate = async () => {
    if (!fluidWeight || !fluidCondition || !user) return;
    setIsCalculatingFluid(true);
    try {
      const result = await calculateFluidTherapy(
        parseFloat(fluidWeight),
        fluidCondition,
        fluidSpecies,
        parseFloat(fluidDehydration)
      );
      setFluidResult(result);

      // Log calculation
      await addDoc(collection(db, 'fluidInsights'), {
        ownerUid: user.uid,
        patientWeight: parseFloat(fluidWeight),
        condition: fluidCondition,
        fluidType: fluidSpecies,
        calculatedVolume: result.total24h,
        dosingOutput: result,
        timestamp: new Date().toISOString()
      });
      await incrementAICredits();
    } catch (error) {
      console.error(error);
    } finally {
      setIsCalculatingFluid(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-red-200 border-t-red-600 rounded-full animate-spin" />
          <p className="text-zinc-500 font-medium animate-pulse">Initializing ClinGuard...</p>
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
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-zinc-100 px-6 py-4 max-w-7xl mx-auto w-full">
        <div className="flex items-center justify-between">
          <Logo />
          
          {/* Desktop Links */}
          <div className="hidden md:flex items-center gap-8 text-sm font-bold text-zinc-600">
            <a href="#" className="hover:text-[#DC2626] transition-colors">Home</a>
            <a href="#about" className="hover:text-[#DC2626] transition-colors">About</a>
            <a href="#features" className="hover:text-[#DC2626] transition-colors">Features</a>
            <a href="#pricing" className="hover:text-[#DC2626] transition-colors">Pricing</a>
            <a href="#faq" className="hover:text-[#DC2626] transition-colors">Help</a>
          </div>

          <div className="flex items-center gap-4">
            {/* Desktop Auth */}
            <div className="hidden md:flex items-center gap-4">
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
                    className="bg-[#DC2626] text-white px-6 py-2.5 rounded-full text-sm font-bold hover:bg-[#B91C1C] transition-all shadow-lg shadow-red-100"
                  >
                    Dashboard
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => {
                      setAuthMode('login');
                      setView('auth');
                    }}
                    className="text-[#DC2626] border border-[#DC2626] px-6 py-2.5 rounded-full text-sm font-bold hover:bg-red-50 transition-all"
                  >
                    Log In
                  </button>
                  <button 
                    onClick={() => {
                      setAuthMode('signup');
                      setView('auth');
                    }}
                    className="bg-[#DC2626] text-white px-6 py-2.5 rounded-full text-sm font-bold hover:bg-[#B91C1C] transition-all shadow-lg shadow-red-100"
                  >
                    Sign Up
                  </button>
                </div>
              )}
            </div>

            {/* Mobile Menu Button */}
            <button 
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden p-2 text-zinc-600 hover:text-[#DC2626] transition-colors"
            >
              {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile Menu Overlay */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden overflow-hidden bg-white border-t border-zinc-100 mt-4"
            >
              <div className="flex flex-col py-6 gap-6">
                <a 
                  href="#" 
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="text-lg font-bold text-zinc-600 hover:text-[#DC2626] transition-colors"
                >
                  Home
                </a>
                <a 
                  href="#about" 
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="text-lg font-bold text-zinc-600 hover:text-[#DC2626] transition-colors"
                >
                  About
                </a>
                <a 
                  href="#features" 
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="text-lg font-bold text-zinc-600 hover:text-[#DC2626] transition-colors"
                >
                  Features
                </a>
                <a 
                  href="#pricing" 
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="text-lg font-bold text-zinc-600 hover:text-[#DC2626] transition-colors"
                >
                  Pricing
                </a>
                <a 
                  href="#faq" 
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="text-lg font-bold text-zinc-600 hover:text-[#DC2626] transition-colors"
                >
                  Help
                </a>
                <div className="pt-6 border-t border-zinc-100 flex flex-col gap-4">
                  {firebaseUser ? (
                    <>
                      <div className="flex items-center gap-3 px-2">
                        <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center text-[#DC2626] font-bold">
                          {firebaseUser.displayName?.[0] || 'D'}
                        </div>
                        <div className="flex flex-col">
                          <span className="text-sm font-bold text-zinc-900">{firebaseUser.displayName}</span>
                          <span className="text-xs text-zinc-500">{firebaseUser.email}</span>
                        </div>
                      </div>
                      <button 
                        onClick={() => {
                          setView('dashboard');
                          setIsMobileMenuOpen(false);
                        }}
                        className="w-full bg-[#DC2626] text-white py-4 rounded-2xl font-bold shadow-lg shadow-red-100"
                      >
                        Go to Dashboard
                      </button>
                      <button 
                        onClick={() => {
                          logout();
                          setIsMobileMenuOpen(false);
                        }}
                        className="w-full text-zinc-500 font-bold py-2"
                      >
                        Logout
                      </button>
                    </>
                  ) : (
                    <>
                      <button 
                        onClick={() => {
                          setAuthMode('signup');
                          setView('auth');
                          setIsMobileMenuOpen(false);
                        }}
                        className="w-full bg-[#DC2626] text-white py-4 rounded-2xl font-bold shadow-lg shadow-red-100"
                      >
                        Sign Up Free
                      </button>
                      <button 
                        onClick={() => {
                          setAuthMode('login');
                          setView('auth');
                          setIsMobileMenuOpen(false);
                        }}
                        className="w-full text-[#DC2626] font-bold py-2"
                      >
                        Log In
                      </button>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 md:pt-40 pb-20 md:pb-24 px-6 bg-[#F8FAF9] overflow-hidden">
        <div className="max-w-7xl mx-auto flex flex-col items-center text-center">
          <div className="bg-red-50 text-[#DC2626] px-4 py-1.5 rounded-full text-xs font-black tracking-wide mb-8">
            AI-powered Clinical Safety Platform for Healthcare Providers
          </div>
          
          <h1 className="text-4xl md:text-7xl font-black text-zinc-900 tracking-tight max-w-5xl leading-[1.1] mb-8">
            Smarter Diagnostics. <br className="hidden md:block" />
            Faster & Safer Decisions. <span className="text-[#DC2626]">Better Outcomes.</span>
          </h1>
          
          <p className="text-base md:text-xl text-zinc-500 max-w-3xl mb-12 leading-relaxed">
            Input symptoms, labs, or imaging — and get real-time AI-powered diagnostic
            insights. No procedure begins until every box is checked.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 mb-12">
            <button 
              onClick={() => {
                if (firebaseUser) {
                  setView('dashboard');
                } else {
                  setView('auth');
                }
              }}
              className="bg-gradient-to-r from-red-400 to-[#DC2626] text-white px-8 md:px-10 py-4 rounded-full text-base md:text-lg font-bold hover:opacity-90 transition-all shadow-xl shadow-red-200 flex items-center justify-center gap-2"
            >
              {firebaseUser ? 'Go to Dashboard' : 'Get Started Free'} <ArrowRight size={20} />
            </button>
            <div className="relative inline-block">
              <button className="w-full bg-white text-zinc-900 border border-zinc-200 px-8 md:px-10 py-4 rounded-full text-base md:text-lg font-bold hover:bg-zinc-50 transition-all flex items-center justify-center gap-2">
                <Smartphone size={20} /> Download App
              </button>
              <ComingSoonBadge />
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-6 text-xs md:text-sm font-bold text-zinc-400 mb-20">
            <span className="flex items-center gap-1.5">✓ Free forever plan</span>
            <span className="flex items-center gap-1.5">✓ No credit card needed</span>
            <span className="flex items-center gap-1.5">✓ Works in your browser</span>
          </div>

          <motion.div
            initial={{ y: 60, opacity: 0 }}
            whileInView={{ y: 0, opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="w-full px-2 md:px-0"
          >
            <BrowserMockup>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 h-full p-4 md:p-0">
                <div className="md:col-span-2 space-y-4 md:space-y-6">
                  <h3 className="text-center text-zinc-500 font-bold text-base md:text-lg mb-2 md:mb-4">Recent Patients</h3>
                  <div className="space-y-3 md:space-y-4">
                    <div className="p-4 md:p-5 bg-white border border-zinc-100 rounded-2xl shadow-sm flex justify-between items-start">
                      <div>
                        <h4 className="font-bold text-zinc-800 text-base md:text-lg">Aisha M., 34F</h4>
                        <p className="text-zinc-400 text-xs md:text-sm">Malaria suspected</p>
                      </div>
                      <span className="text-zinc-400 text-[10px] md:text-xs font-medium">2 min ago</span>
                    </div>
                    <div className="p-4 md:p-5 bg-white border border-zinc-100 rounded-2xl shadow-sm flex justify-between items-start">
                      <div>
                        <h4 className="font-bold text-zinc-800 text-base md:text-lg">Rex (Canine, 5yr)</h4>
                        <p className="text-zinc-400 text-xs md:text-sm">Tick fever - pending labs</p>
                      </div>
                      <span className="text-zinc-400 text-[10px] md:text-xs font-medium">18 min ago</span>
                    </div>
                    <div className="hidden sm:flex p-4 md:p-5 bg-white border border-zinc-100 rounded-2xl shadow-sm justify-between items-start">
                      <div>
                        <h4 className="font-bold text-zinc-800 text-base md:text-lg">Emeka O., 61M</h4>
                        <p className="text-zinc-400 text-xs md:text-sm">Hypertension follow-up</p>
                      </div>
                      <span className="text-zinc-400 text-[10px] md:text-xs font-medium">1 hr ago</span>
                    </div>
                  </div>
                </div>
                <div className="md:col-span-1">
                  <div className="h-full bg-[#EF4444] rounded-[1.5rem] md:rounded-[2rem] p-6 md:p-8 text-white flex flex-col items-center justify-center text-center space-y-4 md:space-y-6 shadow-xl">
                    <div className="space-y-1">
                      <p className="text-xs md:text-sm font-bold opacity-90 uppercase tracking-wider">AI Diagnosis</p>
                      <h4 className="text-xl md:text-2xl font-black tracking-tight">Plasmodium falciparum</h4>
                      <p className="text-xs md:text-sm font-bold opacity-90">Confidence: 94%</p>
                    </div>
                    
                    <div className="mt-auto w-full bg-white/20 backdrop-blur-sm rounded-xl md:rounded-2xl p-3 md:p-4 border border-white/10">
                      <p className="text-[10px] md:text-xs font-bold leading-relaxed">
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

      {/* Why ClinGuard Section */}
      <section id="features" className="py-20 md:py-32 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col items-center text-center mb-16 space-y-4">
            <div className="bg-red-50 text-[#DC2626] px-4 py-1.5 rounded-full text-xs font-black tracking-wide">
              Why ClinGuard
            </div>
            <h2 className="text-3xl md:text-5xl font-black text-zinc-900 tracking-tight max-w-4xl">
              Everything you need for smarter clinical decisions
            </h2>
            <p className="text-base md:text-lg text-zinc-500 font-medium max-w-2xl">
              From AI-powered diagnostics to drug checks and fluid calculations — all in your browser.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
            {[
              { 
                title: "AI Diagnostic Engine", 
                desc: "Input symptoms, labs, or imaging and receive ranked differential diagnoses powered by advanced AI — in seconds.", 
                icon: <Brain size={24} className="text-[#DC2626]" /> 
              },
              { 
                title: "Drug Insight", 
                desc: "Search a comprehensive drug index and check interactions across human and veterinary medications with clear severity labels.", 
                icon: <Pill size={24} className="text-[#DC2626]" /> 
              },
              { 
                title: "Fluid Insight", 
                desc: "Calculate fluid therapy volumes and emergency dosing based on patient weight, condition, and species — with step-by-step guides.", 
                icon: <Droplet size={24} className="text-[#DC2626]" /> 
              },
              { 
                title: "Surgical SafeGuard", 
                desc: "Pre-procedure structured safety checklists to reduce errors and improve patient outcomes.", 
                icon: <ShieldCheck size={24} className="text-[#DC2626]" /> 
              }
            ].map((feature, i) => (
              <div key={i} className="p-8 md:p-10 bg-zinc-50/30 rounded-[2rem] border border-zinc-100 flex flex-col items-start text-left space-y-6 transition-all hover:bg-white hover:shadow-xl hover:border-red-100 group">
                <div className="w-12 h-12 bg-red-50 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                  {feature.icon}
                </div>
                <div className="space-y-3">
                  <h3 className="text-xl font-black text-zinc-900">{feature.title}</h3>
                  <p className="text-zinc-500 leading-relaxed font-medium">{feature.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="py-20 md:py-32 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div className="space-y-8">
              <div className="bg-red-50 text-[#DC2626] px-4 py-1.5 rounded-full text-xs font-black tracking-wide inline-block">
                Our Mission
              </div>
              <h2 className="text-3xl md:text-5xl font-black text-zinc-900 tracking-tight leading-[1.1]">
                Bridging the gap in <span className="text-[#DC2626]">clinical decision support.</span>
              </h2>
              <div className="space-y-6 text-base md:text-lg text-zinc-600 font-medium leading-relaxed">
                <p>
                  ClinGuard's core mission is to provide structure where systems have failed clinicians. It does this through four integrated modules: AI Diagnostic Engine, Drug Insight, Fluid Insight, and SafeGuard — a patient safety and clinical checklist system.
                </p>
                <p>
                  The platform targets the critical gap between free generic AI tools like ChatGPT and expensive global platforms like UpToDate, delivering purpose-built, Africa-first clinical decision support at an accessible price point.
                </p>
              </div>
              
              <div className="flex flex-wrap gap-4 pt-4">
                <div className="flex items-center gap-2 bg-zinc-50 px-4 py-2 rounded-full border border-zinc-100">
                  <div className="w-2 h-2 bg-[#DC2626] rounded-full animate-pulse" />
                  <span className="text-xs font-black text-zinc-900 uppercase tracking-wider">Africa-First Design</span>
                </div>
                <div className="flex items-center gap-2 bg-zinc-50 px-4 py-2 rounded-full border border-zinc-100">
                  <div className="w-2 h-2 bg-[#DC2626] rounded-full animate-pulse" />
                  <span className="text-xs font-black text-zinc-900 uppercase tracking-wider">Purpose-Built Modules</span>
                </div>
              </div>
            </div>
            
            <div className="relative">
              <div className="absolute -inset-4 bg-red-50 rounded-[3rem] -rotate-2" />
              <div className="relative bg-white border border-zinc-200 rounded-[2.5rem] p-8 md:p-12 shadow-2xl space-y-8">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-red-100 rounded-2xl flex items-center justify-center text-[#DC2626]">
                    <ShieldCheck size={28} />
                  </div>
                  <div>
                    <h4 className="font-black text-zinc-900">SafeGuard System</h4>
                    <p className="text-sm text-zinc-500 font-bold">Clinical Safety & Checklists</p>
                  </div>
                </div>
                
                <div className="space-y-4">
                  {[
                    "Pre-op Safety Checklists",
                    "Emergency Protocol Verification",
                    "Drug Dose Double-Check",
                    "Clinical Handover Structure"
                  ].map((item, i) => (
                    <div key={i} className="flex items-center gap-3 p-4 bg-zinc-50 rounded-2xl border border-zinc-100">
                      <div className="w-6 h-6 bg-white rounded-full flex items-center justify-center shadow-sm">
                        <Check size={14} className="text-green-600" />
                      </div>
                      <span className="text-sm font-bold text-zinc-700">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20 md:py-32 bg-zinc-50/50">
        <div className="max-w-7xl mx-auto px-6 flex flex-col items-center text-center mb-12 md:mb-16 space-y-4">
          <div className="bg-red-50 text-[#DC2626] px-4 py-1.5 rounded-full text-xs font-black tracking-wide">
            Pricing
          </div>
          <h2 className="text-3xl md:text-5xl font-black text-zinc-900 tracking-tight">Simple, transparent pricing</h2>
          <p className="text-base md:text-lg text-zinc-500 font-medium">Less than the cost of one patient consultation. Cancel or pause anytime.</p>
          
          {/* Billing Toggle */}
          <div className="flex items-center gap-4 mt-8 bg-white p-1.5 rounded-full border border-zinc-200 shadow-sm">
            <button 
              onClick={() => setBillingCycle('monthly')}
              className={cn(
                "px-6 py-2 rounded-full text-sm font-bold transition-all",
                billingCycle === 'monthly' ? "bg-[#DC2626] text-white shadow-lg" : "text-zinc-500 hover:text-zinc-900"
              )}
            >
              Monthly
            </button>
            <button 
              onClick={() => setBillingCycle('yearly')}
              className={cn(
                "px-6 py-2 rounded-full text-sm font-bold transition-all flex items-center gap-2",
                billingCycle === 'yearly' ? "bg-[#DC2626] text-white shadow-lg" : "text-zinc-500 hover:text-zinc-900"
              )}
            >
              Yearly <span className="text-[10px] bg-red-100 text-red-600 px-1.5 py-0.5 rounded-full">Save 16%</span>
            </button>
          </div>
        </div>
        
        <div className="max-w-5xl mx-auto px-6 grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
          {/* Free Plan */}
          <div className="p-8 md:p-10 bg-white rounded-[2rem] border border-zinc-200 shadow-sm flex flex-col space-y-8">
            <div className="space-y-4">
              <h3 className="text-2xl font-black text-zinc-900">Free</h3>
              <div className="flex items-baseline gap-2">
                <span className="text-5xl font-black text-zinc-900">₦0</span>
                <span className="text-zinc-400 font-bold">forever</span>
              </div>
            </div>
            
            <ul className="space-y-4 text-zinc-600 font-medium text-sm flex-grow">
              <li className="flex items-center gap-3">
                <Check size={18} className="text-red-500" />
                <span>3 patients (1 diagnosis/patient)</span>
              </li>
              <li className="flex items-center gap-3">
                <Check size={18} className="text-red-500" />
                <span>Basic AI diagnosis</span>
              </li>
              <li className="flex items-center gap-3">
                <Check size={18} className="text-red-500" />
                <span>Drug Index search</span>
              </li>
              <li className="flex items-center gap-3">
                <Check size={18} className="text-red-500" />
                <span>Basic Fluid Insight</span>
              </li>
              <li className="flex items-center gap-3">
                <Check size={18} className="text-red-500" />
                <span>3 basic procedure checklists</span>
              </li>
            </ul>

            <button 
              onClick={() => {
                if (firebaseUser) {
                  setView('dashboard');
                } else {
                  setView('auth');
                }
              }}
              className="w-full border border-zinc-200 text-zinc-900 py-4 rounded-full font-black hover:bg-zinc-50 transition-all"
            >
              Get Started Free
            </button>
          </div>

          {/* Premium Plan */}
          <div className="relative p-8 md:p-10 bg-white rounded-[2rem] border-2 border-[#DC2626] shadow-xl flex flex-col space-y-8">
            <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-[#EF4444] text-white px-4 py-1.5 rounded-full text-xs font-black flex items-center gap-1.5 shadow-lg whitespace-nowrap">
              <Crown size={14} /> Most Popular
            </div>
            
            <div className="space-y-4">
              <h3 className="text-2xl font-black text-zinc-900">Premium</h3>
              <div className="flex flex-col gap-1">
                <div className="flex items-baseline gap-2">
                  <span className="text-5xl font-black text-zinc-900">
                    {billingCycle === 'monthly' ? '₦3,500' : '₦35,000'}
                  </span>
                  <span className="text-zinc-400 font-bold">/{billingCycle === 'monthly' ? 'month' : 'year'}</span>
                </div>
                {billingCycle === 'yearly' && (
                  <p className="text-xs font-bold text-red-600">Save ₦7,000 annually compared to monthly</p>
                )}
              </div>
            </div>
            
            <ul className="space-y-4 text-zinc-600 font-medium text-sm flex-grow">
              <li className="flex items-center gap-3">
                <Check size={18} className="text-red-500" />
                <span>Unlimited patients</span>
              </li>
              <li className="flex items-center gap-3">
                <Check size={18} className="text-red-500" />
                <span>Full Drug Interaction Checker</span>
              </li>
              <li className="flex items-center gap-3">
                <Check size={18} className="text-red-500" />
                <span>Advanced Fluid & Emergency Dosing</span>
              </li>
              <li className="flex items-center gap-3">
                <Check size={18} className="text-red-500" />
                <span>Imaging upload</span>
              </li>
              <li className="flex items-center gap-3">
                <Check size={18} className="text-red-500" />
                <span>Export reports as PDF</span>
              </li>
              <li className="flex items-center gap-3">
                <Check size={18} className="text-red-500" />
                <span>Priority support</span>
              </li>
            </ul>

            <button 
              onClick={() => {
                if (firebaseUser) {
                  handleUpgrade(billingCycle);
                } else {
                  setView('auth');
                }
              }}
              className="w-full bg-[#EF4444] text-white py-4 rounded-full font-black hover:bg-[#dc2626] transition-all shadow-lg shadow-red-100"
            >
              Upgrade to Premium
            </button>
          </div>
        </div>

        <div className="mt-12 text-center">
          <p className="text-zinc-400 font-bold text-sm">First 100 users get Premium free for 1 month 🎊</p>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-20 md:py-32 bg-white">
        <div className="max-w-3xl mx-auto px-6">
          <div className="flex flex-col items-center text-center mb-16 space-y-4">
            <div className="bg-red-50 text-[#DC2626] px-4 py-1.5 rounded-full text-xs font-black tracking-wide">
              Help & FAQ
            </div>
            <h2 className="text-3xl md:text-5xl font-black text-zinc-900 tracking-tight">
              Frequently asked questions
            </h2>
          </div>

          <div className="space-y-4">
            <FAQItem 
              question="What is ClinGuard?" 
              answer="ClinGuard is an advanced clinical decision support tool that uses artificial intelligence to help healthcare providers analyze symptoms, lab results, and medical imaging for faster, more accurate diagnostics." 
            />
            <FAQItem 
              question="Is it free to use?" 
              answer="Yes, we offer a generous 'Free Forever' plan for all practitioners with limited functionalities. You have enough room to rest the system before subscribing to the Premium plan." 
            />
            <FAQItem 
              question="Who is this for?" 
              answer="ClinGuard is designed for doctors, nurses, clinical officers, and veterinary professionals who want to enhance their diagnostic speed and accuracy using modern AI tools." 
            />
            <FAQItem 
              question="Is my patient data safe?" 
              answer="Absolutely. We prioritize patient privacy and data security. ClinGuard is built with HIPAA, GDPR, and NDPR compliance in mind, ensuring your data is encrypted and remains under your control." 
            />
            <FAQItem 
              question="What AI model does it use?" 
              answer="We use state-of-the-art large language models, including Gemini 3.1 Pro, specifically fine-tuned and prompted for clinical reasoning and medical knowledge retrieval." 
            />
            <FAQItem 
              question="Can I use it for veterinary patients?" 
              answer="Yes! ClinGuard includes specialized modules for veterinary medicine, including species-specific fluid therapy calculations and diagnostic insights for common animal conditions." 
            />
          </div>

          <div className="mt-16 p-8 md:p-10 bg-zinc-50/50 rounded-[2rem] border border-zinc-100 text-center space-y-4">
            <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center mx-auto shadow-sm border border-zinc-100">
              <Mail className="text-[#DC2626]" size={24} />
            </div>
            <h3 className="text-xl font-black text-zinc-900">Still have questions?</h3>
            <p className="text-zinc-500 font-medium">
              Reach out at <a href="mailto:support@clinguard.com" className="text-[#DC2626] hover:underline">support@clinguard.com</a>
            </p>
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="bg-[#DC2626] py-20 px-6 text-center">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="space-y-4">
            <h2 className="text-4xl md:text-5xl font-black text-white tracking-tight">
              Ready to get started?
            </h2>
            <p className="text-white/90 text-lg md:text-xl font-medium max-w-2xl mx-auto leading-relaxed">
              Join thousands of healthcare providers using AI-powered diagnostics. Free forever plan available.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <button 
              onClick={() => firebaseUser ? setView('dashboard') : setView('auth')}
              className="w-full sm:w-auto bg-white text-zinc-900 px-10 py-4 rounded-full text-lg font-bold hover:bg-zinc-50 transition-all shadow-lg"
            >
              Create Free Account
            </button>
            <button 
              onClick={() => firebaseUser ? setView('dashboard') : setView('auth')}
              className="w-full sm:w-auto bg-transparent text-white border-2 border-white/30 px-10 py-4 rounded-full text-lg font-bold hover:bg-white/10 transition-all"
            >
              Log In
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-6 text-center border-t border-zinc-100 space-y-4">
        <div className="flex items-center justify-center gap-6 text-sm font-bold text-zinc-400">
          <a href="#" className="hover:text-[#DC2626] transition-colors">Home</a>
          <a href="#about" className="hover:text-[#DC2626] transition-colors">About</a>
          <a href="#features" className="hover:text-[#DC2626] transition-colors">Features</a>
          <a href="#pricing" className="hover:text-[#DC2626] transition-colors">Pricing</a>
          <a href="#faq" className="hover:text-[#DC2626] transition-colors">Help</a>
        </div>
        <p className="text-zinc-500 text-sm font-medium">
          © 2026 ClinGuard — All rights reserved. For clinical decision support only.
        </p>
      </footer>
    </motion.div>
  );

  const AuthPage = () => (
    <motion.div 
      key="auth"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="min-h-screen flex flex-col items-center justify-center px-6 py-12 bg-red-50/30 relative"
    >
      <button 
        onClick={() => setView('landing')}
        className="absolute top-8 left-8 flex items-center gap-2 text-zinc-500 font-bold hover:text-red-600 transition-colors"
      >
        <ArrowLeft size={20} /> Back to Home
      </button>
      <div className="w-full max-w-md bg-white rounded-[3rem] shadow-2xl border border-red-100 relative">
        <div className="p-10 space-y-8">
          <div className="text-center space-y-2">
            <h2 className="text-3xl font-black tracking-tight">
              {authMode === 'signup' ? 'Welcome to ClinGuard' : 'Welcome Back'}
            </h2>
            <p className="text-zinc-500 font-medium">
              {authMode === 'signup' ? 'Join thousands of providers worldwide.' : 'Log in to your account to continue.'}
            </p>
          </div>

        <div className="space-y-6">
          {authMode === 'signup' && (
            <div className="space-y-1.5">
              <label className="text-xs font-black text-zinc-400 uppercase tracking-widest ml-1">Provider Type</label>
              <div className="relative w-full h-14 bg-zinc-100 rounded-2xl p-1 flex items-center overflow-hidden">
                <div 
                  className={cn(
                    "absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-xl transition-all duration-300 ease-out z-0 shadow-sm bg-red-500",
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
          )}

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
              <span className="bg-white px-2 text-zinc-400 font-black tracking-widest">
                or {authMode === 'signup' ? 'Sign Up' : 'Log In'} with Email
              </span>
            </div>
          </div>

          <div className="space-y-4">
            {authError && (
              <div className="p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3 text-red-600 text-sm font-bold">
                <AlertCircle size={18} />
                {authError}
              </div>
            )}
            {authMode === 'signup' && (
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
            )}
            <Input 
              label="Email Address" 
              type="email" 
              placeholder="jane@clinic.com"
              value={authMode === 'signup' ? signupForm.email : loginForm.email}
              onChange={(e) => {
                if (authMode === 'signup') {
                  setSignupForm({ ...signupForm, email: e.target.value });
                } else {
                  setLoginForm({ ...loginForm, email: e.target.value });
                }
              }}
            />
            <Input 
              label="Password" 
              type="password" 
              placeholder="••••••••"
              value={authMode === 'signup' ? signupForm.password : loginForm.password}
              onChange={(e) => {
                if (authMode === 'signup') {
                  setSignupForm({ ...signupForm, password: e.target.value });
                } else {
                  setLoginForm({ ...loginForm, password: e.target.value });
                }
              }}
            />
            <div className="space-y-3">
              <Button 
                onClick={handleAuthSubmit}
                loading={isAuthSubmitting}
                className="w-full h-14 text-lg bg-[#DC2626] hover:bg-[#B91C1C]"
              >
                {authMode === 'signup' ? 'Create Account' : 'Log In'}
              </Button>
              <div className="flex flex-col items-center gap-2">
                <p className="text-sm text-zinc-500 font-medium">
                  {authMode === 'signup' ? (
                    <>
                      Already have an account? <button onClick={() => { setAuthMode('login'); setAuthError(null); }} className="text-[#DC2626] font-bold hover:underline">Log In</button>
                    </>
                  ) : (
                    <>
                      Don't have an account? <button onClick={() => { setAuthMode('signup'); setAuthError(null); }} className="text-[#DC2626] font-bold hover:underline">Sign Up</button>
                    </>
                  )}
                </p>
                {authMode === 'login' && (
                  <button className="text-xs text-zinc-400 font-bold hover:text-zinc-600 transition-colors uppercase tracking-widest">
                    Forgot Password?
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </motion.div>
  );

  const AdminDashboard = () => {
    const [allUsers, setAllUsers] = useState<User[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [stats, setStats] = useState({
      totalUsers: 0,
      totalCredits: 0,
      premiumUsers: 0,
      totalPatients: 0,
      totalDiagnostics: 0
    });

    useEffect(() => {
      const fetchStats = async () => {
        try {
          const usersSnap = await getDocs(collection(db, 'users'));
          const usersData = usersSnap.docs.map(doc => doc.data() as User);
          setAllUsers(usersData);
          
          const patientsSnap = await getDocs(collection(db, 'patients'));
          const diagnosticsSnap = await getDocs(collection(db, 'diagnostics'));
          
          const totalCredits = usersData.reduce((acc, u) => acc + (u.aiCreditsUsed || 0), 0);
          const premiumUsers = usersData.filter(u => u.subscriptionStatus === 'premium').length;
          
          setStats({
            totalUsers: usersData.length,
            totalCredits,
            premiumUsers,
            totalPatients: patientsSnap.size,
            totalDiagnostics: diagnosticsSnap.size
          });
        } catch (error) {
          console.error("Error fetching stats for admin:", error);
        } finally {
          setIsLoading(false);
        }
      };

      fetchStats();
    }, []);

    const estimatedCosts = {
      gemini: (stats.totalCredits * 0.0001).toFixed(4),
      storage: ((stats.totalUsers + stats.totalPatients + stats.totalDiagnostics) * 0.00005).toFixed(4),
      total: ((stats.totalCredits * 0.0001) + ((stats.totalUsers + stats.totalPatients + stats.totalDiagnostics) * 0.00005)).toFixed(4)
    };

    if (isLoading) {
      return (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-4 border-red-200 border-t-red-600 rounded-full animate-spin" />
        </div>
      );
    }

    return (
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-8 pb-20"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button 
              variant="outline" 
              className="rounded-full w-10 h-10 p-0"
              onClick={() => setView('settings')}
            >
              <ArrowLeft size={18} />
            </Button>
            <div className="space-y-1">
              <h2 className="text-2xl font-black tracking-tight text-zinc-900">Admin Panel</h2>
              <p className="text-sm text-zinc-500 font-medium">System-wide usage and user analytics.</p>
            </div>
          </div>
          <div className="bg-red-100 text-[#DC2626] px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-2">
            <Shield size={14} /> Admin Access
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="p-6 space-y-2">
            <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Total Users</p>
            <h3 className="text-3xl font-black text-zinc-900">{stats.totalUsers}</h3>
            <p className="text-xs text-zinc-500 font-medium">{stats.premiumUsers} Premium Users</p>
          </Card>
          <Card className="p-6 space-y-2">
            <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">AI Credits Used</p>
            <h3 className="text-3xl font-black text-red-600">{stats.totalCredits}</h3>
            <p className="text-xs text-zinc-500 font-medium">Total tokens/calls across all users</p>
          </Card>
          <Card className="p-6 space-y-2">
            <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Avg Usage/User</p>
            <h3 className="text-3xl font-black text-zinc-900">
              {stats.totalUsers > 0 ? (stats.totalCredits / stats.totalUsers).toFixed(1) : 0}
            </h3>
            <p className="text-xs text-zinc-500 font-medium">Credits per registered provider</p>
          </Card>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="p-6 space-y-4 border-red-100 bg-red-50/30">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-zinc-900 uppercase tracking-widest">Infrastructure & Billing</h3>
              <div className="bg-red-500 text-white px-2 py-0.5 rounded text-[8px] font-black uppercase">Live Estimates</div>
            </div>
            <div className="space-y-3">
              <div className="flex justify-between items-center text-sm">
                <span className="text-zinc-500 font-medium">Gemini API (AI Credits)</span>
                <span className="font-bold text-zinc-900">₦{estimatedCosts.gemini}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-zinc-500 font-medium">Firestore Storage ({stats.totalPatients + stats.totalDiagnostics + stats.totalUsers} docs)</span>
                <span className="font-bold text-zinc-900">₦{estimatedCosts.storage}</span>
              </div>
              <div className="pt-2 border-t border-red-100 flex justify-between items-center">
                <span className="text-zinc-900 font-black">Total Estimated Cost</span>
                <span className="text-lg font-black text-[#DC2626]">₦{estimatedCosts.total}</span>
              </div>
            </div>
          </Card>

          <Card className="p-6 space-y-4">
            <h3 className="text-sm font-black text-zinc-900 uppercase tracking-widest">System Health</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center text-sm">
                <span className="text-zinc-500 font-medium">Firestore Connection</span>
                <span className="flex items-center gap-1.5 text-red-600 font-bold">
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" /> Healthy
                </span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-zinc-500 font-medium">Gemini 3.1 Pro API</span>
                <span className="flex items-center gap-1.5 text-red-600 font-bold">
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" /> Operational
                </span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-zinc-500 font-medium">Storage Quota</span>
                <span className="text-zinc-900 font-bold">0.1% Used</span>
              </div>
            </div>
          </Card>
        </div>

        <Card className="overflow-hidden border-zinc-100 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-zinc-50 border-b border-zinc-100">
                  <th className="px-6 py-4 text-[10px] font-black text-zinc-400 uppercase tracking-widest">User</th>
                  <th className="px-6 py-4 text-[10px] font-black text-zinc-400 uppercase tracking-widest">Plan</th>
                  <th className="px-6 py-4 text-[10px] font-black text-zinc-400 uppercase tracking-widest">AI Credits</th>
                  <th className="px-6 py-4 text-[10px] font-black text-zinc-400 uppercase tracking-widest">Last Active</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {allUsers.map((u) => (
                  <tr key={u.uid} className="hover:bg-zinc-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center text-[#DC2626] font-bold text-xs">
                          {u.displayName?.[0] || 'U'}
                        </div>
                        <div className="flex flex-col">
                          <span className="text-sm font-bold text-zinc-900">{u.displayName || 'Unknown'}</span>
                          <span className="text-[10px] text-zinc-400">{u.email}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={cn(
                        "text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-widest",
                        u.subscriptionStatus === 'premium' ? "bg-red-50 text-red-600" : "bg-zinc-100 text-zinc-500"
                      )}>
                        {u.subscriptionStatus}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-bold text-zinc-700">{u.aiCreditsUsed || 0}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-xs text-zinc-500">
                        {u.lastActive ? new Date(u.lastActive).toLocaleDateString() : 'Never'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </motion.div>
    );
  };

  const SettingsPage = () => (
    <motion.div 
      key="settings"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <h2 className="text-2xl font-bold">Settings</h2>
      <Card className="p-6 space-y-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center text-[#DC2626] font-bold text-2xl">
            {firebaseUser?.displayName?.[0] || 'D'}
          </div>
          <div>
            <h3 className="font-bold text-lg">{firebaseUser?.displayName}</h3>
            <p className="text-zinc-500 text-sm">{firebaseUser?.email}</p>
          </div>
        </div>

        <div className="space-y-4 pt-4 border-t border-zinc-100">
          <div className="flex items-center justify-between p-3 hover:bg-zinc-50 rounded-xl transition-colors cursor-pointer">
            <div className="flex items-center gap-3">
              <Users size={20} className="text-zinc-400" />
              <span className="font-bold text-sm">Account Type</span>
            </div>
            <span className="text-xs font-bold text-red-600 uppercase tracking-widest bg-red-50 px-2 py-1 rounded-md">
              {user?.providerType || 'Healthcare'} Provider
            </span>
          </div>
          <div className="flex items-center justify-between p-3 hover:bg-zinc-50 rounded-xl transition-colors cursor-pointer" onClick={() => setView('pricing')}>
            <div className="flex items-center gap-3">
              <Zap size={20} className="text-zinc-400" />
              <span className="font-bold text-sm">Subscription</span>
            </div>
            <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest bg-zinc-100 px-2 py-1 rounded-md">
              {user?.subscriptionStatus || 'Free'}
            </span>
          </div>

          <div className="flex items-center justify-between p-3 bg-zinc-50/50 rounded-xl">
            <div className="flex items-center gap-3">
              <Sparkles size={20} className="text-red-500" />
              <span className="font-bold text-sm">AI Credits Used</span>
            </div>
            <span className="text-sm font-black text-zinc-900">
              {user?.aiCreditsUsed || 0}
            </span>
          </div>

          </div>

        <Button 
          variant="outline" 
          className="w-full h-12 border-red-100 text-red-600 hover:bg-red-50 hover:border-red-200 font-bold"
          onClick={() => {
            logout();
            setView('landing');
          }}
        >
          Logout
        </Button>
      </Card>
    </motion.div>
  );

  const handleAddPatient = async () => {
    if (!user) return;
    
    try {
      const patientData = {
        ...newPatient,
        ownerUid: user.uid,
        createdAt: Date.now()
      };
      
      const docRef = await addDoc(collection(db, 'patients'), patientData);
      const patient: Patient = {
        ...patientData as Patient,
        id: docRef.id
      };
      
      setSelectedPatient(patient);
      setView('patient-detail');
      setNewPatient({ name: '', age: '', gender: '', history: '', photo: '' });
    } catch (error) {
      console.error("Error adding patient:", error);
      alert("Failed to add patient. Please check your permissions.");
    }
  };

  const runAnalysis = async () => {
    if (!selectedPatient || !user) return;
    setIsAnalyzing(true);
    try {
      const inputs = {
        symptoms,
        history: selectedPatient.history,
        labs,
        images,
        providerType: user.providerType,
        species: selectedPatient.species
      };
      
      const result = await analyzePatientData(inputs);
      
      // Save to Firestore
      await addDoc(collection(db, 'diagnostics'), {
        patientId: selectedPatient.id,
        ownerUid: user.uid,
        inputs,
        outputs: result,
        timestamp: new Date().toISOString()
      });

      await incrementAICredits();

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
      await incrementAICredits();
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

  const handlePatientPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewPatient({ ...newPatient, photo: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  if (!firebaseUser) {
    return (
      <AnimatePresence mode="wait">
        {view === 'landing' ? <LandingPage key="landing" /> : <AuthPage key="auth" />}
      </AnimatePresence>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 font-sans selection:bg-red-100 selection:text-red-900">
      {/* Mobile Header */}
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
        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <p className="text-xs font-bold text-zinc-900">{firebaseUser.displayName}</p>
            <p className="text-[10px] text-zinc-500 uppercase tracking-wider">{user?.providerType || 'Healthcare'} Provider</p>
          </div>
          <button 
            onClick={() => setView('settings')}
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
      </header>

      <main className="max-w-md mx-auto p-4 pb-24">
        {!firebaseUser.emailVerified && (
          <div className="mb-6 p-4 bg-amber-50 border border-amber-100 rounded-2xl flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-amber-800 text-xs font-bold">
              <AlertCircle size={18} className="shrink-0" />
              <span>Please verify your email to access all features.</span>
            </div>
            <Button 
              variant="outline" 
              className="h-8 text-[10px] bg-white border-amber-200 text-amber-800 hover:bg-amber-100"
              onClick={() => firebaseUser && sendEmailVerification(firebaseUser).then(() => alert('Verification email resent!'))}
            >
              Resend
            </Button>
          </div>
        )}
        <AnimatePresence mode="wait">
          {view === 'settings' && <SettingsPage />}
          {view === 'admin-dashboard' && <AdminDashboard />}
          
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
                {patients.length > 0 ? (
                  patients.map(p => (
                    <Card key={p.id} className="p-4 hover:bg-zinc-50 cursor-pointer transition-colors" onClick={() => { setSelectedPatient(p); setView('patient-detail'); }}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-zinc-100 rounded-full flex items-center justify-center text-zinc-500 overflow-hidden">
                            {p.photo ? (
                              <img src={p.photo} className="w-full h-full object-cover" />
                            ) : (
                              user?.providerType === 'human' ? <Users size={20} /> : <Activity size={20} />
                            )}
                          </div>
                          <div>
                            <h4 className="font-bold">{p.name}</h4>
                            <p className="text-xs text-zinc-500">{p.age}y • {p.gender} {p.species ? `• ${p.species}` : ''}</p>
                          </div>
                        </div>
                        <ChevronRight size={18} className="text-zinc-300" />
                      </div>
                    </Card>
                  ))
                ) : (
                  <div className="py-12 text-center border-2 border-dashed border-zinc-100 rounded-3xl">
                    <p className="text-zinc-400 font-medium">Your recent patient data will appear here</p>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Card className="p-4 bg-red-50 border-red-100 cursor-pointer" onClick={() => checkFeatureAccess('analysis')}>
                  <div className="w-8 h-8 bg-red-600 text-white rounded-lg flex items-center justify-center mb-3">
                    <Sparkles size={16} />
                  </div>
                  <h4 className="font-bold text-sm">Diagnostic Insight</h4>
                  <p className="text-[10px] text-red-700 mt-1">
                    {user?.subscriptionStatus === 'premium' ? 'Unlimited Access' : `${3 - (user?.diagnosticUsage || 0)} free uses left`}
                  </p>
                </Card>
                <Card className="p-4 bg-red-50 border-red-100 cursor-pointer" onClick={() => checkFeatureAccess('drug-insight')}>
                  <div className="w-8 h-8 bg-red-600 text-white rounded-lg flex items-center justify-center mb-3">
                    <Pill size={16} />
                  </div>
                  <h4 className="font-bold text-sm">Drug Insight</h4>
                  <p className="text-[10px] text-red-700 mt-1">
                    {user?.subscriptionStatus === 'premium' ? 'Unlimited Access' : `${3 - (user?.drugInsightUsage || 0)} free uses left`}
                  </p>
                </Card>
                <Card className="p-4 bg-red-50 border-red-100 cursor-pointer" onClick={() => checkFeatureAccess('fluid-insight')}>
                  <div className="w-8 h-8 bg-red-600 text-white rounded-lg flex items-center justify-center mb-3">
                    <Droplet size={16} />
                  </div>
                  <h4 className="font-bold text-sm">Fluid Insight</h4>
                  <p className="text-[10px] text-red-700 mt-1">
                    {user?.subscriptionStatus === 'premium' ? 'Unlimited Access' : `${3 - (user?.fluidInsightUsage || 0)} free uses left`}
                  </p>
                </Card>
                <Card className="p-4 bg-red-50 border-red-100 cursor-pointer" onClick={() => checkFeatureAccess('safeguard')}>
                  <div className="w-8 h-8 bg-red-600 text-white rounded-lg flex items-center justify-center mb-3">
                    <ShieldCheck size={16} />
                  </div>
                  <h4 className="font-bold text-sm">SafeGuard</h4>
                  <p className="text-[10px] text-red-700 mt-1">
                    {user?.subscriptionStatus === 'premium' ? 'Unlimited Access' : `${3 - (user?.safeGuardUsage || 0)} free uses left`}
                  </p>
                </Card>
                {user?.subscriptionStatus === 'free' && (
                  <Card className="p-4 bg-zinc-900 text-white cursor-pointer col-span-2" onClick={() => setView('pricing')}>
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-bold text-sm">Upgrade to Premium</h4>
                        <p className="text-[10px] opacity-70 mt-1">Unlock all advanced clinical tools</p>
                      </div>
                      <ChevronRight size={20} className="text-red-500" />
                    </div>
                  </Card>
                )}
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
                <div className="flex flex-col items-center gap-4 mb-4">
                  <div 
                    className="w-24 h-24 rounded-full bg-zinc-100 border-2 border-dashed border-zinc-300 flex items-center justify-center overflow-hidden cursor-pointer hover:bg-zinc-50 transition-colors"
                    onClick={() => document.getElementById('patient-photo-upload')?.click()}
                  >
                    {newPatient.photo ? (
                      <img src={newPatient.photo} className="w-full h-full object-cover" />
                    ) : (
                      <div className="flex flex-col items-center text-zinc-400">
                        <ImageIcon size={24} />
                        <span className="text-[10px] font-bold mt-1">Patient Photo</span>
                      </div>
                    )}
                  </div>
                  <input type="file" id="patient-photo-upload" hidden onChange={handlePatientPhotoUpload} accept="image/*" />
                </div>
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
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-400 overflow-hidden border-2 border-white shadow-sm">
                    {selectedPatient.photo ? (
                      <img src={selectedPatient.photo} className="w-full h-full object-cover" />
                    ) : (
                      user?.providerType === 'human' ? <Users size={32} /> : <Activity size={32} />
                    )}
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold">{selectedPatient.name}</h2>
                    <p className="text-zinc-500 text-sm">{selectedPatient.age}y • {selectedPatient.gender} {selectedPatient.species ? `• ${selectedPatient.species}` : ''}</p>
                  </div>
                </div>
                <Button variant="outline" className="h-9 w-9 p-0 rounded-full">
                  <Settings size={16} />
                </Button>
              </div>

              <Card className="p-4 bg-zinc-900 text-white">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-6 h-6 bg-red-500 rounded flex items-center justify-center">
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
                  <TextArea 
                    className="bg-zinc-800 border-zinc-700 text-white placeholder:text-zinc-500 h-24"
                    placeholder="Enter lab results (e.g. CBC, Blood Glucose)..." 
                    value={labs}
                    onChange={e => setLabs(e.target.value)}
                  />
                  <div className="flex gap-2">
                    <Button variant="outline" className="flex-1 bg-zinc-800 border-zinc-700 text-white hover:bg-zinc-700" onClick={() => document.getElementById('image-upload')?.click()}>
                      <ImageIcon size={16} /> Imaging (DICOM/X-ray)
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
                  <Button className="w-full bg-red-500 hover:bg-red-600" onClick={runAnalysis} disabled={isAnalyzing || !symptoms}>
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

              <div className="space-y-3">
                <h3 className="font-bold text-sm uppercase tracking-wider text-zinc-500">Diagnostic History</h3>
                {diagnosticHistory.length === 0 ? (
                  <Card className="p-8 text-center border-dashed">
                    <p className="text-zinc-500 text-sm italic">No past diagnostic sessions found.</p>
                  </Card>
                ) : (
                  <div className="space-y-3">
                    {diagnosticHistory.map((session) => (
                      <Card 
                        key={session.id} 
                        className="p-4 hover:bg-zinc-50 cursor-pointer transition-colors" 
                        onClick={() => {
                          setAnalysisResult(session.outputs);
                          setView('analysis');
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-zinc-400">
                                {new Date(session.timestamp).toLocaleDateString()}
                              </span>
                              <span className={cn(
                                "px-1.5 py-0.5 rounded-full text-[8px] font-bold uppercase tracking-wider",
                                session.outputs.urgency === 'high' ? 'bg-red-100 text-red-700' : 
                                session.outputs.urgency === 'medium' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
                              )}>
                                {session.outputs.urgency}
                              </span>
                            </div>
                            <h4 className="font-bold text-sm text-zinc-900 line-clamp-1">
                              {session.outputs.diagnosis}
                            </h4>
                            <p className="text-xs text-zinc-500 line-clamp-1">
                              {session.inputs.symptoms}
                            </p>
                          </div>
                          <ChevronRight size={16} className="text-zinc-300" />
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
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
                  analysisResult.urgency === 'medium' ? 'bg-amber-100 text-amber-600' : 'bg-red-100 text-red-600'
                )}>
                  <AlertCircle size={32} />
                </div>
                <h2 className="text-2xl font-bold">Diagnostic Insight</h2>
                <div className="flex items-center justify-center gap-2">
                  <span className={cn(
                    "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider",
                    analysisResult.urgency === 'high' ? 'bg-red-100 text-red-700' : 
                    analysisResult.urgency === 'medium' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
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
                        <CheckCircle2 size={18} className="text-red-500 shrink-0" />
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
                  <div className="w-8 h-8 bg-red-600 rounded-full flex items-center justify-center text-white shrink-0">
                    <Activity size={14} />
                  </div>
                  <div className="bg-white p-3 rounded-2xl rounded-tl-none border border-zinc-200 text-sm shadow-sm">
                    Hello! I am Lindon, your ClinGuard assistant. How may I assist you?
                  </div>
                </div>
                {chatMessages.map((msg, i) => (
                  <div key={i} className={cn("flex gap-3 max-w-[85%]", msg.role === 'user' ? "ml-auto flex-row-reverse" : "")}>
                    <div className={cn("w-8 h-8 rounded-full flex items-center justify-center text-white shrink-0", msg.role === 'user' ? "bg-zinc-900" : "bg-red-600")}>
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
                    <div className="w-8 h-8 bg-red-600 rounded-full flex items-center justify-center text-white shrink-0 animate-pulse">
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
                <Button className="h-10 w-10 p-0 rounded-xl bg-red-600" onClick={handleChatSend} disabled={isChatLoading || !chatInput.trim()}>
                  <Send size={18} />
                </Button>
              </div>
            </motion.div>
          )}

          {view === 'drug-insight' && (
            <motion.div 
              key="drug-insight"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold">Drug Insight</h2>
                <Pill size={24} className="text-red-600" />
              </div>

              <div className="space-y-4">
                <div className="flex gap-2">
                  <Input 
                    placeholder="Search drug name (e.g. Aspirin)" 
                    value={drugQuery} 
                    onChange={e => setDrugQuery(e.target.value)}
                    onKeyPress={e => e.key === 'Enter' && handleDrugSearch()}
                  />
                  <Button onClick={handleDrugSearch} disabled={isSearchingDrugs}>
                    {isSearchingDrugs ? '...' : <Search size={20} />}
                  </Button>
                </div>

                {drugSearchError && (
                  <div className="p-4 bg-red-50 border border-red-100 rounded-2xl text-red-700 text-sm font-medium flex items-center gap-3">
                    <AlertCircle size={18} className="shrink-0" />
                    <span>{drugSearchError}</span>
                  </div>
                )}

                {drugResults && (
                  <Card className="p-4 space-y-4">
                    <h3 className="font-bold text-lg text-red-700">Search Results</h3>
                    {drugResults.results?.map((drug: any, i: number) => (
                      <div key={i} className="p-3 bg-zinc-50 rounded-xl border border-zinc-100">
                        <h4 className="font-bold text-zinc-900">{drug.openfda?.brand_name?.[0] || 'Unknown Drug'}</h4>
                        <p className="text-xs text-zinc-500 mt-1 line-clamp-2">{drug.indications_and_usage?.[0]}</p>
                        <Button 
                          variant="outline" 
                          className="mt-2 h-8 text-xs"
                          onClick={() => {
                            if (!selectedDrugsForInteraction.includes(drug.openfda?.brand_name?.[0])) {
                              setSelectedDrugsForInteraction([...selectedDrugsForInteraction, drug.openfda?.brand_name?.[0]]);
                            }
                          }}
                        >
                          Add to Interaction Check
                        </Button>
                      </div>
                    ))}
                  </Card>
                )}

                <Card className="p-6 bg-red-50 border-red-100 space-y-4">
                  <h3 className="font-bold text-lg flex items-center gap-2">
                    <AlertCircle size={20} className="text-red-600" /> Interaction Checker
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedDrugsForInteraction.map((drug, i) => (
                      <span key={i} className="px-3 py-1 bg-white border border-red-200 rounded-full text-xs font-bold flex items-center gap-2">
                        {drug}
                        <X size={14} className="cursor-pointer text-zinc-400" onClick={() => setSelectedDrugsForInteraction(prev => prev.filter(d => d !== drug))} />
                      </span>
                    ))}
                  </div>
                  <Button 
                    className="w-full bg-red-600 hover:bg-red-700" 
                    disabled={selectedDrugsForInteraction.length < 2 || isCheckingInteractions}
                    onClick={handleCheckInteractions}
                  >
                    {isCheckingInteractions ? 'Checking...' : 'Check Interactions'}
                  </Button>

                  {interactionResults && (
                    <div className="space-y-3 mt-4">
                      {interactionResults.length > 0 ? (
                        interactionResults.map((res: any, i: number) => (
                          <div key={i} className={cn(
                            "p-4 rounded-xl border",
                            res.severity === 'Severe' ? 'bg-red-50 border-red-100 text-red-700' : 'bg-amber-50 border-amber-100 text-amber-700'
                          )}>
                            <p className="font-bold text-sm">{res.severity} Interaction</p>
                            <p className="text-xs mt-1">{res.description}</p>
                          </div>
                        ))
                      ) : (
                        <p className="text-center text-sm text-zinc-500 py-4">No common interactions found between these drugs.</p>
                      )}
                    </div>
                  )}
                </Card>
              </div>
            </motion.div>
          )}

          {view === 'fluid-insight' && (
            <motion.div 
              key="fluid-insight"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold">Fluid Insight</h2>
                <Droplet size={24} className="text-red-600" />
              </div>

              <Card className="p-6 space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <Input 
                    label="Weight (kg)" 
                    type="number" 
                    placeholder="e.g. 70" 
                    value={fluidWeight} 
                    onChange={e => setFluidWeight(e.target.value)} 
                  />
                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-zinc-400 uppercase tracking-widest ml-1">Species</label>
                    <select 
                      className="w-full h-12 bg-zinc-100 rounded-2xl px-4 text-sm font-bold border-none focus:ring-2 focus:ring-red-500"
                      value={fluidSpecies}
                      onChange={e => setFluidSpecies(e.target.value)}
                    >
                      <option value="human">Human</option>
                      <option value="dog">Dog</option>
                      <option value="cat">Cat</option>
                      <option value="cow">Cow/Cattle</option>
                    </select>
                  </div>
                </div>

                <Input 
                  label="Condition" 
                  placeholder="e.g. Dehydration, Shock, Maintenance" 
                  value={fluidCondition} 
                  onChange={e => setFluidCondition(e.target.value)} 
                />

                <div className="space-y-1.5">
                  <label className="text-xs font-black text-zinc-400 uppercase tracking-widest ml-1">Dehydration Level (%)</label>
                  <input 
                    type="range" 
                    min="0" 
                    max="15" 
                    step="1" 
                    className="w-full h-2 bg-zinc-200 rounded-lg appearance-none cursor-pointer accent-red-600"
                    value={fluidDehydration}
                    onChange={e => setFluidDehydration(e.target.value)}
                  />
                  <div className="flex justify-between text-[10px] font-bold text-zinc-400">
                    <span>0%</span>
                    <span>{fluidDehydration}%</span>
                    <span>15%</span>
                  </div>
                </div>

                <Button 
                  className="w-full bg-red-600 hover:bg-red-700" 
                  onClick={handleFluidCalculate}
                  disabled={isCalculatingFluid || !fluidWeight || !fluidCondition}
                >
                  {isCalculatingFluid ? 'Calculating...' : 'Calculate Fluid Therapy'}
                </Button>

                {fluidResult && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="mt-6 p-6 bg-red-50 rounded-[2rem] border border-red-100 space-y-4"
                  >
                    <div className="text-center">
                      <p className="text-xs font-bold text-red-600 uppercase tracking-widest">Total 24h Volume</p>
                      <h3 className="text-3xl font-black text-red-900">{fluidResult.total24h.toFixed(0)} ml</h3>
                    </div>

                    <div className="grid grid-cols-2 gap-4 pt-4 border-t border-red-200">
                      <div>
                        <p className="text-[10px] font-bold text-zinc-400 uppercase">Rate</p>
                        <p className="font-bold text-zinc-900">{fluidResult.ratePerHour.toFixed(1)} ml/hr</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-zinc-400 uppercase">Fluid Type</p>
                        <p className="font-bold text-zinc-900">{fluidResult.recommendedFluid}</p>
                      </div>
                    </div>

                    <div className="p-4 bg-white/50 rounded-xl">
                      <p className="text-xs font-bold text-zinc-500 mb-1">Administration Guide</p>
                      <p className="text-xs text-zinc-700 leading-relaxed">{fluidResult.guide}</p>
                    </div>
                  </motion.div>
                )}
              </Card>
            </motion.div>
          )}

          {view === 'pricing' && (
            <motion.div 
              key="pricing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-8"
            >
              <div className="text-center space-y-2">
                <h2 className="text-3xl font-black tracking-tight">Upgrade to Premium</h2>
                <p className="text-zinc-500 font-medium">Unlock the full power of ClinGuard.</p>
                
                {/* Billing Toggle */}
                <div className="flex items-center justify-center gap-4 mt-6">
                  <div className="bg-white p-1 rounded-full border border-zinc-200 shadow-sm flex items-center">
                    <button 
                      onClick={() => setBillingCycle('monthly')}
                      className={cn(
                        "px-4 py-1.5 rounded-full text-xs font-bold transition-all",
                        billingCycle === 'monthly' ? "bg-[#DC2626] text-white shadow-md" : "text-zinc-500 hover:text-zinc-900"
                      )}
                    >
                      Monthly
                    </button>
                    <button 
                      onClick={() => setBillingCycle('yearly')}
                      className={cn(
                        "px-4 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5",
                        billingCycle === 'yearly' ? "bg-[#DC2626] text-white shadow-md" : "text-zinc-500 hover:text-zinc-900"
                      )}
                    >
                      Yearly <span className="text-[8px] bg-red-100 text-red-600 px-1 py-0.5 rounded-full">Save 16%</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                <Card className="p-8 bg-[#DC2626] text-white space-y-6 shadow-2xl shadow-red-200">
                  <div className="text-center space-y-2">
                    <div className="flex flex-col items-center">
                      <div className="text-4xl font-black">
                        {billingCycle === 'monthly' ? '₦3,500' : '₦35,000'}
                        <span className="text-lg font-bold opacity-60">/{billingCycle === 'monthly' ? 'mo' : 'year'}</span>
                      </div>
                      {billingCycle === 'yearly' && (
                        <div className="text-sm font-bold text-red-100 mt-1">Save ₦7,000 annually</div>
                      )}
                    </div>
                    <p className="text-red-50 font-bold uppercase tracking-widest text-xs">Premium Plan</p>
                  </div>

                  <ul className="space-y-4 text-red-50 font-bold text-sm">
                    <li className="flex items-center gap-3">
                      <CheckCircle2 size={20} className="text-white" /> Unlimited Patient Records
                    </li>
                    <li className="flex items-center gap-3">
                      <CheckCircle2 size={20} className="text-white" /> Full Drug Interaction Checker
                    </li>
                    <li className="flex items-center gap-3">
                      <CheckCircle2 size={20} className="text-white" /> Advanced Fluid Therapy Engine
                    </li>
                    <li className="flex items-center gap-3">
                      <CheckCircle2 size={20} className="text-white" /> Radiology & Lab OCR Uploads
                    </li>
                    <li className="flex items-center gap-3">
                      <CheckCircle2 size={20} className="text-white" /> Export Diagnostic Reports (PDF)
                    </li>
                  </ul>

                  <Button 
                    className="w-full h-14 bg-white text-[#DC2626] hover:bg-zinc-50 text-lg"
                    onClick={() => handleUpgrade(billingCycle)}
                  >
                    Upgrade Now
                  </Button>
                </Card>

                <p className="text-center text-xs text-zinc-400 px-8">
                  By upgrading, you agree to our Terms of Service. Your subscription will renew automatically every {billingCycle === 'monthly' ? 'month' : 'year'}.
                </p>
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
                        <div className="w-10 h-10 bg-red-100 text-red-600 rounded-full flex items-center justify-center">
                          <MapPin size={20} />
                        </div>
                        <div>
                          <h4 className="font-bold text-sm">{clinic.title}</h4>
                          <p className="text-[10px] text-zinc-500 uppercase tracking-widest">Specialist Center</p>
                        </div>
                      </div>
                      <a href={clinic.uri} target="_blank" rel="noopener noreferrer" className="p-2 text-zinc-400 hover:text-red-600 transition-colors">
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
          {view === 'safeguard' && (
            <motion.div 
              key="safeguard"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-6"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-red-100 rounded-2xl flex items-center justify-center text-red-600">
                  <ShieldCheck size={28} />
                </div>
                <div>
                  <h2 className="text-2xl font-bold">SafeGuard</h2>
                  <p className="text-zinc-500 text-sm">Clinical Safety & Checklists</p>
                </div>
              </div>

              <div className="space-y-4">
                {[
                  "Pre-op Safety Checklists",
                  "Emergency Protocol Verification",
                  "Drug Dose Double-Check",
                  "Clinical Handover Structure"
                ].map((item, i) => (
                  <Card key={i} className="p-4 flex items-center justify-between hover:bg-zinc-50 cursor-pointer transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-zinc-100 rounded-lg flex items-center justify-center text-zinc-400">
                        <CheckCircle2 size={18} />
                      </div>
                      <span className="font-bold text-zinc-700">{item}</span>
                    </div>
                    <ChevronRight size={18} className="text-zinc-300" />
                  </Card>
                ))}
              </div>

              {user?.subscriptionStatus === 'free' && (
                <Card className="p-6 bg-amber-50 border-amber-100">
                  <div className="flex gap-4">
                    <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center text-amber-600 shrink-0">
                      <AlertCircle size={20} />
                    </div>
                    <div>
                      <h4 className="font-bold text-amber-900">Free Tier Limit</h4>
                      <p className="text-sm text-amber-700 mt-1">
                        You have {3 - (user?.safeGuardUsage || 0)} uses left this month. Upgrade to Premium for unlimited clinical checklists.
                      </p>
                      <Button variant="outline" className="mt-4 border-amber-200 text-amber-900 hover:bg-amber-100" onClick={() => setView('pricing')}>
                        View Pricing
                      </Button>
                    </div>
                  </div>
                </Card>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <AnimatePresence>
        {showUpgradeModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-6"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-white rounded-[2.5rem] p-8 max-w-sm w-full shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-2 bg-red-600" />
              <div className="w-16 h-16 bg-red-100 rounded-2xl flex items-center justify-center text-red-600 mb-6">
                <Crown size={32} />
              </div>
              <h3 className="text-2xl font-black text-zinc-900 mb-2">Upgrade to Premium</h3>
              <p className="text-zinc-500 font-medium mb-8">
                You've reached your free monthly limit for <span className="text-zinc-900 font-bold uppercase">{upgradeModalFeature}</span>. 
                Subscribe to Premium for unlimited access to all clinical tools.
              </p>
              <div className="space-y-3">
                <Button className="w-full h-14 text-lg font-black bg-red-600 hover:bg-red-700 shadow-lg shadow-red-200" onClick={() => { setShowUpgradeModal(false); setView('pricing'); }}>
                  Upgrade Now
                </Button>
                <Button variant="outline" className="w-full h-14 text-lg font-bold border-zinc-200" onClick={() => setShowUpgradeModal(false)}>
                  Maybe Later
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Nav */}
      {user && (
        <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-zinc-200 px-6 py-3 flex items-center justify-between z-40 max-w-md mx-auto">
          <button onClick={() => setView('dashboard')} className={cn("p-2 rounded-xl transition-colors", view === 'dashboard' ? "text-red-600 bg-red-50" : "text-zinc-400")}>
            <Activity size={24} />
          </button>
          <button onClick={() => checkFeatureAccess('safeguard')} className={cn("p-2 rounded-xl transition-colors", view === 'safeguard' ? "text-red-600 bg-red-50" : "text-zinc-400")}>
            <ShieldCheck size={24} />
          </button>
          <button onClick={() => setView('new-patient')} className={cn("p-2 rounded-xl transition-colors", view === 'new-patient' ? "text-red-600 bg-red-50" : "text-zinc-400")}>
            <Plus size={24} />
          </button>
          <button onClick={() => setView('chat')} className={cn("p-2 rounded-xl transition-colors", view === 'chat' ? "text-red-600 bg-red-50" : "text-zinc-400")}>
            <MessageSquare size={24} />
          </button>
          <button onClick={() => setView('specialists')} className={cn("p-2 rounded-xl transition-colors", view === 'specialists' ? "text-red-600 bg-red-50" : "text-zinc-400")}>
            <MapPin size={24} />
          </button>
        </nav>
      )}
      {/* Mobile Bottom Navigation */}
      {firebaseUser && view !== 'landing' && view !== 'auth' && (
        <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/80 backdrop-blur-md border-t border-zinc-200 px-4 py-3 md:hidden flex justify-between items-center">
          <button 
            onClick={() => setView('dashboard')}
            className={cn("flex flex-col items-center gap-1", view === 'dashboard' ? "text-[#DC2626]" : "text-zinc-400")}
          >
            <Activity size={20} />
            <span className="text-[10px] font-bold">Home</span>
          </button>
          <button 
            onClick={() => checkFeatureAccess('safeguard')}
            className={cn("flex flex-col items-center gap-1", view === 'safeguard' ? "text-[#DC2626]" : "text-zinc-400")}
          >
            <ShieldCheck size={20} />
            <span className="text-[10px] font-bold">SafeGuard</span>
          </button>
          <button 
            onClick={() => checkFeatureAccess('drug-insight')}
            className={cn("flex flex-col items-center gap-1", view === 'drug-insight' ? "text-[#DC2626]" : "text-zinc-400")}
          >
            <Pill size={20} />
            <span className="text-[10px] font-bold">Drugs</span>
          </button>
          <button 
            onClick={() => setView('new-patient')}
            className="w-12 h-12 bg-[#DC2626] text-white rounded-full flex items-center justify-center shadow-lg shadow-red-200 -mt-8 border-4 border-zinc-50 shrink-0"
          >
            <Plus size={24} />
          </button>
          <button 
            onClick={() => checkFeatureAccess('fluid-insight')}
            className={cn("flex flex-col items-center gap-1", view === 'fluid-insight' ? "text-[#DC2626]" : "text-zinc-400")}
          >
            <Droplet size={20} />
            <span className="text-[10px] font-bold">Fluids</span>
          </button>
          <button 
            onClick={() => setView('chat')}
            className={cn("flex flex-col items-center gap-1", view === 'chat' ? "text-[#DC2626]" : "text-zinc-400")}
          >
            <MessageSquare size={20} />
            <span className="text-[10px] font-bold">AI Chat</span>
          </button>
          <button 
            onClick={() => setView('settings')}
            className={cn("flex flex-col items-center gap-1", view === 'settings' ? "text-[#DC2626]" : "text-zinc-400")}
          >
            <Settings size={20} />
            <span className="text-[10px] font-bold">Settings</span>
          </button>
        </nav>
      )}
    </div>
  );
}
