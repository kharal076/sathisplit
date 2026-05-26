import React, { useState, useEffect } from 'react';
import GlassCard from './GlassCard';
import { User } from '../types';

interface SettleUpModalProps {
  isOpen: boolean;
  onClose: () => void;
  members: User[];
  currentUserId: string;
  defaultFromId?: string;
  defaultToId?: string;
  defaultAmount?: number;
  defaultCurrency?: string;
  onSettleSuccess: (settlement: any) => void;
}

export default function SettleUpModal({
  isOpen,
  onClose,
  members,
  currentUserId,
  defaultFromId = '',
  defaultToId = '',
  defaultAmount = 0,
  defaultCurrency = 'NPR',
  onSettleSuccess
}: SettleUpModalProps) {
  const [fromUser, setFromUser] = useState(defaultFromId || currentUserId);
  const [toUser, setToUser] = useState(defaultToId);
  const [amount, setAmount] = useState<string>(defaultAmount > 0 ? defaultAmount.toString() : '');
  const [currency, setCurrency] = useState(defaultCurrency);
  const [method, setMethod] = useState<'esewa' | 'khalti' | 'cash' | 'bank'>('esewa');
  const [walletId, setWalletId] = useState('');
  const [referenceNo, setReferenceNo] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfettiReceipt, setShowConfettiReceipt] = useState(false);
  const [generatedSettleDetails, setGeneratedSettleDetails] = useState<any | null>(null);

  useEffect(() => {
    if (defaultFromId) setFromUser(defaultFromId);
    if (defaultToId) setToUser(defaultToId);
    if (defaultAmount > 0) setAmount(defaultAmount.toString());
    if (defaultCurrency) setCurrency(defaultCurrency);
  }, [defaultFromId, defaultToId, defaultAmount, defaultCurrency]);

  // Handle setting default wallet IDs based on recipient selected
  useEffect(() => {
    const recipient = members.find(m => m.id === toUser);
    if (recipient) {
      setWalletId(recipient.phone || '9841' + Math.floor(100000 + Math.random() * 899999).toString());
    }
  }, [toUser, members]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fromUser || !toUser || !amount || parseFloat(amount) <= 0) {
      alert('Must select sender, recipient, and valid positive amount.');
      return;
    }

    setIsSubmitting(true);
    const mockTxSuffix = Math.floor(100000 + Math.random() * 900000).toString();

    const payload = {
      fromUserId: fromUser,
      toUserId: toUser,
      amount: parseFloat(amount),
      currency,
      paymentMethod: method,
      referenceNo: referenceNo || `TXN-${mockTxSuffix}-${method.toUpperCase().slice(0, 2)}`
    };

    try {
      const response = await fetch('/api/settlements', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': currentUserId
        },
        body: JSON.stringify({
          groupId: 'group_nepal_trip', // falls back to trip or gets modified in view
          ...payload
        })
      });

      if (!response.ok) {
        throw new Error('Settle transaction failed on server.');
      }

      const settlement = await response.json();
      setGeneratedSettleDetails(settlement);
      setShowConfettiReceipt(true);
    } catch (err: any) {
      console.error(err);
      alert('Failed to record settlement: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDone = () => {
    if (generatedSettleDetails) {
      onSettleSuccess(generatedSettleDetails);
    }
    setShowConfettiReceipt(false);
    setAmount('');
    setToUser('');
    onClose();
  };

  // Helper names
  const fromName = members.find(m => m.id === fromUser)?.name || 'Someone';
  const toName = members.find(m => m.id === toUser)?.name || 'Select buddy';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm transition-opacity">
      <div className="absolute inset-0" onClick={() => !isSubmitting && onClose()} />

      <div className="relative w-full max-w-md overflow-hidden bg-zinc-900 border border-white/10 rounded-3xl shadow-2xl z-10 transition-all duration-300">
        
        {/* Receipt Success Slide */}
        {showConfettiReceipt && generatedSettleDetails ? (
          <div className="p-6 text-center flex flex-col items-center">
            {/* Glowing Success Icon */}
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-3xl mb-4 animate-bounce">
              ✓
            </div>
            
            <h3 className="text-white text-xl font-bold mb-1">Settled Up Perfectly!</h3>
            <p className="text-zinc-400 text-xs mb-6">Payment simulated and accounted successfully</p>

            <div className="w-full bg-zinc-950/50 border border-white/5 rounded-2xl p-4 text-left font-mono text-zinc-300 text-xs mb-6 space-y-2.5">
              <div className="flex justify-between border-b border-white/5 pb-2 text-zinc-400 text-[10px] uppercase">
                <span>Receipt SathiSplit</span>
                <span>Ref: {generatedSettleDetails.referenceNo}</span>
              </div>
              <div className="flex justify-between">
                <span>Paid From:</span>
                <span className="text-white font-sans">{fromName}</span>
              </div>
              <div className="flex justify-between">
                <span>Sent To:</span>
                <span className="text-white font-sans">{toName}</span>
              </div>
              <div className="flex justify-between">
                <span>Channel:</span>
                <span className="text-emerald-400 uppercase font-sans font-semibold">{method}</span>
              </div>
              <div className="flex justify-between border-t border-white/5 pt-2.5 text-sm">
                <span>Total Amount:</span>
                <span className="text-white text-lg font-bold">{currency} {parseFloat(amount).toLocaleString()}</span>
              </div>
            </div>

            <button
              id="close_settle_receipt_btn"
              onClick={handleDone}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:opacity-90 active:scale-95 text-zinc-950 font-bold font-sans transition-all"
            >
              Back to Sathi Dashboard
            </button>
          </div>
        ) : (
          /* Input Form */
          <form onSubmit={handleSubmit} className="p-6">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-white/5">
              <h3 className="text-white font-bold text-lg flex items-center gap-2">
                <span className="p-1 px-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 text-xs">💸</span> Settle Shared Balance
              </h3>
              <button
                type="button"
                className="text-zinc-400 hover:text-white text-xl"
                onClick={onClose}
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              {/* Sender & Recipient selector */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-zinc-400 text-[10px] uppercase font-bold mb-1.5 font-sans">Sender (Paid)</label>
                  <select
                    className="w-full bg-zinc-950 border border-white/10 text-white rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-emerald-500 outline-none"
                    value={fromUser}
                    onChange={(e) => setFromUser(e.target.value)}
                  >
                    {members.map(m => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-zinc-400 text-[10px] uppercase font-bold mb-1.5 font-sans">Recipient (Settle to)</label>
                  <select
                    className="w-full bg-zinc-950 border border-white/10 text-white rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-emerald-500 outline-none"
                    value={toUser}
                    onChange={(e) => setToUser(e.target.value)}
                    required
                  >
                    <option value="">-- Choose --</option>
                    {members.filter(m => m.id !== fromUser).map(m => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Amount and Currency */}
              <div>
                <label className="block text-zinc-400 text-[10px] uppercase font-bold mb-1.5 font-sans">Select Amount to Transfer</label>
                <div className="relative flex items-center">
                  <select
                    className="absolute left-3 bg-transparent text-emerald-400 font-bold font-mono text-sm focus:outline-none cursor-pointer"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                  >
                    <option value="NPR" className="bg-zinc-900">NPR</option>
                    <option value="USD" className="bg-zinc-900">USD</option>
                    <option value="INR" className="bg-zinc-900">INR</option>
                    <option value="EUR" className="bg-zinc-900">EUR</option>
                  </select>
                  <input
                    type="number"
                    step="any"
                    placeholder="0.00"
                    className="w-full font-mono font-bold text-lg bg-zinc-950 border border-white/10 text-white rounded-xl pl-16 pr-4 py-3 focus:ring-1 focus:ring-emerald-500 outline-none"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* Payment Medium Select */}
              <div>
                <label className="block text-zinc-400 text-[10px] uppercase font-bold mb-2 font-sans">Nepal Fintech Gateways</label>
                <div className="grid grid-cols-4 gap-2">
                  <button
                    type="button"
                    className={`p-2.5 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                      method === 'esewa' ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400' : 'bg-white/2 border-white/5 text-zinc-400 hover:bg-white/5'
                    }`}
                    onClick={() => setMethod('esewa')}
                  >
                    <span className="text-xs font-bold font-sans">eSewa</span>
                    <span className="text-[9px] text-zinc-500 font-mono">📱 ID</span>
                  </button>

                  <button
                    type="button"
                    className={`p-2.5 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                      method === 'khalti' ? 'bg-indigo-500/10 border-indigo-500/40 text-indigo-400' : 'bg-white/2 border-white/5 text-zinc-400 hover:bg-white/5'
                    }`}
                    onClick={() => setMethod('khalti')}
                  >
                    <span className="text-xs font-bold font-sans">Khalti</span>
                    <span className="text-[9px] text-zinc-500 font-mono">🟣 PAY</span>
                  </button>

                  <button
                    type="button"
                    className={`p-2.5 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                      method === 'bank' ? 'bg-blue-500/10 border-blue-500/40 text-blue-400' : 'bg-white/2 border-white/5 text-zinc-400 hover:bg-white/5'
                    }`}
                    onClick={() => setMethod('bank')}
                  >
                    <span className="text-xs font-bold font-sans">Bank</span>
                    <span className="text-[9px] text-zinc-500 font-mono">🏦 EFT</span>
                  </button>

                  <button
                    type="button"
                    className={`p-2.5 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                      method === 'cash' ? 'bg-amber-500/10 border-amber-500/40 text-amber-400' : 'bg-white/2 border-white/5 text-zinc-400 hover:bg-white/5'
                    }`}
                    onClick={() => setMethod('cash')}
                  >
                    <span className="text-xs font-bold font-sans">Cash</span>
                    <span className="text-[9px] text-zinc-500 font-mono">💵 Hand</span>
                  </button>
                </div>
              </div>

              {/* Dynamic QR Display */}
              {(method === 'esewa' || method === 'khalti') && toUser && (
                <GlassCard className="p-3 bg-zinc-950/40 border border-white/5 flex flex-col items-center">
                  <div className="flex items-center gap-3.5 w-full mb-2">
                    <div className="w-10 h-10 shrink-0 bg-white/5 rounded-full flex items-center justify-center text-lg">
                      {method === 'esewa' ? '🟢' : '🟣'}
                    </div>
                    <div>
                      <h5 className="text-zinc-300 font-semibold text-xs leading-none mb-1">
                        Settle to {toName}
                      </h5>
                      <p className="text-zinc-500 font-mono text-[10px]">
                        Registered Phone No: {walletId}
                      </p>
                    </div>
                  </div>

                  {/* QR Image Box */}
                  <div className="relative w-28 h-28 bg-white p-1.5 rounded-xl flex items-center justify-center shadow-lg border-2 border-emerald-500">
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=payto:${method}:${walletId}?amount=${amount}`}
                      alt="Payment QR"
                      className="w-full h-full p-1"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-emerald-500/10 via-transparent to-transparent pointer-events-none animate-pulse" />
                  </div>
                  <span className="text-[10px] text-zinc-500 mt-2 font-sans select-all">
                    📲 Scan QR to auto-verify using {method.toUpperCase()}
                  </span>
                </GlassCard>
              )}

              {/* Optional Reference Field */}
              <div>
                <label className="block text-zinc-400 text-[10px] uppercase font-bold mb-1.5 font-sans">Trans Reference NO (Optional)</label>
                <input
                  type="text"
                  placeholder="eSewa Txn ID, e.g., TXN-988319-ES"
                  className="w-full font-mono text-xs bg-zinc-950 border border-white/10 text-white rounded-xl px-3.5 py-2 focus:ring-1 focus:ring-emerald-500 outline-none"
                  value={referenceNo}
                  onChange={(e) => setReferenceNo(e.target.value)}
                />
              </div>
            </div>

            {/* Settle Up Action Submit button */}
            <button
              id="submit_settle_btn"
              type="submit"
              disabled={isSubmitting}
              className="w-full mt-6 py-3.5 rounded-xl bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 hover:opacity-95 active:scale-98 transition-all text-zinc-950 font-bold font-sans text-sm disabled:opacity-50 flex items-center justify-center gap-1.5"
            >
              {isSubmitting ? (
                <>
                  <span className="w-4 h-4 rounded-full border-2 border-zinc-950 border-t-transparent animate-spin inline-block" />
                  Securing Split Transfer...
                </>
              ) : (
                'Confirm simulated Settle'
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
