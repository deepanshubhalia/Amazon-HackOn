# Requirements Document

## Introduction

This feature replaces the hardcoded situation taxonomy and word-embedding matching system with a real AI-powered (LLM) situation analysis engine. The system enables users to describe any emergency or urgent situation via voice or text, and the AI dynamically builds an optimized shopping cart from available inventory within the user's budget. Additionally, the search bar is enhanced with proper no-results handling, and the voice input uses the Web Speech API reliably with graceful degradation.

## Glossary

- **Situation_Parser**: The AI-powered service that analyzes user-described situations and returns a list of recommended products with quantities and budget allocation
- **Voice_Input_Module**: The component responsible for capturing speech via the Web Speech API and converting it to text for situation analysis
- **Inventory**: The set of available products (mockInventory) from which the AI selects items to build the cart
- **Budget_Engine**: The subsystem that determines the target budget for a situation based on explicit user input, pre-set budget profile, or AI estimation
- **Search_Filter**: The component that filters products from inventory based on user-typed queries in the header search bar
- **LLM_Service**: The external AI API (e.g., OpenAI or Google Gemini) integrated client-side to perform natural language understanding of situations
- **Manifest**: The AI-generated result containing the situation name, calculated budget, recommended items, and budget basis description
- **Cart**: The user's shopping cart where recommended items from the AI manifest or manual browsing are accumulated

## Requirements

### Requirement 1: AI-Powered Situation Analysis

**User Story:** As a user in an urgent situation, I want to describe my situation in natural language and have the AI understand it from any possible scenario, so that I receive relevant product recommendations without being limited to predefined categories.

#### Acceptance Criteria

1. WHEN a user submits a situation description of 1 to 500 characters via text input, THE Situation_Parser SHALL send the description along with the full Inventory product list to the LLM_Service for analysis
2. WHEN the LLM_Service receives a situation description, THE Situation_Parser SHALL return a structured Manifest containing: situation name, recommended product IDs (between 1 and 15 items) with quantities (each between 1 and 10), calculated budget, and budget basis description
3. THE Situation_Parser SHALL handle any free-form situation description without being restricted to a fixed set of categories or keywords
4. WHEN the LLM_Service returns recommended product IDs, THE Situation_Parser SHALL only include products that exist in the current Inventory
5. IF the LLM_Service is unreachable or returns an error, THEN THE Situation_Parser SHALL display an error message indicating the service is temporarily unavailable and present a retry option allowing up to 3 consecutive retry attempts
6. IF the user submits an empty description or a description shorter than 2 characters, THEN THE Situation_Parser SHALL reject the input and display a message indicating that a longer situation description is required
7. WHEN a situation description contains an explicit budget amount (e.g., "under 500 rupees", "₹300 budget"), THE Budget_Engine SHALL use that explicit amount as the target budget for the Manifest
8. WHILE a budget profile is active and no explicit budget is mentioned, THE Budget_Engine SHALL cap the Manifest total at the user's remaining budget for the current budget period
9. WHILE no budget profile is active and no explicit budget is mentioned, THE Budget_Engine SHALL request the LLM_Service to estimate a budget based on the historical platform average order value for the identified situation category plus a 15% padding margin
10. IF the LLM_Service returns a Manifest where no recommended products fit within the calculated budget, THEN THE Situation_Parser SHALL return the single lowest-priced matching product and indicate that the budget is insufficient to fulfill the full recommendation

### Requirement 2: Voice Input with Web Speech API

**User Story:** As a user, I want to speak my situation into the microphone and have it accurately transcribed and processed, so that I can quickly describe urgent needs hands-free.

#### Acceptance Criteria

1. WHEN the user taps the microphone button, IF the browser supports the Web Speech API, THEN THE Voice_Input_Module SHALL activate SpeechRecognition with language set to en-US and continuous mode disabled, and display a visible listening indicator (animated waveform and pulsing microphone icon)
2. WHILE the SpeechRecognition is active, THE Voice_Input_Module SHALL display interim transcription results within 500 milliseconds of receiving each interim result event from the SpeechRecognition API
3. WHEN the SpeechRecognition produces a final result containing at least one non-whitespace character, THE Voice_Input_Module SHALL populate the text input field with the transcribed text, dismiss the listening indicator, and submit the text to the Situation_Parser without requiring additional user action
4. IF the browser does not support the Web Speech API, THEN THE Voice_Input_Module SHALL hide the microphone button's active state and display an inline message stating that voice input is unavailable in the current browser, while keeping the text input field enabled and focused for manual entry
5. IF the SpeechRecognition encounters an error (no-speech, audio-capture, or network), THEN THE Voice_Input_Module SHALL stop the listening session, display a message indicating the specific error type encountered, and present a retry option that re-initiates SpeechRecognition when tapped
6. WHEN the user taps the cancel button during active listening, THE Voice_Input_Module SHALL stop the SpeechRecognition session, discard any interim transcription text, clear the input field of any partial results, and return the interface to the idle text input state
7. IF the SpeechRecognition ends without producing a final result containing at least one non-whitespace character (e.g., silence timeout), THEN THE Voice_Input_Module SHALL stop the listening session, display a message indicating no speech was detected, and return to the idle text input state without submitting to the Situation_Parser

