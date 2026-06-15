import { mockInventory } from '../data/mockInventory';
import type { Product, CartItem } from '../types';

export interface LLMManifestResponse {
  situationName: string;
  calculatedBudget: number;
  budgetBasisDescription: string;
  recommendedItems: Array<{
    productId: string;
    quantity: number;
    reason: string;
  }>;
  unavailableItems?: string[];
}

interface BudgetConstraints {
  explicitAmount: number | null;
  budgetProfileActive: boolean;
  budgetProfileRemaining: number;
  budgetProfileLimit: number;
}

export interface ParsedManifest {
  situationName: string;
  calculatedBudget: number;
  recommendedItems: CartItem[];
  budgetBasisDescription: string;
  unavailableItems?: string[];
}

// API endpoints
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';
const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';

function getApiKey(): string {
  return import.meta.env.VITE_AI_API_KEY || '';
}

function getProvider(): string {
  return import.meta.env.VITE_AI_PROVIDER || 'groq';
}

export function isLLMConfigured(): boolean {
  const key = getApiKey();
  return key.length > 0 && key !== 'your-api-key-here';
}

function buildInventorySummary(): string {
  return mockInventory.map(p => 
    `${p.id} | ${p.name} | ₹${p.price} | ${p.category} | ${p.quality} | ${p.brand}`
  ).join('\n');
}

function buildSystemPrompt(): string {
  return `You are an AI shopping assistant for an Indian grocery delivery app (like Amazon Fresh / Blinkit / Zepto).

Your job: Given a user's situation/need described in natural language, analyze it and recommend the best products from the available inventory to build an optimized shopping cart.

CRITICAL RULE - INPUT VALIDATION:
FIRST, determine if the user's input describes a REAL, VALID shopping situation or need. 
If the input is:
- Random words, gibberish, or nonsense (e.g., "shubh shubh random", "asdfghjkl", "hello hello test")
- Not related to any real-world situation that requires grocery/household shopping
- Just a greeting, name, or unrelated text that has NO shopping intent
- Repetitive meaningless words

Then respond with this EXACT JSON:
{"isInvalid":true,"invalidReason":"Your input doesn't describe a shopping situation. Please describe what you need — for example: 'guests coming for dinner', 'gym prep for the week', or 'need baby supplies urgently'."}

ONLY if the input describes a genuine real-world situation/need (like hosting guests, cooking, health emergency, fitness, travel prep, party, festival, baby care, etc.), proceed with recommendations.

RULES FOR VALID SITUATIONS:
1. ONLY recommend products from the provided inventory list using their exact product IDs.
2. STRICTLY keep the total cart cost WITHIN the given budget. The sum of (price × quantity) for all items MUST be LESS THAN OR EQUAL TO the budget. NEVER exceed the budget. This is the most important rule.
3. Recommend 3-8 items typically. Fewer items is better than going over budget.
4. Each item quantity should be 1-3 (keep quantities low to stay in budget).
5. Prefer "budget-alternative" and "standard" quality when budget is tight (below ₹500).
6. Ensure diversity — cover different categories relevant to the situation.
7. BEFORE responding, calculate the total: add up (price × quantity) for each item. If total exceeds budget, REMOVE items until it fits.
8. If certain items the user might need are NOT available in the inventory, list them in "unavailableItems".
9. Respond ONLY in valid JSON format exactly as specified below. No extra text.

RESPONSE FORMAT FOR VALID SITUATIONS:
{"situationName":"short name","calculatedBudget":<number>,"budgetBasisDescription":"why this budget","recommendedItems":[{"productId":"<exact ID>","quantity":<1-5>,"reason":"why"}],"unavailableItems":["item not in stock"]}

RESPONSE FORMAT FOR INVALID INPUT:
{"isInvalid":true,"invalidReason":"explanation of why and suggestion to try again"}`;
}

