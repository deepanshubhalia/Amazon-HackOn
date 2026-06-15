# Implementation Plan: AI Situation Cart

## Overview

Replace the hardcoded situation taxonomy and word-embedding matching system with a real LLM-powered situation analysis engine. Implementation covers the LLM service layer, refactored async situation parser hook, updated UI components with loading/error/retry states, proper Web Speech API integration, search no-results handling, and comprehensive property-based and unit tests.

## Tasks

- [ ] 1. Environment configuration and LLM service layer
  - [ ] 1.1 Create `.env.example` with `VITE_AI_PROVIDER` and `VITE_AI_API_KEY` variables, and update `.gitignore` to exclude `.env`
    - Create `.env.example` at project root with documented variables
    - Ensure `.env` is in `.gitignore`
    - _Requirements: 6.1, 6.2_

  - [ ] 1.2 Create `src/services/llmService.ts` with provider abstraction, API calls, timeout, and retry logic
    - Implement `ILLMService` interface with `isConfigured()` and `analyze()` methods
    - Read `import.meta.env.VITE_AI_PROVIDER` and `import.meta.env.VITE_AI_API_KEY`
    - Implement OpenAI provider: POST to `https://api.openai.com/v1/chat/completions` with `gpt-4o-mini` model and `response_format: { type: "json_object" }`
    - Implement Gemini provider: POST to `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent` with JSON mode
    - Implement 15-second timeout via `AbortController`
    - Implement retry with exponential backoff (1s/2s/4s) for network errors, 5xx, and timeouts; max 3 attempts
    - Do not retry on 4xx client errors
    - Build structured prompt containing situation description, inventory summary, budget constraints, and rules
    - Parse and validate LLM JSON response against `LLMManifestResponse` shape; throw `LLMParseError` if malformed
    - Export types: `AIProvider`, `LLMConfig`, `LLMRequest`, `InventorySummaryItem`, `BudgetConstraints`, `LLMManifestResponse`, `ILLMService`
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7_

  - [ ]* 1.3 Write property test for LLM response JSON parsing round-trip
    - **Property 11: LLM response JSON parsing round-trip**
    - Generate valid `LLMManifestResponse` objects with fast-check; verify serialization and re-parsing produces equivalent result
    - **Validates: Requirements 6.4**

- [ ] 2. Refactor `useSituationParser` hook to async LLM-based parsing
  - [ ] 2.1 Rewrite `src/hooks/useSituationParser.ts` to async hook with state management
    - Remove all hardcoded taxonomy, word embeddings, and cosine similarity logic
    - Implement `UseSituationParserReturn` interface with `state`, `parseSituation`, `retry`, `reset`, and `isConfigured`
    - Add input validation: reject empty, < 2 chars, or whitespace-only input with error message
    - Extract explicit budget from text using regex patterns (₹N, Rs N, Rs. N, INR N, "N rupees")
    - Build `LLMRequest` with full inventory summary (id, name, price, category, quality, brand) and budget constraints from `BudgetContext`
    - Call `llmService.analyze()` and handle loading/error/success states
    - Map returned `productId` values to actual `Product` objects from `mockInventory`
    - Filter out product IDs not in inventory; track excluded items with up to 3 alternatives from same category
    - If all items excluded, set error state indicating no items could be fulfilled
    - If budget insufficient for any product, return cheapest single product or display message
    - Ensure minimum 2 distinct categories when budget allows
    - Cap manifest budget at remaining budget when profile is active and no explicit budget mentioned
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 1.10, 3.1, 3.2, 3.3, 3.6, 4.1, 4.2, 4.3, 4.4_

  - [ ]* 2.2 Write property test for input validation
    - **Property 1: Input validation rejects short and whitespace-only descriptions**
    - Generate random strings of length 0-1 and whitespace-only strings with fast-check; verify rejection without LLM invocation
    - **Validates: Requirements 1.6**

  - [ ]* 2.3 Write property test for valid descriptions payload forwarding
    - **Property 2: Valid descriptions are forwarded to LLM with correct payload shape**
    - Generate random valid descriptions (2-500 non-whitespace-only chars); mock LLM service and verify request payload contains description, full inventory, and budget constraints
    - **Validates: Requirements 1.1, 1.3**

  - [ ]* 2.4 Write property test for inventory filtering
    - **Property 3: Manifest only contains valid inventory product IDs**
    - Generate LLM responses with random mix of valid/invalid product IDs; verify only valid ones appear in manifest
    - **Validates: Requirements 1.4, 4.1**

  - [ ]* 2.5 Write property test for manifest structure invariants
    - **Property 4: Manifest structure invariants hold**
    - Generate valid LLM responses; verify 1-15 items, qty 1-10, non-empty situationName, positive calculatedBudget, non-empty budgetBasisDescription
    - **Validates: Requirements 1.2**

  - [ ]* 2.6 Write property test for explicit budget extraction
    - **Property 5: Explicit budget extraction from description**
    - Generate descriptions with random budget patterns (₹N, Rs N, Rs. N, INR N); verify extracted amount matches
    - **Validates: Requirements 1.7**

  - [ ]* 2.7 Write property test for budget capping
    - **Property 6: Budget capping when profile is active**
    - Generate active budget profiles with random remaining amounts; verify manifest calculatedBudget ≤ remaining
    - **Validates: Requirements 1.8**

  - [ ]* 2.8 Write property test for category diversity
    - **Property 7: Category diversity in manifest**
    - Generate manifests with 2+ items and sufficient budget for 2 categories; verify ≥ 2 distinct categories
    - **Validates: Requirements 3.3**

  - [ ]* 2.9 Write property test for excluded items tracking
    - **Property 8: Excluded items tracking with alternatives**
    - Generate responses with invalid product IDs; verify exclusion tracking and up to 3 alternatives from same category
    - **Validates: Requirements 4.2, 4.3**

