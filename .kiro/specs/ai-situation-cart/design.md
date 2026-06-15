# Design Document: AI Situation Cart

## Overview

This feature replaces the existing hardcoded situation taxonomy and word-embedding matching system in `useSituationParser.ts` with a real LLM-powered analysis engine. The system calls OpenAI or Google Gemini APIs directly from the client to dynamically interpret any free-form situation description and build a budget-optimized shopping cart from the available inventory.

Key changes:
1. **New LLM Service layer** (`src/services/llmService.ts`) — configurable API client supporting OpenAI and Gemini providers
2. **Refactored `useSituationParser` hook** — becomes async, delegates classification and cart building to the LLM instead of local vector math
3. **Updated `SituationSheet` component** — loading states, error handling, retry logic, and proper Web Speech API integration
4. **Search no-results UI** in `HomeScreen` — displays helpful feedback when no products match
5. **Environment variable configuration** — `VITE_AI_PROVIDER` and `VITE_AI_API_KEY`

### Design Decisions

| Decision | Rationale |
|----------|-----------|
| Client-side LLM calls | No backend exists; keeps the architecture simple for a hackathon project. API key is stored in `.env` and exposed via Vite's `import.meta.env`. |
| Single structured prompt with JSON schema | Reduces multi-turn latency; one call returns the full manifest. |
| Provider abstraction via strategy pattern | Allows switching between OpenAI and Gemini with the same interface. |
| Retry with exponential backoff (max 3) | Handles transient network/rate-limit failures gracefully. |
| 15-second timeout per request | Prevents UI from appearing frozen on slow responses. |
| Keep `mockInventory` as the source of truth | LLM selects from product IDs in the inventory; no new products are invented. |

---

## Architecture

```mermaid
graph TD
    subgraph Browser
        UI[SituationSheet Component]
        VIM[Voice Input Module<br/>Web Speech API]
        HP[useSituationParser Hook]
        LLM[LLM Service Layer]
        BC[BudgetContext]
        INV[mockInventory]
        HS[HomeScreen<br/>Search Filter]
    end

    subgraph External
        OAI[OpenAI API]
        GEM[Gemini API]
    end

    VIM -->|transcribed text| UI
    UI -->|situation text| HP
    HP -->|inventory + budget + text| LLM
    LLM -->|structured manifest JSON| HP
    HP -->|validated manifest| UI
    UI -->|1-Click Apply| BC
    BC -->|cart state| HS
    LLM -->|HTTP POST| OAI
    LLM -->|HTTP POST| GEM
    HP -->|reads products| INV
    HP -->|reads budget| BC
```

### Data Flow

1. User speaks/types a situation → `SituationSheet` captures text
2. `useSituationParser.parseSituation(text)` is called (now async)
3. Hook reads `mockInventory` and `budgetProfile` from context
4. Hook calls `llmService.analyze(...)` with situation, inventory summary, and budget constraints
5. LLM returns structured JSON manifest
6. Hook validates product IDs against inventory, filters out invalid ones
7. Hook returns `Manifest` to component for display
8. User clicks "1-Click Apply AI Manifest" → items added to cart via `BudgetContext`

---

## Components and Interfaces

### 1. LLM Service (`src/services/llmService.ts`)

```typescript
// Provider configuration
export type AIProvider = 'openai' | 'gemini';

export interface LLMConfig {
  provider: AIProvider;
  apiKey: string;
}

// The prompt payload sent to the LLM
export interface LLMRequest {
  situationDescription: string;
  inventory: InventorySummaryItem[];
  budgetConstraints: BudgetConstraints;
}

export interface InventorySummaryItem {
  id: string;
  name: string;
  price: number;
  category: string;
  quality: string;
  brand: string;
}

export interface BudgetConstraints {
  explicitAmount: number | null;       // User-specified budget from text
  budgetProfileActive: boolean;
  budgetProfileRemaining: number;
  budgetProfileLimit: number;
}

// The structured response expected from the LLM
export interface LLMManifestResponse {
  situationName: string;
  calculatedBudget: number;
  budgetBasisDescription: string;
  recommendedItems: Array<{
    productId: string;
    quantity: number;
  }>;
  excludedSkuClasses?: string[];       // Items LLM wanted but aren't in inventory
}

// Service interface
export interface ILLMService {
  isConfigured(): boolean;
  analyze(request: LLMRequest): Promise<LLMManifestResponse>;
}
```

