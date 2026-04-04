import { checkDrugInteractionsWithAI } from "./geminiService";
import { DrugInteraction } from "../types";

export const checkDrugInteractions = async (drugNames: string[]): Promise<DrugInteraction[]> => {
  return checkDrugInteractionsWithAI(drugNames);
};

export const searchDrugIndex = async (query: string) => {
  if (!query || query.trim().length < 2) {
    throw new Error('Please enter a valid drug name (at least 2 characters)');
  }

  try {
    // Try searching brand name first
    let response = await fetch(`https://api.fda.gov/drug/label.json?search=openfda.brand_name:${query.trim()}*&limit=5`);
    
    if (!response.ok) {
      // If brand name fails, try generic name
      response = await fetch(`https://api.fda.gov/drug/label.json?search=openfda.generic_name:${query.trim()}*&limit=5`);
    }

    if (!response.ok) {
      // If both fail, try a more general search
      response = await fetch(`https://api.fda.gov/drug/label.json?search="${query.trim()}"&limit=5`);
    }

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      if (response.status === 404 || (errorData.error && errorData.error.code === 'NOT_FOUND')) {
        throw new Error(`"${query}" not found in clinical index. Please check spelling or try a generic name.`);
      }
      throw new Error('Clinical database temporarily unavailable. Please try again later.');
    }

    const data = await response.json();
    
    if (!data.results || data.results.length === 0) {
      throw new Error(`No results found for "${query}".`);
    }

    return data;
  } catch (error: any) {
    if (error.name === 'TypeError') {
      throw new Error('Network error. Please check your internet connection.');
    }
    throw error;
  }
};