### Requirement 3: Budget-Optimized Cart Building

**User Story:** As a budget-conscious user, I want the AI to build my situation cart within my budget constraints, so that I do not overspend during urgent purchases.

#### Acceptance Criteria

1. THE Situation_Parser SHALL instruct the LLM_Service to select products whose combined total does not exceed the calculated budget
2. WHILE the calculated budget is below ₹500, WHEN building the Manifest, THE Situation_Parser SHALL sort candidate products by quality tier (budget-alternative first, then standard, then premium) and by ascending price, excluding premium products unless no budget-alternative or standard options exist for a required category
3. WHEN building the Manifest, THE Situation_Parser SHALL select at most one product per product category before adding additional items from already-represented categories, ensuring a minimum of 2 distinct product categories in the final Manifest when the budget allows
4. WHEN the user clicks "1-Click Apply AI Manifest", THE Cart SHALL add all recommended items from the Manifest with their specified quantities
5. WHEN the user clicks "1-Click Apply AI Manifest", THE Budget_Engine SHALL set the situational budget to the Manifest's calculated budget amount with the budget period set to "Before Every Purchase" mode
6. IF the calculated budget is insufficient to include any single product from the relevant categories, THEN THE Situation_Parser SHALL display a message indicating that no items fit within the budget and recommend the user increase the target budget amount

### Requirement 4: Inventory Mismatch Handling

**User Story:** As a user, I want to be informed when requested items are not available in inventory, so that I know what cannot be fulfilled and can consider alternatives.

#### Acceptance Criteria

1. WHEN the LLM_Service suggests items whose target SKU classes map to no matching product IDs in the Inventory, THE Situation_Parser SHALL exclude those items from the Manifest recommended items list
2. WHEN one or more suggested items are excluded due to no inventory match, THE Situation_Parser SHALL display a notification within the Manifest view listing each excluded item by its SKU class name
3. WHEN items are excluded due to no inventory match, THE Situation_Parser SHALL suggest up to 3 alternative products per excluded item from the same product category in the Inventory
4. IF all items suggested by the LLM_Service have no matching products in the Inventory, THEN THE Situation_Parser SHALL display a message indicating that no items could be fulfilled and shall not present an empty Manifest item list

### Requirement 5: Search Bar Filtering with No-Results Handling

**User Story:** As a user, I want to search for specific products in the header search bar and see clear feedback when no matches are found, so that I can quickly locate items or know they are unavailable.

#### Acceptance Criteria

1. WHEN the user types in the search bar, THE Search_Filter SHALL filter products from Inventory by matching the trimmed query against product name, category, and brand fields using case-insensitive substring matching
2. WHEN the search query matches zero products, THE Search_Filter SHALL display a "No products found" message with a suggestion to try different keywords or use the AI Situation feature
3. WHEN the user types or modifies text in the search bar, THE Search_Filter SHALL update displayed results within 300 milliseconds of the last keystroke without requiring a submit action
4. WHEN the user clears all text from the search bar (resulting in an empty input value), THE Search_Filter SHALL restore the full unfiltered product listing showing all inventory items
5. IF the search bar contains only whitespace characters, THEN THE Search_Filter SHALL treat the input as empty and display the full unfiltered product listing

### Requirement 6: LLM API Integration

**User Story:** As a developer, I want a configurable LLM API integration layer, so that the AI situation analysis can work with different providers (OpenAI, Gemini) and the API key can be managed securely.

#### Acceptance Criteria

1. THE LLM_Service SHALL read the API endpoint provider from the VITE_AI_PROVIDER environment variable and the API key from the VITE_AI_API_KEY environment variable at application startup, supporting at minimum the values "openai" and "gemini" for VITE_AI_PROVIDER
2. IF the VITE_AI_API_KEY environment variable is empty, undefined, or not set, THEN THE LLM_Service SHALL display a setup prompt in the Situation Sheet that identifies the missing variable name and instructs the user to add their API key to the environment configuration
3. THE LLM_Service SHALL send a structured prompt to the configured AI provider that includes the situation description text entered by the user, the available Inventory (product names, IDs, prices, and categories), and the user's current budget constraints (limit and remaining amount)
4. WHEN the LLM_Service receives a valid response from the AI provider, THE LLM_Service SHALL parse the response into the structured Manifest format containing a situation name, calculated budget, list of recommended CartItems (each with product reference and quantity), and a budget basis description
5. IF the LLM_Service receives a response that cannot be parsed into the structured Manifest format, THEN THE LLM_Service SHALL display an error message in the Situation Sheet indicating the response was unreadable and offer the user the option to retry
6. WHILE awaiting the LLM_Service response, THE Situation_Parser SHALL display a loading state with a visible animated indicator to communicate that processing is in progress
7. IF the LLM_Service response takes longer than 15 seconds, THEN THE Situation_Parser SHALL display a timeout message and offer a retry option, allowing a maximum of 3 consecutive retry attempts before displaying a final failure message instructing the user to try again later