**Implementation Details:**
- Reads `import.meta.env.VITE_AI_PROVIDER` and `import.meta.env.VITE_AI_API_KEY` at module load
- OpenAI: POST to `https://api.openai.com/v1/chat/completions` with `gpt-4o-mini` model, `response_format: { type: "json_object" }`
- Gemini: POST to `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent` with JSON mode
- Timeout: 15 seconds via `AbortController`
- Retry: up to 3 attempts with 1s/2s/4s backoff on network errors or 5xx responses
- Parses response and validates against expected JSON shape; throws `LLMParseError` if malformed

### 2. Refactored `useSituationParser` Hook (`src/hooks/useSituationParser.ts`)

```typescript
export interface Manifest {
  situationName: string;
  calculatedBudget: number;
  recommendedItems: CartItem[];
  budgetBasisDescription: string;
  excludedItems?: Array<{ skuClass: string; alternatives: Product[] }>;
}

export interface SituationParserState {
  isLoading: boolean;
  error: string | null;
  manifest: Manifest | null;
  retryCount: number;
}

export interface UseSituationParserReturn {
  state: SituationParserState;
  parseSituation: (input: string) => Promise<void>;
  retry: () => Promise<void>;
  reset: () => void;
  isConfigured: boolean;
}
```

**Key behaviors:**
- Validates input length (2–500 characters, non-whitespace-only)
- Extracts explicit budget from text using regex (₹, Rs, INR patterns)
- Builds `LLMRequest` with inventory summary (id, name, price, category, quality, brand only — minimizes token usage)
- Calls `llmService.analyze()`
- Maps returned `productId` values to actual `Product` objects from `mockInventory`
- Filters out IDs not found in inventory; tracks excluded items
- If budget < ₹500, instructs LLM to prefer budget-alternative tier
- Ensures minimum 2 distinct categories in result
- Falls back to cheapest single product if budget insufficient

### 3. Updated `SituationSheet` Component

**State additions:**
- `isLoading: boolean` — shows spinner/skeleton during LLM call
- `error: string | null` — displays error banner with retry button
- `retryCount: number` — tracks consecutive retries (max 3)
- `isConfigured: boolean` — from hook; shows setup prompt if API key missing

**Voice Input fixes:**
- Check `window.SpeechRecognition || window.webkitSpeechRecognition` for support
- If unsupported: hide mic active state, show inline "Voice input unavailable" message, keep text input focused
- On `onerror`: show specific error type (no-speech, audio-capture, network), offer retry button
- On cancel: call `recognition.stop()`, discard interim text, clear input
- On silence timeout (onend without final result): show "No speech detected" message, return to idle
- Auto-submit on final result (at least one non-whitespace char)
- Display interim results within 500ms of receiving them

**Loading state UI:**
- Skeleton animation over manifest area
- "Analyzing your situation..." text with animated dots
- Disable input and mic button while loading

**Error state UI:**
- Orange/red banner with error message
- "Retry" button (if retryCount < 3)
- "Try again later" message after 3 failures

### 4. HomeScreen Search No-Results UI

In the product grid area of `HomeScreen.tsx`, when `getFilteredProducts()` returns empty:

```tsx
{displayedProducts.length === 0 && searchQuery.trim() !== '' && (
  <div className="no-results-container">
    <SearchX size={48} />
    <h4>No products found for "{searchQuery}"</h4>
    <p>Try different keywords or use the AI Situation feature to describe what you need.</p>
    <button onClick={onOpenSituation}>
      <Sparkles size={14} /> Try AI Situation
    </button>
  </div>
)}
```

- Shows when search query is non-empty and results are zero
- Suggests trying different keywords
- CTA button to open SituationSheet as alternative discovery path
- Whitespace-only input treated as empty (restores full listing)

### 5. Environment Configuration

**.env.example:**
```env
VITE_AI_PROVIDER=openai
VITE_AI_API_KEY=your-api-key-here
```

- `VITE_AI_PROVIDER`: `"openai"` | `"gemini"` (defaults to `"openai"` if not set)
- `VITE_AI_API_KEY`: Required; if missing, SituationSheet shows setup instructions
- Vite exposes these at build time via `import.meta.env.VITE_*`

---

## Data Models

### Manifest (internal app state)

```typescript
interface Manifest {
  situationName: string;              // e.g., "Late Night Party Prep"
  calculatedBudget: number;           // Target budget in ₹
  recommendedItems: CartItem[];       // Products from mockInventory with quantities
  budgetBasisDescription: string;     // Human-readable budget explanation
  excludedItems?: Array<{
    skuClass: string;                 // What the LLM wanted
    alternatives: Product[];          // Up to 3 alternatives from same category
  }>;
}
```

