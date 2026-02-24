import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/react-app/components/ui/dialog';
import { Button } from '@/react-app/components/ui/button';
import { Wallet, Loader2, RefreshCw, AlertCircle, Sparkles } from 'lucide-react';

interface BalanceModalProps {
  open: boolean;
  onClose: () => void;
}

export function BalanceModal({ open, onClose }: BalanceModalProps) {
  const [balance, setBalance] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showConfetti, setShowConfetti] = useState(false);

  const fetchBalance = async () => {
    setIsLoading(true);
    setError('');
    setShowConfetti(false);
    
    try {
      const res = await fetch('/api/balance', { credentials: 'include' });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Failed to fetch balance');
      }
      const data = await res.json();
      setBalance(data.balance);
      setShowConfetti(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch balance');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      fetchBalance();
    } else {
      setBalance(null);
      setError('');
      setShowConfetti(false);
    }
  }, [open]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="glass-card border-white/20 max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Wallet className="w-5 h-5 text-emerald-400" />
            Account Balance
          </DialogTitle>
        </DialogHeader>

        <div className="py-6">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="w-16 h-16 rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 flex items-center justify-center mb-4 animate-pulse">
                <Loader2 className="w-8 h-8 text-white animate-spin" />
              </div>
              <p className="text-muted-foreground">Verifying JWT token...</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-8">
              <div className="w-16 h-16 rounded-full bg-red-500/20 flex items-center justify-center mb-4">
                <AlertCircle className="w-8 h-8 text-red-400" />
              </div>
              <p className="text-red-400 text-center mb-4">{error}</p>
              <Button onClick={fetchBalance} variant="outline" size="sm">
                <RefreshCw className="w-4 h-4 mr-2" />
                Try Again
              </Button>
            </div>
          ) : balance !== null ? (
            <div className="relative">
              {/* Confetti Animation */}
              {showConfetti && (
                <div className="absolute inset-0 pointer-events-none overflow-hidden">
                  {[...Array(20)].map((_, i) => (
                    <div
                      key={i}
                      className="absolute w-2 h-2 rounded-full animate-confetti"
                      style={{
                        left: `${Math.random() * 100}%`,
                        backgroundColor: ['#10b981', '#06b6d4', '#8b5cf6', '#f59e0b'][i % 4],
                        animationDelay: `${Math.random() * 0.5}s`,
                        animationDuration: `${1 + Math.random() * 1}s`,
                      }}
                    />
                  ))}
                </div>
              )}

              {/* Balance Card */}
              <div className="relative bg-gradient-to-br from-emerald-500/20 via-cyan-500/10 to-purple-500/20 rounded-2xl p-8 border border-white/10 overflow-hidden">
                {/* Glow effects */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/30 rounded-full blur-3xl" />
                <div className="absolute bottom-0 left-0 w-32 h-32 bg-cyan-500/30 rounded-full blur-3xl" />
                
                <div className="relative text-center">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <Sparkles className="w-4 h-4 text-emerald-400" />
                    <span className="text-sm text-emerald-400 font-medium">Available Balance</span>
                  </div>
                  <div className="text-4xl sm:text-5xl font-bold gradient-text mb-2">
                    {formatCurrency(balance)}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Verified via secure JWT authentication
                  </p>
                </div>
              </div>

              <div className="mt-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                <div className="flex items-center gap-2 text-sm text-emerald-400">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M9 12l2 2 4-4" />
                    <circle cx="12" cy="12" r="10" />
                  </svg>
                  Token verified • Session active • Balance synced
                </div>
              </div>
            </div>
          ) : null}
        </div>

        <style>{`
          @keyframes confetti {
            0% {
              transform: translateY(0) rotate(0deg);
              opacity: 1;
            }
            100% {
              transform: translateY(-200px) rotate(720deg);
              opacity: 0;
            }
          }
          .animate-confetti {
            animation: confetti 1.5s ease-out forwards;
          }
        `}</style>
      </DialogContent>
    </Dialog>
  );
}
