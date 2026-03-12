export type ProviderType = 'human' | 'animal';

export interface User {
  id: string;
  email: string;
  providerType: ProviderType;
  name: string;
  isPremium: boolean;
}

export interface Patient {
  id: string;
  name: string;
  age: string;
  gender: string;
  species?: string; // For animals
  breed?: string; // For animals
  history: string;
  createdAt: number;
}

export interface DiagnosticSession {
  id: string;
  patientId: string;
  timestamp: number;
  symptoms: string;
  labs?: string;
  images?: string[];
  result?: {
    diagnosis: string;
    confidence: number;
    recommendations: string[];
    urgency: 'low' | 'medium' | 'high';
  };
}