function buildUserPrompt(situationText: string, budgetConstraints: BudgetConstraints): string {
  const inventory = buildInventorySummary();
  
  let budgetInstruction = '';
  if (budgetConstraints.explicitAmount !== null) {
    budgetInstruction = `BUDGET: ₹${budgetConstraints.explicitAmount} (user specified). Stay within this.`;
  } else if (budgetConstraints.budgetProfileActive) {
    budgetInstruction = `BUDGET: ₹${budgetConstraints.budgetProfileRemaining} remaining (out of ₹${budgetConstraints.budgetProfileLimit} limit). Stay within ₹${budgetConstraints.budgetProfileRemaining}.`;
  } else {
    budgetInstruction = `No specific budget set. Estimate a reasonable budget (₹200-₹1500 depending on need).`;
  }

  return `SITUATION: "${situationText}"

${budgetInstruction}

INVENTORY (ID | Name | Price | Category | Quality | Brand):
${inventory}

Respond with JSON only.`;
}

function extractBudgetFromText(text: string): number | null {
  const lower = text.toLowerCase();
  const patterns = [
    /(?:₹|rs\.?\s*|inr\s*)(\d+)/i,
    /(\d+)\s*(?:rupees|rs|inr)/i,
    /(?:under|below|within|budget\s*(?:of|is)?)\s*(?:₹|rs\.?\s*|inr\s*)?(\d+)/i,
  ];
  
  for (const pattern of patterns) {
    const match = lower.match(pattern);
    if (match) {
      const amount = parseInt(match[1]);
      if (amount >= 50 && amount <= 50000) return amount;
    }
  }
  return null;
}

// --- Provider-specific API calls ---

async function callGroq(systemPrompt: string, userPrompt: string): Promise<string> {
  const apiKey = getApiKey();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  
  try {
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.6,
        max_tokens: 2000,
        response_format: { type: 'json_object' }
      }),
      signal: controller.signal
    });
    
    clearTimeout(timeout);
    
    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`API error (${response.status}): ${errorBody.slice(0, 200)}`);
    }
    
    const data = await response.json();
    const text = data?.choices?.[0]?.message?.content;
    if (!text) throw new Error('Empty response from AI');
    return text;
  } catch (error: any) {
    clearTimeout(timeout);
    if (error.name === 'AbortError') throw new Error('Request timed out. Please try again.');
    throw error;
  }
}

async function callGemini(systemPrompt: string, userPrompt: string): Promise<string> {
  const apiKey = getApiKey();
  const url = `${GEMINI_API_URL}?key=${apiKey}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
        generationConfig: { temperature: 0.7, topP: 0.9, responseMimeType: 'application/json' }
      }),
      signal: controller.signal
    });
    
    clearTimeout(timeout);
    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`Gemini API error (${response.status}): ${errorBody.slice(0, 200)}`);
    }
    
    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Empty response from Gemini');
    return text;
  } catch (error: any) {
    clearTimeout(timeout);
    if (error.name === 'AbortError') throw new Error('Request timed out. Please try again.');
    throw error;
  }
}

async function callOpenAI(systemPrompt: string, userPrompt: string): Promise<string> {
  const apiKey = getApiKey();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  
  try {
    const response = await fetch(OPENAI_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.7,
        max_tokens: 2000,
        response_format: { type: 'json_object' }
      }),
      signal: controller.signal
    });
    
    clearTimeout(timeout);
    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`OpenAI API error (${response.status}): ${errorBody.slice(0, 200)}`);
    }
    
    const data = await response.json();
    const text = data?.choices?.[0]?.message?.content;
    if (!text) throw new Error('Empty response from OpenAI');
    return text;
  } catch (error: any) {
    clearTimeout(timeout);
    if (error.name === 'AbortError') throw new Error('Request timed out. Please try again.');
    throw error;
  }
}

// --- Main orchestrator ---

async function callLLM(systemPrompt: string, userPrompt: string): Promise<string> {
  const provider = getProvider();
  switch (provider) {
    case 'groq': return callGroq(systemPrompt, userPrompt);
    case 'gemini': return callGemini(systemPrompt, userPrompt);
    case 'openai': return callOpenAI(systemPrompt, userPrompt);
    default: return callGroq(systemPrompt, userPrompt);
  }
}

function parseAndValidateResponse(responseText: string): LLMManifestResponse {
  let cleaned = responseText.trim();
  if (cleaned.startsWith('```json')) cleaned = cleaned.slice(7);
  else if (cleaned.startsWith('```')) cleaned = cleaned.slice(3);
  if (cleaned.endsWith('```')) cleaned = cleaned.slice(0, -3);
  cleaned = cleaned.trim();
  
  const parsed = JSON.parse(cleaned);
  
  // Check if LLM flagged input as invalid/nonsensical
  if (parsed.isInvalid === true) {
    const reason = parsed.invalidReason || "I couldn't understand your request. Please describe a real shopping situation like 'guests coming for dinner' or 'gym prep for the week'.";
    throw new Error(reason);
  }
  
  if (!parsed.situationName || typeof parsed.situationName !== 'string') {
    throw new Error('Invalid response: missing situationName');
  }
  if (!parsed.calculatedBudget || typeof parsed.calculatedBudget !== 'number') {
    throw new Error('Invalid response: missing calculatedBudget');
  }
  if (!Array.isArray(parsed.recommendedItems)) {
    throw new Error('Invalid response: missing recommendedItems');
  }
  
  return parsed as LLMManifestResponse;
}