- [ ] 3. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 4. Update SituationSheet component with loading, error, retry, and voice fixes
  - [ ] 4.1 Refactor `src/components/SituationSheet.tsx` to use new async `useSituationParser` hook
    - Update component to use `state`, `parseSituation`, `retry`, `reset`, and `isConfigured` from hook
    - Add loading state UI: skeleton animation, "Analyzing your situation..." text with animated dots, disabled input and mic during load
    - Add error state UI: orange/red banner with error message, "Retry" button when retryCount < 3, "Try again later" after 3 failures
    - Add API key missing state: show setup prompt with env variable name and instructions when `isConfigured` is false
    - Remove the simulation fallback that randomly picks a predefined situation when Speech API is unavailable
    - Show excluded items notification in manifest view listing each excluded SKU class name
    - Display suggested alternatives for excluded items
    - _Requirements: 1.5, 6.2, 6.5, 6.6, 6.7, 4.2, 4.3, 4.4_

  - [ ] 4.2 Fix Web Speech API integration in SituationSheet
    - If browser does not support Web Speech API: hide mic active state, show inline "Voice input unavailable in this browser" message, keep text input focused
    - On `onerror`: stop listening, show specific error type (no-speech, audio-capture, network), present retry option
    - On cancel button: call `recognition.stop()`, discard interim text, clear input field, return to idle state
    - On silence timeout (onend without final result with non-whitespace content): show "No speech detected" message, return to idle
    - On final result with at least one non-whitespace char: populate input, dismiss listening indicator, auto-submit to parser
    - Display interim results within 500ms of receiving
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7_

  - [ ]* 4.3 Write unit tests for SituationSheet component
    - Test loading state renders during async operation
    - Test error banner displays with retry button
    - Test setup prompt shown when API key missing
    - Test cancel voice discards interim text
    - Test auto-submit on final speech result
    - Test 1-Click Apply adds items to cart with correct quantities
    - Test budget set to "Before Every Purchase" on apply
    - _Requirements: 2.3, 2.6, 3.4, 3.5, 6.6_

- [ ] 5. Add search no-results UI in HomeScreen
  - [ ] 5.1 Update `src/components/HomeScreen.tsx` with no-results feedback and whitespace handling
    - When `getFilteredProducts()` returns empty and search query is non-empty/non-whitespace: display "No products found" message with SearchX icon
    - Include suggestion to try different keywords or use AI Situation feature
    - Add CTA button to open SituationSheet from no-results state
    - Treat whitespace-only input as empty (restore full listing)
    - Ensure search updates within 300ms of last keystroke (debounce if needed)
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

  - [ ]* 5.2 Write property test for search filter correctness
    - **Property 9: Search filter correctness**
    - Generate random non-empty, non-whitespace query strings; verify results include products whose name, category, or brand contains the query (case-insensitive substring match)
    - **Validates: Requirements 5.1**

  - [ ]* 5.3 Write property test for empty/whitespace search restoring full listing
    - **Property 10: Empty and whitespace-only search restores full listing**
    - Generate empty or whitespace-only strings; verify displayed products equal full inventory
    - **Validates: Requirements 5.4, 5.5**

- [ ] 6. Install test dependencies and configure test framework
  - [ ] 6.1 Add `fast-check`, `vitest`, and `@testing-library/react` as dev dependencies and configure Vitest
    - Run `npm install --save-dev fast-check vitest @testing-library/react @testing-library/jest-dom jsdom`
    - Create `vitest.config.ts` with React plugin and jsdom environment
    - Add `"test": "vitest --run"` script to package.json
    - Create test setup file for `@testing-library/jest-dom` matchers
    - _Requirements: N/A (infrastructure)_

- [ ] 7. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties from the design document
- Unit tests validate specific examples and edge cases
- The LLM service is called directly from the client (no backend); API key is exposed via Vite environment variables
- The `mockInventory` remains the source of truth for product data; LLM selects from existing product IDs only

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "6.1"] },
    { "id": 1, "tasks": ["1.2", "5.1"] },
    { "id": 2, "tasks": ["1.3", "2.1"] },
    { "id": 3, "tasks": ["2.2", "2.3", "2.4", "2.5", "2.6", "2.7", "2.8", "2.9"] },
    { "id": 4, "tasks": ["4.1", "4.2", "5.2", "5.3"] },
    { "id": 5, "tasks": ["4.3"] }
  ]
}
```
