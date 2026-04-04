export type ProviderType = 'human' | 'animal';
export type SubscriptionStatus = 'free' | 'premium';

export interface User {
  uid: string;
  email: string;
  displayName?: string;
  providerType: ProviderType;
  specialty?: string;
  subscriptionStatus: SubscriptionStatus;
  role: 'admin' | 'user';
  aiCreditsUsed?: number;
  diagnosticUsage?: number;
  drugInsightUsage?: number;
  fluidInsightUsage?: number;
  safeGuardUsage?: number;
  lastActive?: string;
  createdAt: string;
}

export interface Patient {
  id: string;
  ownerUid: string;
  name: string;
  age: string;
  species?: string; // For animals
  gender: string;
  history: string;
  photo?: string;
  createdAt: number;
}

export interface DiagnosticSession {
  id: string;
  patientId: string;
  ownerUid: string;
  inputs: {
    symptoms: string;
    labs?: string;
    images?: string[];
  };
  outputs: {
    diagnosis: string;
    confidence: number;
    recommendations: string[];
    urgency: 'low' | 'medium' | 'high';
  };
  timestamp: string;
}

export interface DrugInsight {
  id: string;
  ownerUid: string;
  query: string;
  drugIds: string[];
  interactionResults?: any;
  timestamp: string;
}

export interface DrugInteraction {
  drugs: string[];
  severity: 'Minor' | 'Moderate' | 'Severe';
  description: string;
}

export interface FluidInsight {
  id: string;
  ownerUid: string;
  patientWeight: number;
  condition: string;
  fluidType?: string;
  calculatedVolume?: number;
  dosingOutput?: any;
  timestamp: string;
}
