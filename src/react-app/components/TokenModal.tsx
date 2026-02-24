import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/react-app/components/ui/dialog';
import { Button } from '@/react-app/components/ui/button';
import { Key, Loader2, Copy, Check, AlertCircle, Shield, Clock, RefreshCw } from 'lucide-react';

interface TokenModalProps {
  open: boolean;
  onClose: () => void;
}

interface TokenInfo {
  token: string;
  expiry: string;
  uid: string;
}

export function TokenModal({ open, onClose }: TokenModalProps) {
  const [tokenInfo, setTokenInfo] = useState<TokenInfo | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [showToken, setShowToken] = useState(false);

  const fetchToken = async () => {
    setIsLoading(true);
    setError('');
    
    try {
      const res = await fetch('/api/token', { credentials: 'include' });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Failed to fetch token');
      }
      const data = await res.json();
      setTokenInfo(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch token');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      fetchToken();
      setShowToken(false);
    } else {
      setTokenInfo(null);
      setError('');
      setCopied(false);
    }
  }, [open]);

  const handleCopy = async () => {
    if (tokenInfo?.token) {
      await navigator.clipboard.writeText(tokenInfo.token);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  };

  const maskToken = (token: string) => {
    if (showToken) return token;
    const parts = token.split('.');
    if (parts.length !== 3) return '•'.repeat(50);
    return `${parts[0].slice(0, 10)}...${parts[2].slice(-10)}`;
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="glass-card border-white/20 max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Key className="w-5 h-5 text-cyan-400" />
            JWT Token
          </DialogTitle>
        </DialogHeader>

        <div className="py-4">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="w-16 h-16 rounded-full bg-gradient-to-r from-cyan-500 to-purple-500 flex items-center justify-center mb-4 animate-pulse">
                <Loader2 className="w-8 h-8 text-white animate-spin" />
              </div>
              <p className="text-muted-foreground">Retrieving token securely...</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-8">
              <div className="w-16 h-16 rounded-full bg-red-500/20 flex items-center justify-center mb-4">
                <AlertCircle className="w-8 h-8 text-red-400" />
              </div>
              <p className="text-red-400 text-center mb-4">{error}</p>
              <Button onClick={fetchToken} variant="outline" size="sm">
                <RefreshCw className="w-4 h-4 mr-2" />
                Try Again
              </Button>
            </div>
          ) : tokenInfo ? (
            <div className="space-y-4">
              {/* Security Warning */}
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
                <div className="flex items-start gap-2 text-sm text-amber-400">
                  <Shield className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <span>Keep your token secure. Never share it publicly.</span>
                </div>
              </div>

              {/* Token Display */}
              <div className="relative">
                <div className="p-4 rounded-xl bg-white/5 border border-white/10 font-mono text-sm break-all">
                  {maskToken(tokenInfo.token)}
                </div>
                <div className="absolute top-2 right-2 flex gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 px-2 hover:bg-white/10"
                    onClick={() => setShowToken(!showToken)}
                  >
                    {showToken ? 'Hide' : 'Show'}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 px-2 hover:bg-white/10"
                    onClick={handleCopy}
                  >
                    {copied ? (
                      <Check className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </Button>
                </div>
              </div>

              {/* Token Info */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-white/5">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                    <Shield className="w-3 h-3" />
                    User ID
                  </div>
                  <p className="font-mono text-sm truncate">{tokenInfo.uid.slice(0, 12)}...</p>
                </div>
                <div className="p-3 rounded-xl bg-white/5">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                    <Clock className="w-3 h-3" />
                    Expires
                  </div>
                  <p className="text-sm">{formatDate(tokenInfo.expiry)}</p>
                </div>
              </div>

              {/* Token Structure */}
              <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/20">
                <p className="text-xs text-cyan-400 mb-2 font-medium">JWT Structure</p>
                <div className="flex gap-2 text-xs">
                  <span className="px-2 py-1 rounded bg-red-500/20 text-red-400">Header</span>
                  <span className="px-2 py-1 rounded bg-purple-500/20 text-purple-400">Payload</span>
                  <span className="px-2 py-1 rounded bg-emerald-500/20 text-emerald-400">Signature</span>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
