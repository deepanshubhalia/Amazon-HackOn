import { useState, useCallback } from 'react';
import { useBudget } from '../context/BudgetContext';
import { analyzeSituation, isLLMConfigured } from '../services/llmService';
import type { ParsedManifest } from '../services/llmService';

export interface SituationParserState {
  isLoading: boolean;
  error: string | null;
  manifest: ParsedManifest | null;
}

export const useSituationParser = () => {
  const { budgetProfile } = useBudget();
  const [state, setState] = useState<SituationParserState>({
    isLoading: false,
    error: null,
    manifest: null
  });

  const isConfigured = isLLMConfigured();

  const parseSituation = useCallback(async (input: string) => {
    const trimmed = input.trim();
    
    if (trimmed.length < 2) {
      setState({
        isLoading: false,
        error: 'Please describe your situation in more detail (at least a few words).',
        manifest: null
      });
      return;
    }

    setState({ isLoading: true, error: null, manifest: null });

    try {
      const manifest = await analyzeSituation(
        trimmed,
        budgetProfile.active,
        budgetProfile.remaining,
        budgetProfile.limit
      );
      
      setState({ isLoading: false, error: null, manifest });
    } catch (error: any) {
      setState({
        isLoading: false,
        error: error.message || 'Something went wrong. Please try again.',
        manifest: null
      });
    }
  }, [budgetProfile.active, budgetProfile.remaining, budgetProfile.limit]);

  const reset = useCallback(() => {
    setState({ isLoading: false, error: null, manifest: null });
  }, []);

  return { 
    state, 
    parseSituation, 
    reset, 
    isConfigured 
  };
};
