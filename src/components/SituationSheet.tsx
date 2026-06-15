import React, { useState, useRef, useEffect } from 'react';
import { useBudget } from '../context/BudgetContext';
import { useSituationParser } from '../hooks/useSituationParser';
import { X, Mic, Send, Sparkles, Check, AlertCircle, Loader, Trash2 } from 'lucide-react';
import type { CartItem } from '../types';

interface SituationSheetProps {
  onClose: () => void;
  onApplyAIManifest: () => void;
}

export const SituationSheet: React.FC<SituationSheetProps> = ({ onClose, onApplyAIManifest }) => {
  const { addToCart, setTempSituationBudget, setBudget } = useBudget();
  const { state, parseSituation, reset, isConfigured } = useSituationParser();

  const [inputText, setInputText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [transcriptionText, setTranscriptionText] = useState('');
  const [editedItems, setEditedItems] = useState<CartItem[]>([]);
  const recognitionRef = useRef<any>(null);

  const predefinedSituations = [
    'gym protein prep for the week',
    'sudden late night party with friends',
    'quick breakfast prep under 300 rupees',
    'sudden dinner guests arriving in 30 mins',
    'baby needs diapers and formula urgently',
    'going on a weekend trip tomorrow'
  ];

  // Cleanup speech recognition on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, []);

  // Sync editable items when manifest loads
  useEffect(() => {
    if (state.manifest) {
      setEditedItems([...state.manifest.recommendedItems]);
    } else {
      setEditedItems([]);
    }
  }, [state.manifest]);

  const handleRemoveItem = (productId: string) => {
    setEditedItems(prev => prev.filter(item => item.product.id !== productId));
  };

  const handleMicClick = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      // Browser doesn't support speech recognition
      alert('Voice input is not supported in your browser. Please type your situation instead.');
      return;
    }

    if (isListening) {
      // Stop listening
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-IN';

    recognitionRef.current = recognition;

    recognition.onstart = () => {
      setIsListening(true);
      setTranscriptionText('Listening to your situation...');
    };

    recognition.onresult = (event: any) => {
      const speechToText = event.results[0][0].transcript;
      setInputText(speechToText);
      handleParse(speechToText);
    };

    recognition.onerror = (event: any) => {
      console.error(event.error);
      setIsListening(false);
      if (event.error === 'no-speech') {
        setTranscriptionText('Microphone not available. Please check permissions.');
      } else if (event.error === 'not-allowed') {
        setTranscriptionText('Microphone permission denied. Please allow mic access.');
      } else {
        setTranscriptionText(`Error: ${event.error}. Tap mic to retry.`);
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
    };

    recognition.start();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputText.trim() !== '' && !state.isLoading) {
      handleParse(inputText.trim());
    }
  };

  const handleParse = (text: string) => {
    parseSituation(text);
  };

  const handleAddItems = () => {
    if (!state.manifest || editedItems.length === 0) return;
    editedItems.forEach(item => {
      addToCart(item.product, item.quantity);
    });
    setTempSituationBudget(state.manifest.calculatedBudget);
    setBudget(state.manifest.calculatedBudget, 'Before Every Purchase');
    onApplyAIManifest();
    onClose();
  };

  const manifestTotal = editedItems.reduce(
    (sum, item) => sum + (item.product.price * item.quantity), 0
  );

  // API key not configured state
  if (!isConfigured) {
    return (
      <div className="bottom-sheet-overlay">
        <div className="bottom-sheet" style={{ height: '50%', maxHeight: '50%' }}>
          <div className="sheet-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Sparkles size={20} color="var(--amazon-teal)" />
              <span className="sheet-title">AI Shop-for-Situation</span>
            </div>
            <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}>
              <X size={20} color="var(--text-secondary)" />
            </button>
          </div>
          <div className="sheet-content" style={{ padding: '24px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
            <AlertCircle size={48} color="var(--amazon-orange)" />
            <h3 style={{ fontSize: '16px', fontWeight: '700' }}>AI Setup Required</h3>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
              To use AI-powered situation analysis, add your Gemini API key to the <code>.env</code> file:
            </p>
            <code style={{ backgroundColor: '#f5f5f5', padding: '8px 12px', borderRadius: '6px', fontSize: '11px' }}>
              VITE_AI_API_KEY=your-key-here
            </code>
            <p style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
              Get a free key from <strong>Google AI Studio</strong>
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bottom-sheet-overlay">
      <div className="bottom-sheet" style={{ height: '85%', maxHeight: '85%', position: 'relative' }}>
        
        {/* Voice typing overlay screen */}
        {isListening && (
          <div 
            style={{
              position: 'absolute',
              top: 0, left: 0, width: '100%', height: '100%',
              backgroundColor: 'rgba(19, 25, 33, 0.96)',
              zIndex: 100,
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              padding: '24px', color: '#ffffff', textAlign: 'center',
              animation: 'fadeIn 0.25s ease-out'
            }}
          >
            {/* Animated Waveform */}
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '6px', height: '60px', marginBottom: '24px' }}>
              {[1, 2.5, 4, 2, 5, 3.5, 1.5, 3, 4.5, 2, 1].map((scale, i) => (
                <div 
                  key={i}
                  style={{
                    width: '4px', height: '100%', backgroundColor: 'var(--amazon-orange)',
                    borderRadius: '2px', transformOrigin: 'bottom',
                    transform: `scaleY(${scale * 0.2})`,
                    animation: 'voiceWave 0.8s ease-in-out infinite alternate',
                    animationDelay: `${i * 0.08}s`
                  }}
                />
              ))}
            </div>

            {/* Big Mic Button */}
            <div style={{
              width: '90px', height: '90px', borderRadius: '50%',
              backgroundColor: 'rgba(255, 153, 0, 0.2)', border: '3px solid var(--amazon-orange)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              animation: 'micPulse 1.5s infinite', marginBottom: '20px'
            }}>
              <Mic size={40} color="var(--amazon-orange)" />
            </div>

            <h3 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '8px', color: '#fff' }}>Listening...</h3>

            <div style={{
              backgroundColor: 'rgba(255, 255, 255, 0.1)', border: '1px solid rgba(255, 255, 255, 0.2)',
              borderRadius: '12px', padding: '16px 20px', width: '100%', maxWidth: '320px',
              minHeight: '60px', display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '15px', fontWeight: '500', fontStyle: 'italic', lineHeight: '1.4',
              color: '#e8e8e8'
            }}>
              {transcriptionText || 'Speak now...'}
            </div>

            <button 
              type="button" className="btn-secondary"
              onClick={() => {
                setIsListening(false);
                if (recognitionRef.current) {
                  recognitionRef.current.stop();
                  recognitionRef.current = null;
                }
                setTranscriptionText('');
                setInputText('');
              }}
              style={{ marginTop: '24px', width: 'auto', padding: '8px 20px', backgroundColor: 'transparent', borderColor: 'rgba(255,255,255,0.4)', color: '#ffffff', boxShadow: 'none' }}
            >
              Cancel
            </button>
          </div>
        )}

        {/* Header */}
        <div className="sheet-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={20} color="var(--amazon-teal)" />
            <span className="sheet-title">AI Shop-for-Situation</span>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}>
            <X size={20} color="var(--text-secondary)" />
          </button>
        </div>

        {/* Content */}
        <div className="sheet-content" style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '16px' }}>
          
          {!state.manifest ? (
            <>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                Tell the AI agent what you need to prepare for, and it will dynamically compile a budget-optimized basket.
              </p>

              {/* Input Form */}
              <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <div style={{ flex: 1, display: 'flex', alignItems: 'center', backgroundColor: '#f5f5f5', borderRadius: '24px', padding: '8px 16px', border: '1px solid var(--amazon-border-gray)' }}>
                  <input
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder="Describe your situation..."
                    disabled={isListening || state.isLoading}
                    style={{ flex: 1, border: 'none', outline: 'none', backgroundColor: 'transparent', fontSize: '14px', color: 'var(--text-primary)' }}
                  />
                  {inputText && !state.isLoading && (
                    <button type="button" onClick={() => setInputText('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#888', marginRight: '6px' }}>✕</button>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={inputText.trim() === '' || isListening || state.isLoading}
                  style={{
                    width: '40px', height: '40px', borderRadius: '50%',
                    backgroundColor: 'var(--amazon-orange)', border: 'none', color: '#fff',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                    opacity: (inputText.trim() === '' || isListening || state.isLoading) ? 0.6 : 1
                  }}
                >
                  <Send size={16} />
                </button>
              </form>

              {/* Loading State */}
              {state.isLoading && (
                <div style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px',
                  padding: '32px 16px', backgroundColor: 'var(--amazon-teal-light)',
                  borderRadius: '12px', border: '1px solid rgba(0,128,128,0.2)'
                }}>
                  <div style={{ animation: 'spin 1s linear infinite' }}>
                    <Loader size={32} color="var(--amazon-teal)" />
                  </div>
                  <h4 style={{ fontSize: '14px', fontWeight: '700', color: 'var(--amazon-teal)' }}>
                    Analyzing your situation...
                  </h4>
                  <p style={{ fontSize: '12px', color: 'var(--text-secondary)', textAlign: 'center' }}>
                    AI is understanding your needs and building an optimized cart
                  </p>
                </div>
              )}

              {/* Error State */}
              {state.error && !state.isLoading && (
                <div style={{
                  backgroundColor: '#fff3f3', border: '1px solid #ffcdd2',
                  borderRadius: '10px', padding: '12px 14px',
                  display: 'flex', flexDirection: 'column', gap: '8px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <AlertCircle size={18} color="#c62828" />
                    <p style={{ fontSize: '12.5px', color: '#c62828', fontWeight: '600', margin: 0, lineHeight: '1.4' }}>
                      {state.error}
                    </p>
                  </div>
                  <button
                    onClick={() => { reset(); setInputText(''); }}
                    style={{
                      alignSelf: 'flex-start', padding: '6px 14px', fontSize: '11px', fontWeight: '700',
                      backgroundColor: '#ffffff', border: '1px solid #e0e0e0', borderRadius: '16px', cursor: 'pointer', color: 'var(--text-primary)'
                    }}
                  >
                    Try Again
                  </button>
                </div>
              )}

              {/* Mic Button */}
              {!state.isLoading && (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', margin: '20px 0' }}>
                  <button
                    onClick={handleMicClick}
                    style={{
                      width: '70px', height: '70px', borderRadius: '50%',
                      backgroundColor: isListening ? 'rgba(255, 153, 0, 0.2)' : 'var(--amazon-teal-light)',
                      border: `2px solid ${isListening ? 'var(--amazon-orange)' : 'var(--amazon-teal)'}`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      cursor: 'pointer', transition: 'all 0.3s'
                    }}
                    className={isListening ? 'pulse-animation' : ''}
                  >
                    <Mic size={32} color={isListening ? 'var(--amazon-orange)' : 'var(--amazon-teal)'} />
                  </button>
                  <span style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '8px', fontWeight: '500' }}>
                    {isListening ? 'Listening...' : 'Tap to speak situation'}
                  </span>
                </div>
              )}

              {/* Predefined Suggestions */}
              {!state.isLoading && (
                <div>
                  <h4 style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-secondary)', marginBottom: '8px', textTransform: 'uppercase' }}>
                    Try asking for
                  </h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {predefinedSituations.map((sit, idx) => (
                      <button
                        key={idx}
                        onClick={() => { setInputText(sit); handleParse(sit); }}
                        disabled={state.isLoading}
                        style={{
                          padding: '10px 14px', backgroundColor: '#ffffff',
                          border: '1px solid var(--amazon-border-gray)', borderRadius: '8px',
                          fontSize: '12.5px', textAlign: 'left', cursor: 'pointer',
                          color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px'
                        }}
                      >
                        <span>{sit}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            // MANIFEST VIEW
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              
              {/* Manifest Header */}
              <div style={{
                backgroundColor: 'var(--amazon-teal-light)', border: '1.5px solid var(--amazon-teal)',
                borderRadius: '10px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '6px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ fontSize: '14px', fontWeight: '800', color: 'var(--amazon-teal)' }}>
                    📦 AI Manifest: {state.manifest.situationName}
                  </h3>
                  <button 
                    onClick={() => { reset(); setInputText(''); }}
                    style={{ background: 'none', border: 'none', color: 'var(--amazon-teal)', fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}
                  >
                    RESET
                  </button>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Target Budget:</span>
                  <span style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-primary)' }}>₹{state.manifest.calculatedBudget}</span>
                </div>
                <p style={{ fontSize: '10.5px', color: 'var(--text-secondary)', lineHeight: '1.4', fontStyle: 'italic' }}>
                  {state.manifest.budgetBasisDescription}
                </p>
              </div>

              {/* Unavailable Items Warning */}
              {state.manifest.unavailableItems && state.manifest.unavailableItems.length > 0 && (
                <div style={{
                  backgroundColor: '#fffcf5', border: '1px solid #ffeeba',
                  borderRadius: '8px', padding: '10px 12px', fontSize: '11.5px', color: '#856404'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                    <AlertCircle size={14} />
                    <span style={{ fontWeight: '700' }}>Some items not available in inventory:</span>
                  </div>
                  <ul style={{ margin: '4px 0 0 20px', padding: 0 }}>
                    {state.manifest.unavailableItems.map((item, idx) => (
                      <li key={idx} style={{ fontSize: '11px' }}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Items List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <h4 style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-secondary)' }}>
                  Items in Manifest ({editedItems.length} items)
                </h4>
                <div style={{ maxHeight: '220px', overflowY: 'auto', border: '1px solid var(--amazon-border-gray)', borderRadius: '8px', padding: '0 8px', backgroundColor: '#ffffff' }}>
                  {editedItems.length === 0 ? (
                    <div style={{ padding: '16px', textAlign: 'center', fontSize: '12px', color: 'var(--text-secondary)' }}>
                      All items removed. Click "Back to Search" to try again.
                    </div>
                  ) : (
                    editedItems.map((item: CartItem, idx: number) => (
                      <div key={item.product.id} style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        padding: '10px 0',
                        borderBottom: idx === editedItems.length - 1 ? 'none' : '1px solid #f0f0f0'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1 }}>
                          <span style={{ 
                            fontSize: '20px',
                            width: '28px',
                            height: '28px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            overflow: 'hidden'
                          }}>
                            {item.product.image.startsWith('http') || item.product.image.startsWith('/') ? (
                              <img src={item.product.image} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                            ) : (
                              item.product.image
                            )}
                          </span>
                          <div style={{ flex: 1 }}>
                            <h5 style={{ fontSize: '12.5px', fontWeight: '600', color: '#111' }}>{item.product.name}</h5>
                            <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                              <span style={{
                                fontSize: '8.5px', fontWeight: '700', padding: '1px 4px', borderRadius: '3px', textTransform: 'uppercase',
                                backgroundColor: item.product.quality === 'budget-alternative' ? 'var(--amazon-fresh-green-light)' : '#d1ecf1',
                                color: item.product.quality === 'budget-alternative' ? 'var(--amazon-fresh-green)' : '#0c5460'
                              }}>
                                {item.product.quality}
                              </span>
                              {item.quantity > 1 && (
                                <span style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>×{item.quantity}</span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '12.5px', fontWeight: '700', color: '#111' }}>₹{item.product.price * item.quantity}</span>
                          <button
                            onClick={() => handleRemoveItem(item.product.id)}
                            style={{
                              background: 'none', border: '1px solid #ffcdd2', borderRadius: '50%',
                              width: '24px', height: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                              cursor: 'pointer', padding: 0
                            }}
                            title="Remove item"
                          >
                            <Trash2 size={12} color="#c62828" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Price calculations */}
              {editedItems.length > 0 && (
                <div style={{
                  backgroundColor: '#f7f8f8', borderRadius: '8px', padding: '10px', fontSize: '12px',
                  display: 'flex', flexDirection: 'column', gap: '4px', border: '1px solid var(--amazon-border-gray)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Manifest Total:</span>
                    <span style={{ fontWeight: '700' }}>₹{manifestTotal}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: manifestTotal <= state.manifest.calculatedBudget ? 'var(--amazon-fresh-green)' : '#c62828' }}>
                    <span>{manifestTotal <= state.manifest.calculatedBudget ? 'Under Budget ✓' : 'Over Budget ⚠️'}:</span>
                    <span>₹{Math.abs(state.manifest.calculatedBudget - manifestTotal)} {manifestTotal <= state.manifest.calculatedBudget ? 'saved' : 'over'}</span>
                  </div>
                </div>
              )}

              {/* Action buttons */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px' }}>
                {editedItems.length > 0 && (
                  <button className="btn-primary" onClick={handleAddItems} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                    <Check size={16} />
                    1-Click Apply AI Manifest ({editedItems.length} items • ₹{manifestTotal})
                  </button>
                )}
                <button className="btn-secondary" onClick={() => { reset(); setInputText(''); }}>
                  Back to Search
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* CSS for spin animation */}
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default SituationSheet;