function mapToCartItems(response: LLMManifestResponse): ParsedManifest {
  const validItems: CartItem[] = [];
  const inventoryMap = new Map<string, Product>();
  mockInventory.forEach(p => inventoryMap.set(p.id, p));
  
  for (const item of response.recommendedItems) {
    const product = inventoryMap.get(item.productId);
    if (product) {
      validItems.push({
        product,
        quantity: Math.min(Math.max(item.quantity || 1, 1), 10)
      });
    }
  }
  
  // BUDGET ENFORCEMENT: If total exceeds budget, remove items from the end until it fits
  const budget = response.calculatedBudget;
  let total = validItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  
  while (total > budget && validItems.length > 1) {
    const removed = validItems.pop()!;
    total -= removed.product.price * removed.quantity;
  }
  
  return {
    situationName: response.situationName,
    calculatedBudget: response.calculatedBudget,
    recommendedItems: validItems,
    budgetBasisDescription: response.budgetBasisDescription || '',
    unavailableItems: response.unavailableItems?.filter(i => i && i.length > 0)
  };
}

export async function analyzeSituation(
  situationText: string,
  budgetProfileActive: boolean,
  budgetProfileRemaining: number,
  budgetProfileLimit: number
): Promise<ParsedManifest> {
  if (!isLLMConfigured()) {
    throw new Error('API key not configured. Please add your API key to the .env file.');
  }
  
  const trimmed = situationText.trim();
  if (trimmed.length < 2) {
    throw new Error('Please describe your situation in more detail.');
  }
  
  const explicitBudget = extractBudgetFromText(trimmed);
  
  const budgetConstraints: BudgetConstraints = {
    explicitAmount: explicitBudget,
    budgetProfileActive,
    budgetProfileRemaining,
    budgetProfileLimit
  };
  
  const systemPrompt = buildSystemPrompt();
  const userPrompt = buildUserPrompt(trimmed, budgetConstraints);
  
  // Retry logic (max 2 retries)
  let lastError: Error | null = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      if (attempt > 0) {
        await new Promise(resolve => setTimeout(resolve, attempt * 1500));
      }
      
      const responseText = await callLLM(systemPrompt, userPrompt);
      const parsed = parseAndValidateResponse(responseText);
      const manifest = mapToCartItems(parsed);
      
      if (manifest.recommendedItems.length === 0) {
        manifest.budgetBasisDescription = 'No matching products found in our inventory for this situation. Try describing differently.';
      }
      
      return manifest;
    } catch (error: any) {
      lastError = error;
      // Don't retry on auth/config errors or invalid input rejections
      if (error.message?.includes('API key') || error.message?.includes('401') || error.message?.includes('403') || error.message?.includes("doesn't describe") || error.message?.includes("couldn't understand")) {
        throw error;
      }
    }
  }
  
  throw lastError || new Error('Failed to analyze situation. Please try again.');
}