### LLM Prompt Structure (sent to API)

The system prompt instructs the LLM to act as a grocery shopping assistant. The user message contains:

```json
{
  "situation": "sudden dinner guests arriving in 30 mins",
  "inventory": [
    { "id": "d1", "name": "Organic A2 Cow Milk (1L)", "price": 110, "category": "Dairy & Bread", "quality": "premium", "brand": "Pride of Cows" },
    ...
  ],
  "budget": {
    "explicitAmount": null,
    "profileActive": true,
    "remaining": 800,
    "limit": 1500
  },
  "rules": [
    "Select 1-15 products from the inventory list only",
    "Each quantity between 1-10",
    "Total must not exceed calculated budget",
    "Prefer budget-alternative and standard quality if budget < 500",
    "Cover at least 2 distinct categories",
    "One product per category first before duplicating categories"
  ]
}
```

### LLM Expected Response (JSON)

```json
{
  "situationName": "Sudden Dinner Guests",
  "calculatedBudget": 800,
  "budgetBasisDescription": "Capped at ₹800 based on your remaining cycle budget.",
  "recommendedItems": [
    { "productId": "tax_chips", "quantity": 2 },
    { "productId": "tax_coke", "quantity": 3 },
    { "productId": "tax_sweets", "quantity": 1 },
    { "productId": "tax_plates", "quantity": 1 }
  ],
  "excludedSkuClasses": []
}
```

---


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Input validation rejects short and whitespace-only descriptions

*For any* string of length 0 or 1, or any string composed entirely of whitespace characters, calling `parseSituation` SHALL reject the input without invoking the LLM service, and return an error state indicating a longer description is required.

**Validates: Requirements 1.6**

### Property 2: Valid descriptions are forwarded to LLM with correct payload shape

*For any* string of 2–500 non-whitespace-only characters, calling `parseSituation` SHALL invoke the LLM service with a request payload containing the original description text, the complete inventory list (all product IDs present), and budget constraints reflecting the current budget profile state.

**Validates: Requirements 1.1, 1.3**

### Property 3: Manifest only contains valid inventory product IDs

*For any* LLM response containing a list of `productId` values, the resulting manifest's `recommendedItems` SHALL only include products whose IDs exist in `mockInventory`. Any product ID returned by the LLM that does not match an inventory entry SHALL be excluded from the manifest.

**Validates: Requirements 1.4, 4.1**

### Property 4: Manifest structure invariants hold

*For any* valid LLM response that produces a non-empty manifest, the manifest SHALL contain between 1 and 15 recommended items, each with a quantity between 1 and 10, a non-empty `situationName`, a positive `calculatedBudget`, and a non-empty `budgetBasisDescription`.

**Validates: Requirements 1.2**

### Property 5: Explicit budget extraction from description

*For any* situation description containing a recognizable budget pattern (₹N, Rs N, Rs. N, INR N, or "N rupees" where N is a numeric value), the manifest's `calculatedBudget` SHALL equal that extracted numeric value N.

**Validates: Requirements 1.7**

### Property 6: Budget capping when profile is active

*For any* active budget profile with a remaining amount R, and any situation description without an explicit budget mention, the manifest's `calculatedBudget` SHALL NOT exceed R.

**Validates: Requirements 1.8**

### Property 7: Category diversity in manifest

*For any* manifest with 2 or more recommended items and a calculated budget sufficient to cover at least 2 products from different categories, the manifest SHALL contain items from at least 2 distinct product categories.

**Validates: Requirements 3.3**

### Property 8: Excluded items tracking with alternatives

*For any* LLM response where one or more recommended product IDs do not exist in inventory, the manifest's `excludedItems` list SHALL contain an entry for each excluded SKU class, and each entry SHALL include up to 3 alternative products from the same product category that DO exist in inventory.

**Validates: Requirements 4.2, 4.3**

### Property 9: Search filter correctness

*For any* non-empty, non-whitespace search query string Q, the search results SHALL include a product if and only if the trimmed, lowercased Q is a substring of the product's lowercased name, category, or brand.

**Validates: Requirements 5.1**

### Property 10: Empty and whitespace-only search restores full listing

*For any* search query that is empty or contains only whitespace characters, the displayed product list SHALL equal the complete unfiltered inventory.

**Validates: Requirements 5.4, 5.5**

### Property 11: LLM response JSON parsing round-trip

*For any* valid `LLMManifestResponse` JSON object (containing situationName string, calculatedBudget number, budgetBasisDescription string, and recommendedItems array of {productId, quantity} objects), serializing it to JSON and parsing it back through the LLM response parser SHALL produce an equivalent `LLMManifestResponse` object.

