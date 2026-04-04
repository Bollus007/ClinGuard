export interface FluidCalculationResult {
  maintenance: number;
  dehydration: number;
  total24h: number;
  ratePerHour: number;
  recommendedFluid: string;
  guide: string;
}

export const calculateFluidTherapy = async (
  weight: number,
  condition: string,
  species: string,
  dehydrationLevel: number
): Promise<FluidCalculationResult> => {
  const response = await fetch('/api/fluid/calculate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ weight, condition, species, dehydrationLevel }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to calculate fluid therapy');
  }

  return response.json();
};
