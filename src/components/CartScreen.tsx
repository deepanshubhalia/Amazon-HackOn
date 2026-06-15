import React, { useState, useEffect } from 'react';
import { useBudget } from '../context/BudgetContext';
import SmartSwapBanner from './SmartSwapBanner';
import { Trash2, ShoppingBag, Plus, Minus, CheckCircle, ShieldAlert, CreditCard, Landmark, Wallet, Gift, Banknote, ShieldCheck, ChevronDown, ChevronRight, ArrowLeft } from 'lucide-react';

interface CartScreenProps {
  onNavigateToHome: () => void;
  initialShowPayment?: boolean;
  onClearInitialShowPayment?: () => void;
}

export const CartScreen: React.FC<CartScreenProps> = ({ 
  onNavigateToHome,
  initialShowPayment = false,
  onClearInitialShowPayment
}) => {
  const { 
    cart, 
    budgetProfile, 
    updateCartQuantity, 
    removeFromCart, 
    checkoutCart 
  } = useBudget();

  const [checkoutComplete, setCheckoutComplete] = useState(false);
  const [placedOrderId, setPlacedOrderId] = useState('');
  const [placedOrderMethod, setPlacedOrderMethod] = useState('');
  const [showBudgetWarning, setShowBudgetWarning] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [processingStep, setProcessingStep] = useState('');
  const [selectedMethod, setSelectedMethod] = useState<'online' | 'cod' | 'paylater' | 'emi' | 'gift'>('online');
  const [expandedOnlineMethod, setExpandedOnlineMethod] = useState<'cards' | 'upi' | 'netbanking' | 'amazonpay' | 'wallets'>('cards');

  // Input states for sub-options
  const [selectedCardId, setSelectedCardId] = useState('card1');
  const [cvvValues, setCvvValues] = useState<Record<string, string>>({ card1: '', card2: '' });
  const [manualUpiId, setManualUpiId] = useState('');
  const [isUpiVerified, setIsUpiVerified] = useState(false);
  const [selectedBank, setSelectedBank] = useState('hdfc');
  const [useAmznBalance, setUseAmznBalance] = useState(true);
  const [selectedWallet, setSelectedWallet] = useState('paytm');
  const [selectedEmiPlan, setSelectedEmiPlan] = useState('hdfc3');
  const [giftCardCode, setGiftCardCode] = useState('');
  const [giftCardApplied, setGiftCardApplied] = useState(false);

  const cartTotal = cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  const totalItemsCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Budget calculations
  const totalAllocated = budgetProfile.limit;
  const alreadySpent = budgetProfile.spent;
  const totalCommited = alreadySpent + cartTotal;
  const remainingBudget = Math.max(0, totalAllocated - totalCommited);
  const isOverBudget = budgetProfile.active && totalCommited > totalAllocated;
  const overBudgetValue = totalCommited - totalAllocated;

  // Percentage calculations for progress bar
  const spentPercent = totalAllocated > 0 ? (alreadySpent / totalAllocated) * 100 : 0;
  const cartPercent = totalAllocated > 0 ? (cartTotal / totalAllocated) * 100 : 0;

  // Handle direct navigation trigger
  useEffect(() => {
    if (initialShowPayment) {
      setShowPayment(true);
      if (onClearInitialShowPayment) {
        onClearInitialShowPayment();
      }
    }
  }, [initialShowPayment, onClearInitialShowPayment]);

  const handleSecurePaymentClick = () => {
    setIsProcessingPayment(true);
    setProcessingStep("Initiating secure transaction...");
    
    // Determine payment method string to show in confirmation card
    let methodLabel = "";
    if (selectedMethod === 'online') {
      const subMethodMap: Record<string, string> = {
        cards: 'Online (Saved Card)',
        upi: 'Online (UPI)',
        netbanking: 'Online (Net Banking)',
        amazonpay: 'Online (Amazon Pay)',
        wallets: 'Online (Wallet)'
      };
      methodLabel = subMethodMap[expandedOnlineMethod] || 'Online Payment';
    } else if (selectedMethod === 'cod') {
      methodLabel = 'Cash on Delivery';
    } else if (selectedMethod === 'paylater') {
      methodLabel = 'Amazon Pay Later';
    } else if (selectedMethod === 'emi') {
      methodLabel = 'EMI / Debit Card EMI';
    } else if (selectedMethod === 'gift') {
      methodLabel = 'Gift Card / Voucher';
    }
    setPlacedOrderMethod(methodLabel);

    setTimeout(() => {
      setProcessingStep("Connecting to secure payment gateway...");
    }, 400);

    setTimeout(() => {
      setProcessingStep("Verifying transaction credentials...");
    }, 800);

    setTimeout(() => {
      setProcessingStep("Payment approved! Finalizing order...");
    }, 1200);

    setTimeout(() => {
      const orderId = 'AMZN-' + Math.floor(100000 + Math.random() * 900000);
      setPlacedOrderId(orderId);
      checkoutCart();
      setCheckoutComplete(true);
      setShowPayment(false);
      setIsProcessingPayment(false);
    }, 1600);
  };

  const handleCheckoutClick = () => {
    if (isOverBudget) {
      setShowBudgetWarning(true);
    } else {
      setShowPayment(true);
    }
  };

  if (isProcessingPayment) {
    return (
      <div 
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '60px 20px',
          textAlign: 'center',
          gap: '24px',
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          margin: '20px 16px',
          boxShadow: 'var(--amazon-card-shadow)',
          minHeight: '400px',
          animation: 'fadeIn 0.3s ease-out'
        }}
      >
        <div style={{
          width: '50px',
          height: '50px',
          border: '4px solid #f3f3f3',
          borderTop: '4px solid var(--amazon-orange)',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite'
        }}></div>
        <div>
          <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#111' }}>Processing Payment...</h3>
          <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', marginTop: '8px', fontWeight: '500' }}>
            {processingStep}
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--text-secondary)' }}>
          <ShieldCheck size={16} color="var(--amazon-fresh-green)" />
          <span>Secured by 256-bit SSL encryption. Do not refresh.</span>
        </div>
        <style>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  if (checkoutComplete) {
    return (
      <div 
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '40px 20px',
          textAlign: 'center',
          gap: '16px',
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          margin: '20px 16px',
          boxShadow: 'var(--amazon-card-shadow)',
          animation: 'fadeIn 0.4s ease-out'
        }}
      >
        <div 
          style={{
            width: '64px',
            height: '64px',
            borderRadius: '50%',
            backgroundColor: 'var(--amazon-fresh-green-light)',
            color: 'var(--amazon-fresh-green)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '8px'
          }}
        >
          <CheckCircle size={36} />
        </div>
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: '800', color: '#111' }}>Order Placed!</h2>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Your Amazon Fresh delivery is scheduled.
          </p>
        </div>

        <div 
          style={{
            border: '1px solid var(--amazon-border-gray)',
            borderRadius: '8px',
            width: '100%',
            padding: '12px',
            backgroundColor: '#f9f9f9',
            fontSize: '12.5px',
            textAlign: 'left'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #eee', paddingBottom: '6px', marginBottom: '6px' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Order ID:</span>
            <span style={{ fontWeight: '700' }}>{placedOrderId}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #eee', paddingBottom: '6px', marginBottom: '6px' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Amount Paid:</span>
            <span style={{ fontWeight: '700' }}>₹{useAmznBalance && selectedMethod === 'online' && expandedOnlineMethod === 'amazonpay' ? Math.max(0, cartTotal - 1200) : cartTotal}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #eee', paddingBottom: '6px', marginBottom: '6px' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Payment Method:</span>
            <span style={{ fontWeight: '700', color: 'var(--amazon-fresh-green)' }}>{placedOrderMethod}</span>
          </div>
          {budgetProfile.active && (
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--amazon-fresh-green)' }}>
              <span>Budget Period:</span>
              <span style={{ fontWeight: '600' }}>{budgetProfile.period}</span>
            </div>
          )}
        </div>

        <button 
          className="btn-primary" 
          onClick={() => {
            setCheckoutComplete(false);
            onNavigateToHome();
          }}
        >
          Continue Shopping
        </button>
      </div>
    );
  }

  if (showPayment) {
    return (
      <div className="responsive-container" style={{ padding: '24px 16px 40px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        
        {/* Back Link */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }} onClick={() => setShowPayment(false)}>
          <ArrowLeft size={16} color="var(--text-link)" />
          <span style={{ fontSize: '13px', color: 'var(--text-link)', fontWeight: '600' }}>Back to Cart</span>
        </div>

        {/* Main Content Area */}
        <div className="payment-layout-container">
          
          {/* Left Column - Payment Methods */}
          <div style={{ flex: 2, minWidth: '320px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <h2 style={{ fontSize: '22px', fontWeight: '800', color: '#111', letterSpacing: '-0.4px' }}>Select a payment method</h2>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>All transactions are secure and encrypted.</p>
            </div>

            {/* Methods list */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              
              {/* 1. Online Payment Option */}
              <div 
                onClick={() => setSelectedMethod('online')}
                style={{
                  backgroundColor: '#ffffff',
                  border: selectedMethod === 'online' ? '1.5px solid var(--amazon-fresh-green)' : '1px solid var(--amazon-border-gray)',
                  borderRadius: '12px',
                  padding: '16px',
                  cursor: 'pointer',
                  boxShadow: selectedMethod === 'online' ? '0 4px 12px rgba(29,136,2,0.06)' : 'none',
                  transition: 'all 0.2s ease'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                    {/* Radio Button */}
                    <div style={{ marginTop: '3px' }}>
                      <div style={{
                        width: '18px',
                        height: '18px',
                        borderRadius: '50%',
                        border: selectedMethod === 'online' ? '5px solid var(--amazon-fresh-green)' : '2px solid #ccc',
                        backgroundColor: '#fff',
                        boxSizing: 'border-box'
                      }}></div>
                    </div>
                    {/* Icon */}
                    <div style={{
                      backgroundColor: selectedMethod === 'online' ? 'var(--amazon-fresh-green-light)' : '#f3f4f6',
                      color: selectedMethod === 'online' ? 'var(--amazon-fresh-green)' : 'var(--text-secondary)',
                      padding: '8px',
                      borderRadius: '8px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <CreditCard size={20} />
                    </div>
                    {/* Title and details */}
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '14px', fontWeight: '700', color: '#111' }}>Online Payment</span>
                        <span style={{ fontSize: '10px', fontWeight: '700', backgroundColor: 'var(--amazon-fresh-green-light)', color: 'var(--amazon-fresh-green)', padding: '2px 6px', borderRadius: '4px' }}>Recommended</span>
                      </div>
                      <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>Pay using saved cards, UPI, net banking and more</p>
                    </div>
                  </div>

                  {/* Right side logos & chevron */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ display: 'flex', gap: '5px', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end', maxWidth: '160px' }}>
                      {/* Visa badge */}
                      <span style={{ fontSize: '8px', fontWeight: '900', color: '#0052cc', border: '1px solid #ddd', padding: '2px 4px', borderRadius: '3px', backgroundColor: '#ffffff', fontStyle: 'italic', fontFamily: 'sans-serif' }}>VISA</span>
                      {/* MasterCard overlap circle badge */}
                      <div style={{ display: 'flex', border: '1px solid #ddd', padding: '2px 4px', borderRadius: '3px', backgroundColor: '#ffffff', alignItems: 'center', height: '17px' }}>
                        <div style={{ width: '8px', height: '8px', background: '#eb001b', borderRadius: '50%', zIndex: 1 }}></div>
                        <div style={{ width: '8px', height: '8px', background: '#ff5f00', borderRadius: '50%', marginLeft: '-4px', zIndex: 2, opacity: 0.9 }}></div>
                      </div>
                      {/* RuPay badge */}
                      <span style={{ fontSize: '7.5px', fontWeight: '800', color: '#092540', border: '1px solid #ddd', padding: '2px 4px', borderRadius: '3px', backgroundColor: '#ffffff', fontStyle: 'italic' }}>
                        <span style={{ color: '#0070e0' }}>Ru</span><span style={{ color: '#ff7000' }}>Pay</span>
                      </span>
                      {/* UPI badge */}
                      <span style={{ fontSize: '7.5px', fontWeight: '900', color: '#0c8742', border: '1px solid #ddd', padding: '2px 4px', borderRadius: '3px', backgroundColor: '#ffffff', fontStyle: 'italic' }}>
                        <span style={{ color: '#002e70' }}>U</span><span style={{ color: '#ff8800' }}>P</span><span style={{ color: '#00a859' }}>I</span>
                      </span>
                    </div>
                    <ChevronDown size={16} color="var(--text-secondary)" style={{ transform: selectedMethod === 'online' ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s', flexShrink: 0 }} />
                  </div>
                </div>

                {/* Sub Panel for Online Payment details */}
                {selectedMethod === 'online' && (
                  <div 
                    onClick={(e) => e.stopPropagation()} 
                    style={{
                      borderTop: '1px solid #eee',
                      marginTop: '16px',
                      paddingTop: '16px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                      animation: 'fadeIn 0.2s ease-out'
                    }}
                  >
                    <span style={{ fontSize: '12px', fontWeight: '700', color: '#111' }}>Pay using</span>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))', gap: '8px' }}>
                      
                      {/* Sub-option 1: Cards */}
                      <div 
                        onClick={() => setExpandedOnlineMethod('cards')}
                        style={{
                          backgroundColor: expandedOnlineMethod === 'cards' ? '#f4fbf7' : '#ffffff',
                          border: expandedOnlineMethod === 'cards' ? '1.5px solid var(--amazon-fresh-green)' : '1px solid var(--amazon-border-gray)',
                          borderRadius: '8px',
                          padding: '10px 6px',
                          textAlign: 'center',
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: '6px',
                          transition: 'all 0.15s'
                        }}
                      >
                        <CreditCard size={18} color={expandedOnlineMethod === 'cards' ? 'var(--amazon-fresh-green)' : '#555'} />
                        <span style={{ fontSize: '11px', fontWeight: '700', color: '#111' }}>Saved Cards</span>
                      </div>

                      {/* Sub-option 2: UPI */}
                      <div 
                        onClick={() => setExpandedOnlineMethod('upi')}
                        style={{
                          backgroundColor: expandedOnlineMethod === 'upi' ? '#f4fbf7' : '#ffffff',
                          border: expandedOnlineMethod === 'upi' ? '1.5px solid var(--amazon-fresh-green)' : '1px solid var(--amazon-border-gray)',
                          borderRadius: '8px',
                          padding: '10px 6px',
                          textAlign: 'center',
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: '6px',
                          transition: 'all 0.15s'
                        }}
                      >
                        <span style={{ fontSize: '11px', fontWeight: '900', color: expandedOnlineMethod === 'upi' ? 'var(--amazon-fresh-green)' : '#0c8742', fontStyle: 'italic', fontFamily: 'sans-serif' }}>UPI</span>
                        <span style={{ fontSize: '11px', fontWeight: '700', color: '#111' }}>UPI</span>
                      </div>

                      {/* Sub-option 3: Net Banking */}
                      <div 
                        onClick={() => setExpandedOnlineMethod('netbanking')}
                        style={{
                          backgroundColor: expandedOnlineMethod === 'netbanking' ? '#f4fbf7' : '#ffffff',
                          border: expandedOnlineMethod === 'netbanking' ? '1.5px solid var(--amazon-fresh-green)' : '1px solid var(--amazon-border-gray)',
                          borderRadius: '8px',
                          padding: '10px 6px',
                          textAlign: 'center',
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: '6px',
                          transition: 'all 0.15s'
                        }}
                      >
                        <Landmark size={18} color={expandedOnlineMethod === 'netbanking' ? 'var(--amazon-fresh-green)' : '#555'} />
                        <span style={{ fontSize: '11px', fontWeight: '700', color: '#111' }}>Net Banking</span>
                      </div>

                      {/* Sub-option 4: Amazon Pay */}
                      <div 
                        onClick={() => setExpandedOnlineMethod('amazonpay')}
                        style={{
                          backgroundColor: expandedOnlineMethod === 'amazonpay' ? '#f4fbf7' : '#ffffff',
                          border: expandedOnlineMethod === 'amazonpay' ? '1.5px solid var(--amazon-fresh-green)' : '1px solid var(--amazon-border-gray)',
                          borderRadius: '8px',
                          padding: '10px 6px',
                          textAlign: 'center',
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: '6px',
                          transition: 'all 0.15s'
                        }}
                      >
                        <span style={{ fontSize: '11px', fontWeight: '900', color: expandedOnlineMethod === 'amazonpay' ? 'var(--amazon-fresh-green)' : 'var(--amazon-orange)', fontStyle: 'italic' }}>pay</span>
                        <span style={{ fontSize: '11px', fontWeight: '700', color: '#111' }}>Amazon Pay</span>
                      </div>

                      {/* Sub-option 5: Wallets */}
                      <div 
                        onClick={() => setExpandedOnlineMethod('wallets')}
                        style={{
                          backgroundColor: expandedOnlineMethod === 'wallets' ? '#f4fbf7' : '#ffffff',
                          border: expandedOnlineMethod === 'wallets' ? '1.5px solid var(--amazon-fresh-green)' : '1px solid var(--amazon-border-gray)',
                          borderRadius: '8px',
                          padding: '10px 6px',
                          textAlign: 'center',
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: '6px',
                          transition: 'all 0.15s'
                        }}
                      >
                        <Wallet size={18} color={expandedOnlineMethod === 'wallets' ? 'var(--amazon-fresh-green)' : '#555'} />
                        <span style={{ fontSize: '11px', fontWeight: '700', color: '#111' }}>Wallets</span>
                      </div>

                    </div>

                    {/* Sub-method interactive details container */}
                    <div style={{
                      backgroundColor: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      padding: '12px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px'
                    }}>
                      
                      {/* Saved Cards Interactive Details */}
                      {expandedOnlineMethod === 'cards' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <span style={{ fontSize: '11px', fontWeight: '800', color: 'var(--text-secondary)' }}>SELECT SAVED CARD</span>
                          
                          <label 
                            onClick={() => setSelectedCardId('card1')}
                            style={{ 
                              display: 'flex', 
                              alignItems: 'center', 
                              gap: '10px', 
                              padding: '8px 10px', 
                              border: selectedCardId === 'card1' ? '1.5px solid var(--amazon-fresh-green)' : '1px solid #e2e8f0', 
                              borderRadius: '6px', 
                              backgroundColor: '#ffffff',
                              cursor: 'pointer' 
                            }}
                          >
                            <input type="radio" checked={selectedCardId === 'card1'} onChange={() => {}} />
                            <span style={{ fontSize: '8px', fontWeight: '900', color: '#0052cc', border: '1px solid #ddd', padding: '1px 3px', borderRadius: '2px', backgroundColor: '#fcfcfc', fontStyle: 'italic' }}>VISA</span>
                            <span style={{ fontSize: '11.5px', color: '#111' }}>HDFC Credit Card ending in <strong>4321</strong></span>
                            
                            {selectedCardId === 'card1' && (
                              <div style={{ marginLeft: 'auto' }} onClick={(e) => e.stopPropagation()}>
                                <input 
                                  type="password" 
                                  placeholder="CVV" 
                                  maxLength={3} 
                                  value={cvvValues.card1}
                                  onChange={(e) => setCvvValues(prev => ({ ...prev, card1: e.target.value.replace(/\D/g, '') }))}
                                  style={{ width: '45px', padding: '4px', fontSize: '11px', border: '1px solid #ccc', borderRadius: '4px', textAlign: 'center' }} 
                                />
                              </div>
                            )}
                          </label>

                          <label 
                            onClick={() => setSelectedCardId('card2')}
                            style={{ 
                              display: 'flex', 
                              alignItems: 'center', 
                              gap: '10px', 
                              padding: '8px 10px', 
                              border: selectedCardId === 'card2' ? '1.5px solid var(--amazon-fresh-green)' : '1px solid #e2e8f0', 
                              borderRadius: '6px', 
                              backgroundColor: '#ffffff',
                              cursor: 'pointer' 
                            }}
                          >
                            <input type="radio" checked={selectedCardId === 'card2'} onChange={() => {}} />
                            {/* MasterCard Circles */}
                            <div style={{ display: 'flex', alignItems: 'center' }}>
                              <div style={{ width: '10px', height: '10px', background: '#eb001b', borderRadius: '50%', zIndex: 1 }}></div>
                              <div style={{ width: '10px', height: '10px', background: '#ff5f00', borderRadius: '50%', marginLeft: '-5px', zIndex: 2, opacity: 0.9 }}></div>
                            </div>
                            <span style={{ fontSize: '11.5px', color: '#111' }}>ICICI Debit Card ending in <strong>8765</strong></span>
                            
                            {selectedCardId === 'card2' && (
                              <div style={{ marginLeft: 'auto' }} onClick={(e) => e.stopPropagation()}>
                                <input 
                                  type="password" 
                                  placeholder="CVV" 
                                  maxLength={3} 
                                  value={cvvValues.card2}
                                  onChange={(e) => setCvvValues(prev => ({ ...prev, card2: e.target.value.replace(/\D/g, '') }))}
                                  style={{ width: '45px', padding: '4px', fontSize: '11px', border: '1px solid #ccc', borderRadius: '4px', textAlign: 'center' }} 
                                />
                              </div>
                            )}
                          </label>
                        </div>
                      )}

                      {/* UPI Interactive Details */}
                      {expandedOnlineMethod === 'upi' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                          <span style={{ fontSize: '11px', fontWeight: '800', color: 'var(--text-secondary)' }}>POPULAR UPI APPS</span>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
                            {['Google Pay', 'PhonePe', 'Paytm', 'BHIM'].map(app => (
                              <button 
                                key={app} 
                                type="button" 
                                onClick={() => { setManualUpiId(`${app.toLowerCase().replace(' ', '')}@okaxis`); setIsUpiVerified(true); }}
                                style={{ 
                                  padding: '8px 4px', 
                                  fontSize: '10px', 
                                  borderRadius: '6px', 
                                  border: '1px solid #cbd5e1', 
                                  backgroundColor: '#ffffff', 
                                  fontWeight: '600', 
                                  cursor: 'pointer',
                                  color: '#334155',
                                  textAlign: 'center'
                                }}
                              >
                                {app}
                              </button>
                            ))}
                          </div>
                          
                          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '4px' }}>
                            <input 
                              type="text" 
                              placeholder="Or enter UPI ID (e.g. user@upi)" 
                              value={manualUpiId}
                              onChange={(e) => { setManualUpiId(e.target.value); setIsUpiVerified(false); }}
                              style={{ flex: 1, padding: '8px', fontSize: '12px', border: '1px solid #cbd5e1', borderRadius: '6px', backgroundColor: '#ffffff' }} 
                            />
                            <button 
                              type="button" 
                              onClick={() => { if (manualUpiId.includes('@')) setIsUpiVerified(true); else alert('Please enter a valid UPI ID (e.g. user@bank)'); }}
                              style={{ 
                                height: '32px', 
                                padding: '0 12px', 
                                fontSize: '11px', 
                                backgroundColor: isUpiVerified ? 'var(--amazon-fresh-green-light)' : 'var(--amazon-orange)', 
                                color: isUpiVerified ? 'var(--amazon-fresh-green)' : '#111',
                                border: 'none', 
                                borderRadius: '6px', 
                                fontWeight: '700',
                                cursor: 'pointer'
                              }}
                            >
                              {isUpiVerified ? 'Verified ✓' : 'Verify'}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Net Banking Interactive Details */}
                      {expandedOnlineMethod === 'netbanking' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <span style={{ fontSize: '11px', fontWeight: '800', color: 'var(--text-secondary)' }}>POPULAR BANKS</span>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                            {[
                              { id: 'hdfc', name: 'HDFC Bank' },
                              { id: 'icici', name: 'ICICI Bank' },
                              { id: 'sbi', name: 'State Bank of India' },
                              { id: 'axis', name: 'Axis Bank' }
                            ].map(bank => (
                              <label 
                                key={bank.id} 
                                onClick={() => setSelectedBank(bank.id)}
                                style={{ 
                                  display: 'flex', 
                                  alignItems: 'center', 
                                  gap: '6px', 
                                  fontSize: '11.5px', 
                                  padding: '8px 10px', 
                                  border: selectedBank === bank.id ? '1.5px solid var(--amazon-fresh-green)' : '1px solid #cbd5e1', 
                                  borderRadius: '6px', 
                                  backgroundColor: '#ffffff',
                                  cursor: 'pointer',
                                  fontWeight: selectedBank === bank.id ? '600' : '400'
                                }}
                              >
                                <input type="radio" checked={selectedBank === bank.id} onChange={() => {}} />
                                <span>{bank.name}</span>
                              </label>
                            ))}
                          </div>
                          
                          <select 
                            onChange={(e) => setSelectedBank(e.target.value)}
                            style={{ width: '100%', padding: '8px', fontSize: '12px', border: '1px solid #cbd5e1', borderRadius: '6px', backgroundColor: '#ffffff', marginTop: '4px' }}
                          >
                            <option value="">--- Other Banks ---</option>
                            <option value="kotak">Kotak Mahindra Bank</option>
                            <option value="pnb">Punjab National Bank</option>
                            <option value="bob">Bank of Baroda</option>
                          </select>
                        </div>
                      )}

                      {/* Amazon Pay Interactive Details */}
                      {expandedOnlineMethod === 'amazonpay' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', padding: '4px 0' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: '12px', color: '#111', fontWeight: '500' }}>Available Balance: <strong>₹1,200.00</strong></span>
                            <span style={{ fontSize: '9px', backgroundColor: '#e8f5e9', color: '#2e7d32', padding: '1px 5px', borderRadius: '4px', fontWeight: '700' }}>Verified</span>
                          </div>
                          
                          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', cursor: 'pointer', marginTop: '6px' }}>
                            <input 
                              type="checkbox" 
                              checked={useAmznBalance} 
                              onChange={(e) => setUseAmznBalance(e.target.checked)} 
                            />
                            <span>Use Amazon Pay Balance (Reduce amount to pay by ₹{Math.min(1200, cartTotal)})</span>
                          </label>

                          {useAmznBalance && (
                            <div style={{ fontSize: '11px', color: 'var(--amazon-fresh-green)', fontWeight: '600', marginTop: '2px' }}>
                              Remaining order total: ₹{Math.max(0, cartTotal - 1200)}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Wallets Interactive Details */}
                      {expandedOnlineMethod === 'wallets' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          <span style={{ fontSize: '11px', fontWeight: '800', color: 'var(--text-secondary)' }}>SELECT DIGITAL WALLET</span>
                          {[
                            { id: 'paytm', name: 'Paytm Wallet' },
                            { id: 'phonepe', name: 'PhonePe Wallet' },
                            { id: 'amazonwallet', name: 'Amazon Pay Wallet' }
                          ].map(wallet => (
                            <label 
                              key={wallet.id}
                              onClick={() => setSelectedWallet(wallet.id)}
                              style={{ 
                                display: 'flex', 
                                alignItems: 'center', 
                                gap: '8px', 
                                fontSize: '11.5px', 
                                padding: '8px 10px', 
                                border: selectedWallet === wallet.id ? '1.5px solid var(--amazon-fresh-green)' : '1px solid #cbd5e1', 
                                borderRadius: '6px', 
                                backgroundColor: '#ffffff',
                                cursor: 'pointer'
                              }}
                            >
                              <input type="radio" checked={selectedWallet === wallet.id} onChange={() => {}} />
                              <span>{wallet.name}</span>
                            </label>
                          ))}
                        </div>
                      )}

                    </div>

                  </div>
                )}
              </div>

              {/* 2. Cash on Delivery Option */}
              <div 
                onClick={() => setSelectedMethod('cod')}
                style={{
                  backgroundColor: '#ffffff',
                  border: selectedMethod === 'cod' ? '1.5px solid var(--amazon-fresh-green)' : '1px solid var(--amazon-border-gray)',
                  borderRadius: '12px',
                  padding: '16px',
                  cursor: 'pointer',
                  boxShadow: selectedMethod === 'cod' ? '0 4px 12px rgba(29,136,2,0.06)' : 'none',
                  transition: 'all 0.2s ease',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    {/* Radio Button */}
                    <div style={{
                      width: '18px',
                      height: '18px',
                      borderRadius: '50%',
                      border: selectedMethod === 'cod' ? '5px solid var(--amazon-fresh-green)' : '2px solid #ccc',
                      backgroundColor: '#fff',
                      boxSizing: 'border-box'
                    }}></div>
                    {/* Icon */}
                    <div style={{
                      backgroundColor: selectedMethod === 'cod' ? 'var(--amazon-fresh-green-light)' : '#f3f4f6',
                      color: selectedMethod === 'cod' ? 'var(--amazon-fresh-green)' : 'var(--text-secondary)',
                      padding: '8px',
                      borderRadius: '8px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <Banknote size={20} />
                    </div>
                    {/* Details */}
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '14px', fontWeight: '700', color: '#111' }}>Cash on Delivery</span>
                        <span style={{ fontSize: '9px', fontWeight: '700', backgroundColor: '#fff2e6', color: '#e48700', padding: '1px 5px', borderRadius: '3px', border: '1px solid #ffd8b3' }}>Available</span>
                      </div>
                      <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>Pay in cash when your order is delivered</p>
                    </div>
                  </div>
                  <ChevronRight size={16} color="var(--text-secondary)" style={{ transform: selectedMethod === 'cod' ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s' }} />
                </div>

                {/* COD Details */}
                {selectedMethod === 'cod' && (
                  <div style={{ borderTop: '1px solid #eee', paddingTop: '10px', fontSize: '11.5px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '4px', animation: 'fadeIn 0.2s ease' }}>
                    <span>Please keep exact cash ready at the time of delivery.</span>
                    <span style={{ color: '#111', fontWeight: '600' }}>Amount to pay: ₹{cartTotal}</span>
                  </div>
                )}
              </div>

              {/* 3. Amazon Pay Later Option */}
              <div 
                onClick={() => setSelectedMethod('paylater')}
                style={{
                  backgroundColor: '#ffffff',
                  border: selectedMethod === 'paylater' ? '1.5px solid var(--amazon-fresh-green)' : '1px solid var(--amazon-border-gray)',
                  borderRadius: '12px',
                  padding: '16px',
                  cursor: 'pointer',
                  boxShadow: selectedMethod === 'paylater' ? '0 4px 12px rgba(29,136,2,0.06)' : 'none',
                  transition: 'all 0.2s ease',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    {/* Radio Button */}
                    <div style={{
                      width: '18px',
                      height: '18px',
                      borderRadius: '50%',
                      border: selectedMethod === 'paylater' ? '5px solid var(--amazon-fresh-green)' : '2px solid #ccc',
                      backgroundColor: '#fff',
                      boxSizing: 'border-box'
                    }}></div>
                    {/* Icon */}
                    <div style={{
                      backgroundColor: selectedMethod === 'paylater' ? 'var(--amazon-fresh-green-light)' : '#f3f4f6',
                      color: selectedMethod === 'paylater' ? 'var(--amazon-fresh-green)' : 'var(--text-secondary)',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <span style={{ fontSize: '13px', fontWeight: '800', fontStyle: 'italic' }}>pay</span>
                    </div>
                    {/* Details */}
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '14px', fontWeight: '700', color: '#111' }}>Amazon Pay Later</span>
                        <span style={{ fontSize: '9px', fontWeight: '700', backgroundColor: '#fff2e6', color: '#e48700', padding: '1px 5px', borderRadius: '3px', border: '1px solid #ffd8b3' }}>Get up to ₹60,000</span>
                      </div>
                      <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>Buy now, pay later using Amazon Pay Later</p>
                    </div>
                  </div>
                  <ChevronRight size={16} color="var(--text-secondary)" style={{ transform: selectedMethod === 'paylater' ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s' }} />
                </div>

                {/* Amazon Pay Later details */}
                {selectedMethod === 'paylater' && (
                  <div style={{ borderTop: '1px solid #eee', paddingTop: '10px', fontSize: '11.5px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '4px', animation: 'fadeIn 0.2s' }}>
                    <div style={{ color: '#111' }}>Available Credit: <strong>₹45,000.00</strong></div>
                    <span>Your order will be consolidated and billed on the 1st of next month.</span>
                  </div>
                )}
              </div>

              {/* 4. EMI / Debit Card EMI Option */}
              <div 
                onClick={() => setSelectedMethod('emi')}
                style={{
                  backgroundColor: '#ffffff',
                  border: selectedMethod === 'emi' ? '1.5px solid var(--amazon-fresh-green)' : '1px solid var(--amazon-border-gray)',
                  borderRadius: '12px',
                  padding: '16px',
                  cursor: 'pointer',
                  boxShadow: selectedMethod === 'emi' ? '0 4px 12px rgba(29,136,2,0.06)' : 'none',
                  transition: 'all 0.2s ease',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    {/* Radio Button */}
                    <div style={{
                      width: '18px',
                      height: '18px',
                      borderRadius: '50%',
                      border: selectedMethod === 'emi' ? '5px solid var(--amazon-fresh-green)' : '2px solid #ccc',
                      backgroundColor: '#fff',
                      boxSizing: 'border-box'
                    }}></div>
                    {/* Icon */}
                    <div style={{
                      backgroundColor: selectedMethod === 'emi' ? 'var(--amazon-fresh-green-light)' : '#f3f4f6',
                      color: selectedMethod === 'emi' ? 'var(--amazon-fresh-green)' : 'var(--text-secondary)',
                      padding: '8px',
                      borderRadius: '8px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <CreditCard size={20} />
                    </div>
                    {/* Details */}
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '14px', fontWeight: '700', color: '#111' }}>EMI / Debit Card EMI</span>
                        <span style={{ fontSize: '9px', fontWeight: '700', backgroundColor: '#fff2e6', color: '#e48700', padding: '1px 5px', borderRadius: '3px', border: '1px solid #ffd8b3' }}>Available</span>
                      </div>
                      <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>Pay in easy installments using your debit card</p>
                    </div>
                  </div>
                  <ChevronRight size={16} color="var(--text-secondary)" style={{ transform: selectedMethod === 'emi' ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s' }} />
                </div>

                {/* EMI options */}
                {selectedMethod === 'emi' && (
                  <div style={{ borderTop: '1px solid #eee', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px', animation: 'fadeIn 0.2s' }}>
                    <span style={{ fontSize: '11.5px', fontWeight: '700', color: 'var(--text-secondary)' }}>CHOOSE PLAN</span>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {[
                        { id: 'hdfc3', label: `HDFC Bank - 3 Months @ 13% p.a. (₹${Math.floor((cartTotal * 1.03)/3)}/month)` },
                        { id: 'icici6', label: `ICICI Bank - 6 Months @ 14% p.a. (₹${Math.floor((cartTotal * 1.05)/6)}/month)` },
                        { id: 'sbi9', label: `SBI - 9 Months @ 15% p.a. (₹${Math.floor((cartTotal * 1.07)/9)}/month)` }
                      ].map(plan => (
                        <label 
                          key={plan.id}
                          onClick={() => setSelectedEmiPlan(plan.id)}
                          style={{ 
                            display: 'flex', 
                            alignItems: 'center', 
                            gap: '8px', 
                            fontSize: '11px', 
                            padding: '6px 8px', 
                            border: selectedEmiPlan === plan.id ? '1.5px solid var(--amazon-fresh-green)' : '1px solid #cbd5e1', 
                            borderRadius: '4px', 
                            backgroundColor: '#ffffff',
                            cursor: 'pointer'
                          }}
                        >
                          <input type="radio" checked={selectedEmiPlan === plan.id} onChange={() => {}} />
                          <span>{plan.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* 5. Gift Card / Voucher Option */}
              <div 
                onClick={() => setSelectedMethod('gift')}
                style={{
                  backgroundColor: '#ffffff',
                  border: selectedMethod === 'gift' ? '1.5px solid var(--amazon-fresh-green)' : '1px solid var(--amazon-border-gray)',
                  borderRadius: '12px',
                  padding: '16px',
                  cursor: 'pointer',
                  boxShadow: selectedMethod === 'gift' ? '0 4px 12px rgba(29,136,2,0.06)' : 'none',
                  transition: 'all 0.2s ease',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    {/* Radio Button */}
                    <div style={{
                      width: '18px',
                      height: '18px',
                      borderRadius: '50%',
                      border: selectedMethod === 'gift' ? '5px solid var(--amazon-fresh-green)' : '2px solid #ccc',
                      backgroundColor: '#fff',
                      boxSizing: 'border-box'
                    }}></div>
                    {/* Icon */}
                    <div style={{
                      backgroundColor: selectedMethod === 'gift' ? 'var(--amazon-fresh-green-light)' : '#f3f4f6',
                      color: selectedMethod === 'gift' ? 'var(--amazon-fresh-green)' : 'var(--text-secondary)',
                      padding: '8px',
                      borderRadius: '8px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <Gift size={20} />
                    </div>
                    {/* Details */}
                    <div>
                      <span style={{ fontSize: '14px', fontWeight: '700', color: '#111' }}>Gift Card / Voucher</span>
                      <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>Pay using Amazon Pay Gift Card or other vouchers</p>
                    </div>
                  </div>
                  <ChevronRight size={16} color="var(--text-secondary)" style={{ transform: selectedMethod === 'gift' ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s' }} />
                </div>

                {/* Gift Card inputs */}
                {selectedMethod === 'gift' && (
                  <div style={{ borderTop: '1px solid #eee', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px', animation: 'fadeIn 0.2s' }}>
                    <span style={{ fontSize: '11.5px', fontWeight: '700', color: 'var(--text-secondary)' }}>APPLY GIFT VOUCHER</span>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input 
                        type="text" 
                        placeholder="e.g. AMZN-GIFT-XXXX" 
                        value={giftCardCode}
                        onChange={(e) => { setGiftCardCode(e.target.value); setGiftCardApplied(false); }}
                        style={{ flex: 1, padding: '8px', fontSize: '12px', border: '1px solid #cbd5e1', borderRadius: '6px', backgroundColor: '#ffffff' }} 
                      />
                      <button 
                        type="button" 
                        onClick={() => { if (giftCardCode.length > 5) setGiftCardApplied(true); else alert('Please enter a valid gift card code.'); }}
                        style={{ 
                          height: '34px', 
                          padding: '0 12px', 
                          fontSize: '11px', 
                          backgroundColor: giftCardApplied ? 'var(--amazon-fresh-green-light)' : 'var(--amazon-orange)', 
                          color: giftCardApplied ? 'var(--amazon-fresh-green)' : '#111',
                          border: 'none', 
                          borderRadius: '6px', 
                          fontWeight: '700',
                          cursor: 'pointer'
                        }}
                      >
                        {giftCardApplied ? 'Applied ✓' : 'Apply'}
                      </button>
                    </div>
                    {giftCardApplied && (
                      <span style={{ fontSize: '11px', color: 'var(--amazon-fresh-green)', fontWeight: '600' }}>Gift voucher applied successfully! (₹500.00 deducted from order total)</span>
                    )}
                  </div>
                )}
              </div>

            </div>
          </div>

          {/* Right Column - Order Summary Sidebar */}
          <div style={{ flex: 1, minWidth: '280px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            
            {/* Summary Box */}
            <div 
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid var(--amazon-border-gray)',
                borderRadius: '12px',
                padding: '20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
                boxShadow: 'var(--amazon-card-shadow)'
              }}
            >
              <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#111', marginBottom: '4px' }}>Order Summary</h3>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '13px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                  <span>Items ({totalItemsCount})</span>
                  <span>₹{cartTotal}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                  <span>Delivery Fee</span>
                  <span style={{ color: 'var(--amazon-fresh-green)', fontWeight: '600' }}>FREE</span>
                </div>

                {/* Gift card subtraction if applied */}
                {selectedMethod === 'gift' && giftCardApplied && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--amazon-fresh-green)', fontWeight: '600' }}>
                    <span>Gift Voucher Discount</span>
                    <span>-₹500</span>
                  </div>
                )}

                {/* Amazon Pay subtraction if applied */}
                {selectedMethod === 'online' && expandedOnlineMethod === 'amazonpay' && useAmznBalance && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--amazon-fresh-green)', fontWeight: '600' }}>
                    <span>Amazon Pay Balance</span>
                    <span>-₹{Math.min(1200, cartTotal)}</span>
                  </div>
                )}

                <hr style={{ border: 'none', borderTop: '1px solid #eee', margin: '6px 0' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '17px', fontWeight: '800', color: '#111' }}>
                  <span>Order Total</span>
                  <span>₹{
                    selectedMethod === 'gift' && giftCardApplied ? Math.max(0, cartTotal - 500) :
                    selectedMethod === 'online' && expandedOnlineMethod === 'amazonpay' && useAmznBalance ? Math.max(0, cartTotal - 1200) :
                    cartTotal
                  }</span>
                </div>
              </div>

              {/* Coins message */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#c48700', backgroundColor: '#fffcf5', border: '1px solid #ffd8b3', padding: '6px 10px', borderRadius: '6px' }}>
                <span style={{ fontSize: '14px' }}>🌟</span>
                <span>You will earn <strong>{Math.floor(cartTotal / 100)} EasyCoins</strong> on this order</span>
              </div>

              {/* Pay securely button */}
              <button
                className="btn-primary"
                onClick={handleSecurePaymentClick}
                style={{
                  cursor: 'pointer',
                  backgroundColor: 'var(--amazon-orange)',
                  borderColor: '#a88734',
                  borderRadius: '100px',
                  fontWeight: '700',
                  padding: '12px',
                  fontSize: '14px'
                }}
              >
                Pay Securely
              </button>

              <div style={{ textAlign: 'center', fontSize: '11px', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
                🔒 You won't be charged until you review your order on the next page.
              </div>
            </div>

            {/* Safe & Secure Box */}
            <div 
              style={{
                backgroundColor: '#f9fafb',
                border: '1px solid var(--amazon-border-gray)',
                borderRadius: '12px',
                padding: '16px',
                display: 'flex',
                gap: '12px',
                alignItems: 'flex-start'
              }}
            >
              <ShieldCheck size={24} color="var(--amazon-fresh-green)" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <h4 style={{ fontSize: '12.5px', fontWeight: '700', color: '#111', margin: 0 }}>Safe & Secure</h4>
                <p style={{ fontSize: '11px', color: 'var(--text-secondary)', margin: '3px 0 0', lineHeight: '1.4' }}>
                  We use industry-standard encryption to protect your payment information.
                </p>
              </div>
            </div>

          </div>

        </div>

        {/* Footer 100% Secure Payments */}
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', padding: '16px', borderTop: '1px solid var(--amazon-border-gray)', marginTop: '20px', fontSize: '12px', color: 'var(--text-secondary)' }}>
          <ShieldCheck size={16} color="var(--text-secondary)" />
          <span><strong>100% Secure Payments</strong>. Your payment details are safe with us. We do not store your CVV.</span>
        </div>

      </div>
    );
  }

  return (
    <div className="responsive-container" style={{ paddingBottom: '20px' }}>
      
      {/* Budget Ceiling Visualizer Panel */}
      {budgetProfile.active && (
        <div 
          style={{
            backgroundColor: '#ffffff',
            borderBottom: '1px solid var(--amazon-border-gray)',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            boxShadow: 'var(--amazon-card-shadow)'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
              {budgetProfile.period} Budget Progress
            </span>
            <span style={{ fontSize: '12px', fontWeight: '800', color: isOverBudget ? 'red' : 'var(--amazon-fresh-green)' }}>
              ₹{totalCommited} / ₹{totalAllocated}
            </span>
          </div>

          {/* Stacked Progress Bar */}
          <div 
            style={{ 
              height: '10px', 
              backgroundColor: '#eee', 
              borderRadius: '5px', 
              position: 'relative',
              overflow: 'hidden',
              display: 'flex'
            }}
          >
            {/* Already Spent (dark green/blue) */}
            <div 
              style={{ 
                width: `${Math.min(100, spentPercent)}%`, 
                backgroundColor: 'var(--amazon-navy)', 
                height: '100%' 
              }}
              title={`Spent: ₹${alreadySpent}`}
            ></div>
            {/* Current Cart (light green or red if exceeded) */}
            <div 
              style={{ 
                width: `${Math.min(100 - spentPercent, cartPercent)}%`, 
                backgroundColor: isOverBudget ? '#f44336' : 'var(--amazon-fresh-green)', 
                height: '100%',
                transition: 'width 0.3s ease'
              }}
              title={`Current Cart: ₹${cartTotal}`}
            ></div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-secondary)' }}>
            <span>Spent: ₹{alreadySpent}</span>
            <span>Current Cart: ₹{cartTotal}</span>
            <span>Remaining: ₹{remainingBudget}</span>
          </div>

          {/* Alert if violated */}
          {isOverBudget && (
            <div 
              style={{ 
                backgroundColor: '#fdf3f2', 
                border: '1px solid #f8d7da', 
                borderRadius: '6px', 
                padding: '6px 10px', 
                display: 'flex', 
                alignItems: 'center', 
                gap: '6px', 
                fontSize: '11px',
                color: '#721c24',
                marginTop: '4px'
              }}
            >
              <ShieldAlert size={14} color="#f44336" />
              <span>Cart exceeds budget by <strong>₹{overBudgetValue}</strong>! Apply swaps below.</span>
            </div>
          )}
        </div>
      )}

      {/* Smart Swaps Recommendation Container */}
      <SmartSwapBanner />

      {/* Cart Items List */}
      <div style={{ padding: '12px' }}>
        <h3 style={{ fontSize: '15px', fontWeight: '800', color: '#111', marginBottom: '10px' }}>
          Your Shopping Cart ({totalItemsCount} items)
        </h3>

        {cart.length === 0 ? (
          <div 
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              padding: '40px 20px',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '12px',
              border: '1px solid var(--amazon-border-gray)'
            }}
          >
            <ShoppingBag size={48} color="#ccc" />
            <div>
              <p style={{ fontSize: '14px', fontWeight: '700', color: '#111' }}>Your Cart is Empty</p>
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Add fresh ingredients to checkout.</p>
            </div>
            <button 
              className="btn-secondary" 
              onClick={onNavigateToHome}
              style={{ width: 'auto', padding: '8px 16px' }}
            >
              Shop Fresh Deals
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {cart.map((item) => (
              <div 
                key={item.product.id}
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '10px',
                  border: '1px solid var(--amazon-border-gray)',
                  padding: '12px',
                  display: 'flex',
                  gap: '12px',
                  position: 'relative'
                }}
              >
                {/* Product Icon */}
                <div 
                  style={{
                    width: '60px',
                    height: '60px',
                    backgroundColor: '#f9f9f9',
                    borderRadius: '6px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '28px'
                  }}
                >
                  {item.product.image.startsWith('http') || item.product.image.startsWith('/') ? (
                    <img src={item.product.image} alt={item.product.name} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                  ) : (
                    item.product.image
                  )}
                </div>

                {/* Info */}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  <h4 style={{ fontSize: '12.5px', fontWeight: '700', color: '#111', paddingRight: '20px' }}>
                    {item.product.name}
                  </h4>
                  <p style={{ fontSize: '10.5px', color: 'var(--text-secondary)' }}>
                    {item.product.brand} • {item.product.weight}
                  </p>
                  
                  <span 
                    style={{
                      alignSelf: 'flex-start',
                      fontSize: '8px',
                      fontWeight: '700',
                      padding: '1px 4px',
                      borderRadius: '3px',
                      textTransform: 'uppercase',
                      backgroundColor: 
                        item.product.quality === 'budget-alternative' ? 'var(--amazon-fresh-green-light)' :
                        item.product.quality === 'premium' ? '#fffcf5' : '#d1ecf1',
                      color:
                        item.product.quality === 'budget-alternative' ? 'var(--amazon-fresh-green)' :
                        item.product.quality === 'premium' ? 'var(--amazon-orange)' : '#0c5460'
                    }}
                  >
                    {item.product.quality === 'budget-alternative' ? 'Amazon Brand' : item.product.quality}
                  </span>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
                    {/* Price */}
                    <span style={{ fontSize: '14px', fontWeight: '800', color: '#111' }}>
                      ₹{item.product.price * item.quantity}
                    </span>

                    {/* Quantity Selector */}
                    <div 
                      style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        border: '1px solid var(--amazon-border-gray)',
                        borderRadius: '6px',
                        overflow: 'hidden',
                        height: '26px'
                      }}
                    >
                      <button
                        onClick={() => updateCartQuantity(item.product.id, item.quantity - 1)}
                        style={{
                          width: '26px',
                          border: 'none',
                          backgroundColor: '#f7f8f8',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#111'
                        }}
                      >
                        <Minus size={12} />
                      </button>
                      <span style={{ padding: '0 8px', fontSize: '12px', fontWeight: '700', minWidth: '20px', textAlign: 'center' }}>
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateCartQuantity(item.product.id, item.quantity + 1)}
                        style={{
                          width: '26px',
                          border: 'none',
                          backgroundColor: '#f7f8f8',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#111'
                        }}
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Delete trash button */}
                <button
                  onClick={() => removeFromCart(item.product.id)}
                  style={{
                    position: 'absolute',
                    top: '8px',
                    right: '8px',
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-secondary)',
                    cursor: 'pointer',
                    padding: '4px'
                  }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Cart Summary & Checkout */}
      {cart.length > 0 && (
        <div 
          style={{
            backgroundColor: '#ffffff',
            margin: '0 12px',
            border: '1px solid var(--amazon-border-gray)',
            borderRadius: '10px',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Subtotal ({totalItemsCount} items):</span>
              <span>₹{cartTotal}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Delivery Fee:</span>
              <span style={{ color: 'var(--amazon-fresh-green)', fontWeight: '600' }}>FREE</span>
            </div>
            <hr style={{ border: 'none', borderTop: '1px solid #eee', margin: '4px 0' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '16px', fontWeight: '800' }}>
              <span>Order Total:</span>
              <span>₹{cartTotal}</span>
            </div>
          </div>

          <button 
            className="btn-primary"
            onClick={handleCheckoutClick}
            style={{ 
              cursor: 'pointer'
            }}
          >
            Proceed to Checkout
          </button>
        </div>
      )}

      {/* Over Budget Confirmation Warning Alert Modal */}
      {showBudgetWarning && (
        <div className="bottom-sheet-overlay" style={{ zIndex: 1200 }}>
          <div 
            className="bottom-sheet" 
            style={{ 
              width: '90%', 
              maxWidth: '400px', 
              padding: '24px', 
              alignItems: 'center', 
              textAlign: 'center', 
              gap: '16px', 
              borderRadius: '12px',
              backgroundColor: '#ffffff'
            }}
          >
            <div 
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                backgroundColor: '#fdf3f2',
                color: '#d9534f',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '24px'
              }}
            >
              ⚠️
            </div>

            <div>
              <h2 style={{ fontSize: '18px', fontWeight: '800', color: '#111' }}>Budget Alert</h2>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '8px', lineHeight: '1.4' }}>
                Your current basket exceeds your set budget by <strong>₹{overBudgetValue}</strong>. Would you still like to proceed?
              </p>
            </div>

            <div style={{ display: 'flex', gap: '10px', width: '100%', marginTop: '8px' }}>
              <button 
                className="btn-secondary" 
                style={{ flex: 1, height: '40px', borderRadius: '20px' }}
                onClick={() => setShowBudgetWarning(false)}
              >
                Review Cart
              </button>
              <button 
                className="btn-primary" 
                style={{ flex: 1, height: '40px', borderRadius: '20px', backgroundColor: 'var(--amazon-orange)', border: '1px solid #a88734' }}
                onClick={() => {
                  setShowBudgetWarning(false);
                  setShowPayment(true);
                }}
              >
                Proceed Anyway
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default CartScreen;