**Validates: Requirements 6.4**

---

## Error Handling

| Error Scenario | Handling Strategy | User-Facing Behavior |
|---|---|---|
| API key missing/empty | Check at service initialization | Show setup prompt in SituationSheet with env variable name and instructions |
| Network error / LLM unreachable | Catch fetch error, increment retry counter | "Service temporarily unavailable" banner + Retry button (up to 3 attempts) |
| LLM returns 4xx (invalid request) | Do not retry (client error) | "Unable to process request. Please rephrase your situation." |
| LLM returns 5xx (server error) | Retry with exponential backoff | Show loading during retry; after 3 failures show "Try again later" |
| Response timeout (>15s) | `AbortController` abort signal | "Request timed out" + Retry button |
| Malformed JSON response | Catch parse error, treat as retryable | "Response was unreadable" + Retry option |
| All recommended items excluded (no inventory match) | Return empty manifest with message | "No items could be fulfilled from current inventory" |
| Budget too low for any product | Return cheapest single product or empty with message | "Budget insufficient — consider increasing your budget" |
| Empty/short input (< 2 chars) | Reject before LLM call | "Please describe your situation in more detail (at least 2 characters)" |
| Speech recognition error | Display specific error type | Show error type (no-speech/audio-capture/network) + Retry mic button |
| Browser lacks Speech API | Feature detection at component mount | Hide mic active state; show "Voice unavailable in this browser" inline |
| Silence timeout (no speech detected) | onend fires without final result | "No speech detected" message; return to idle state |

### Retry Strategy

```
Attempt 1: Immediate
Attempt 2: Wait 1 second
Attempt 3: Wait 2 seconds
After 3 failures: Show final failure message, disable retry button
```

Retries apply to: network errors, 5xx responses, timeouts, and malformed responses.
Retries do NOT apply to: 4xx client errors, input validation failures.

---

## Testing Strategy

### Property-Based Tests (using `fast-check`)

The project will add `fast-check` as a dev dependency for property-based testing. Each property test runs a minimum of 100 iterations with randomly generated inputs.

**Tests to implement:**

1. **Input validation** (Property 1): Generate random strings of length 0-1 and whitespace-only strings; verify rejection.
2. **Payload forwarding** (Property 2): Generate random valid descriptions (2-500 chars); verify LLM mock receives correct payload.
3. **Inventory filtering** (Property 3): Generate LLM responses with random mix of valid/invalid product IDs; verify only valid ones in manifest.
4. **Manifest structure** (Property 4): Generate valid LLM responses; verify bounds (1-15 items, qty 1-10, required fields).
5. **Budget extraction** (Property 5): Generate descriptions with random budget patterns; verify extracted amount matches.
6. **Budget capping** (Property 6): Generate active profiles with random remaining amounts; verify manifest budget ≤ remaining.
7. **Category diversity** (Property 7): Generate manifests with multiple items; verify ≥ 2 categories.
8. **Excluded items + alternatives** (Property 8): Generate responses with invalid IDs; verify exclusion tracking and alternatives.
9. **Search filter** (Property 9): Generate random queries and verify correct inclusion/exclusion of products.
10. **Empty search** (Property 10): Generate whitespace/empty strings; verify full inventory returned.
11. **JSON parsing** (Property 11): Generate valid response objects; verify serialization round-trip.

**Tag format:** `Feature: ai-situation-cart, Property {N}: {title}`

### Unit Tests (using Vitest)

- LLM service configuration (reads env vars, validates provider)
- Retry logic (3 attempts with backoff timing)
- Timeout handling (AbortController fires at 15s)
- Error state transitions in `useSituationParser`
- Voice input: cancel discards interim text
- Voice input: auto-submit on final non-whitespace result
- 1-Click Apply adds items to cart with correct quantities
- Budget set to "Before Every Purchase" on apply
- No-results UI renders when search returns empty
- Setup prompt shown when API key missing

### Integration Tests

- Full flow: type situation → loading state → manifest displayed → apply → cart updated
- Voice flow: mic click → interim display → final result → auto-submit → manifest
- Search → no results → click "Try AI Situation" → SituationSheet opens

### Test Configuration

```json
{
  "devDependencies": {
    "fast-check": "^3.x",
    "vitest": "^3.x",
    "@testing-library/react": "^16.x"
  }
}
```

Each property test: minimum 100 iterations (`fc.assert(property, { numRuns: 100 })`).
