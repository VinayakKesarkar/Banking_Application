import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Button } from '@/react-app/components/ui/button';
import { 
  Wallet, 
  Key, 
  User, 
  Mail, 
  Phone, 
  Shield, 
  ArrowRight,
  Sparkles,
  TrendingUp,
  Clock
} from 'lucide-react';
import { BalanceModal } from '../components/BalanceModal';
import { TokenModal } from '../components/TokenModal';

export default function Dashboard() {
  const { user } = useAuth();
  const [showBalance, setShowBalance] = useState(false);
  const [showToken, setShowToken] = useState(false);

  if (!user) return null;

  const quickStats = [
    { label: 'Account Status', value: 'Active', icon: Shield, color: 'text-emerald-400' },
    { label: 'Account Type', value: user.role, icon: User, color: 'text-cyan-400' },
    { label: 'Member Since', value: 'Today', icon: Clock, color: 'text-purple-400' },
  ];

  return (
    <div className="min-h-screen pt-20 pb-12 px-4">
      {/* Background Effects */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-emerald-500/10 rounded-full blur-[150px]" />
        <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-cyan-500/10 rounded-full blur-[150px]" />
      </div>

      <div className="max-w-6xl mx-auto relative">
        {/* Welcome Header */}
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full glass mb-4">
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <span className="text-sm text-emerald-400">Welcome to your dashboard</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold mb-2">
            Hello, <span className="gradient-text">{user.username}</span>
          </h1>
          <p className="text-muted-foreground">Manage your account and check your balance securely.</p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          {quickStats.map((stat) => (
            <div key={stat.label} className="glass-card rounded-2xl p-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center">
                  <stat.icon className={`w-5 h-5 ${stat.color}`} />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                  <p className="font-semibold">{stat.value}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Main Actions */}
        <div className="grid sm:grid-cols-2 gap-6 mb-8">
          {/* Check Balance Card */}
          <div className="glass-card rounded-3xl p-6 sm:p-8 glow group hover:border-emerald-500/30 transition-all duration-300">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 flex items-center justify-center mb-6 group-hover:from-emerald-500/30 group-hover:to-cyan-500/30 transition-colors">
              <Wallet className="w-7 h-7 text-emerald-400" />
            </div>
            <h2 className="text-xl font-bold mb-2">Check Balance</h2>
            <p className="text-muted-foreground mb-6">
              View your current account balance with secure JWT verification.
            </p>
            <Button 
              onClick={() => setShowBalance(true)}
              className="w-full bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-600 hover:to-cyan-600 text-white border-0 group/btn"
            >
              View Balance
              <ArrowRight className="w-4 h-4 ml-2 group-hover/btn:translate-x-1 transition-transform" />
            </Button>
          </div>

          {/* View JWT Token Card */}
          <div className="glass-card rounded-3xl p-6 sm:p-8 group hover:border-cyan-500/30 transition-all duration-300">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-purple-500/20 flex items-center justify-center mb-6 group-hover:from-cyan-500/30 group-hover:to-purple-500/30 transition-colors">
              <Key className="w-7 h-7 text-cyan-400" />
            </div>
            <h2 className="text-xl font-bold mb-2">View JWT Token</h2>
            <p className="text-muted-foreground mb-6">
              Securely view your current session JWT token for debugging.
            </p>
            <Button 
              onClick={() => setShowToken(true)}
              variant="outline"
              className="w-full border-white/20 hover:bg-white/5 group/btn"
            >
              View Token
              <ArrowRight className="w-4 h-4 ml-2 group-hover/btn:translate-x-1 transition-transform" />
            </Button>
          </div>
        </div>

        {/* Account Info */}
        <div className="glass-card rounded-3xl p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-emerald-400" />
            </div>
            <h2 className="text-xl font-bold">Account Information</h2>
          </div>
          
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="flex items-center gap-4 p-4 rounded-xl bg-white/5">
              <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                <User className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Username</p>
                <p className="font-medium">{user.username}</p>
              </div>
            </div>

            <div className="flex items-center gap-4 p-4 rounded-xl bg-white/5">
              <div className="w-10 h-10 rounded-lg bg-cyan-500/10 flex items-center justify-center">
                <Mail className="w-5 h-5 text-cyan-400" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Email</p>
                <p className="font-medium">{user.email}</p>
              </div>
            </div>

            <div className="flex items-center gap-4 p-4 rounded-xl bg-white/5">
              <div className="w-10 h-10 rounded-lg bg-purple-500/10 flex items-center justify-center">
                <Phone className="w-5 h-5 text-purple-400" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Phone</p>
                <p className="font-medium">{user.phone}</p>
              </div>
            </div>

            <div className="flex items-center gap-4 p-4 rounded-xl bg-white/5">
              <div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center">
                <Shield className="w-5 h-5 text-amber-400" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Account ID</p>
                <p className="font-medium font-mono text-sm">{user.uid.slice(0, 16)}...</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <BalanceModal open={showBalance} onClose={() => setShowBalance(false)} />
      <TokenModal open={showToken} onClose={() => setShowToken(false)} />
    </div>
  );
}
