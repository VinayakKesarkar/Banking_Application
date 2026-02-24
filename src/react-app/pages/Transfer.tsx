import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/react-app/components/ui/button';
import { Input } from '@/react-app/components/ui/input';
import { Label } from '@/react-app/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/react-app/components/ui/select";
import {
    Send,
    ArrowRight,
    Sparkles,
    AlertCircle,
    CheckCircle2,
    Wallet,
    User,
    LayoutDashboard
} from 'lucide-react';
import { toast } from 'sonner';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/react-app/components/ui/dialog";

const CURRENCIES = [
    { label: 'USD ($)', value: 'USD', symbol: '$' },
    { label: 'EUR (€)', value: 'EUR', symbol: '€' },
    { label: 'GBP (£)', value: 'GBP', symbol: '£' },
    { label: 'INR (₹)', value: 'INR', symbol: '₹' },
    { label: 'JPY (¥)', value: 'JPY', symbol: '¥' },
];

interface RegisteredUser {
    username: string;
    email: string;
}

export default function Transfer() {
    const navigate = useNavigate();
    const [recipientEmail, setRecipientEmail] = useState('');
    const [recipientName, setRecipientName] = useState('');
    const [amount, setAmount] = useState('');
    const [currency, setCurrency] = useState('USD');
    const [isLoading, setIsLoading] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);

    const [allUsers, setAllUsers] = useState<RegisteredUser[]>([]);
    const [suggestions, setSuggestions] = useState<RegisteredUser[]>([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const suggestionRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        fetchUsers();

        const handleClickOutside = (event: MouseEvent) => {
            if (suggestionRef.current && !suggestionRef.current.contains(event.target as Node)) {
                setShowSuggestions(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const fetchUsers = async () => {
        try {
            const response = await fetch('/api/users');
            if (response.ok) {
                const data = await response.json();
                setAllUsers(data.users);
            }
        } catch (error) {
            console.error('Failed to fetch users');
        }
    };

    useEffect(() => {
        if (recipientEmail.length > 0) {
            const filtered = allUsers.filter(u =>
                u.email.toLowerCase().includes(recipientEmail.toLowerCase()) ||
                u.username.toLowerCase().includes(recipientEmail.toLowerCase())
            ).slice(0, 5);
            setSuggestions(filtered);
            setShowSuggestions(filtered.length > 0);
        } else {
            setSuggestions([]);
            setShowSuggestions(false);
        }
    }, [recipientEmail, allUsers]);

    const selectedCurrency = CURRENCIES.find(c => c.value === currency) || CURRENCIES[0];

    const handleOpenConfirm = (e: React.FormEvent) => {
        e.preventDefault();
        if (!recipientEmail || !amount) {
            toast.error('Please fill in all fields');
            return;
        }
        if (parseFloat(amount) <= 0) {
            toast.error('Amount must be greater than 0');
            return;
        }

        // If recipientName isn't set (e.g. manual typing), try to find it
        if (!recipientName) {
            const user = allUsers.find(u => u.email.toLowerCase() === recipientEmail.toLowerCase());
            if (user) setRecipientName(user.username);
        }

        setShowConfirm(true);
    };

    const handleTransfer = async () => {
        setIsLoading(true);
        try {
            const response = await fetch('/api/transfer', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    recipientEmail,
                    amount: parseFloat(amount),
                    currency,
                }),
            });

            const data = await response.json();

            if (response.ok) {
                setIsSuccess(true);
                setShowConfirm(false);
                // We keep recipientEmail and recipientName for the success screen
                setAmount('');
                toast.success('Transfer successful!');
            } else {
                const message = data.message === "Recipient not found"
                    ? "recipients email is not registered please register first then try again"
                    : (data.message || 'Transfer failed');
                toast.error(message);
            }
        } catch (error) {
            toast.error('An error occurred during transfer');
        } finally {
            setIsLoading(false);
        }
    };

    if (isSuccess) {
        return (
            <div className="min-h-screen pt-20 pb-12 px-4 flex items-center justify-center">
                <div className="glass-card rounded-3xl p-8 max-w-md w-full text-center animate-in zoom-in duration-300">
                    <div className="w-20 h-20 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mb-6">
                        <CheckCircle2 className="w-10 h-10 text-emerald-400" />
                    </div>
                    <h2 className="text-2xl font-bold mb-2">Transfer Successful!</h2>
                    <p className="text-muted-foreground mb-8">
                        Your money has been sent successfully to <span className="text-white font-medium">{recipientName || recipientEmail}</span>.
                    </p>
                    <div className="space-y-3">
                        <Button
                            onClick={() => {
                                setIsSuccess(false);
                                setRecipientEmail('');
                                setRecipientName('');
                            }}
                            className="w-full bg-gradient-to-r from-emerald-500 to-cyan-500 border-0"
                        >
                            Make Another Transfer
                        </Button>
                        <Button
                            variant="outline"
                            onClick={() => navigate('/dashboard')}
                            className="w-full border-white/10 hover:bg-white/5 flex items-center justify-center gap-2"
                        >
                            <LayoutDashboard className="w-4 h-4" />
                            Go to Dashboard
                        </Button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen pt-20 pb-12 px-4">
            {/* Background Effects */}
            <div className="fixed inset-0 overflow-hidden pointer-events-none">
                <div className="absolute top-1/4 right-1/4 w-[500px] h-[500px] bg-emerald-500/10 rounded-full blur-[150px]" />
                <div className="absolute bottom-1/4 left-1/4 w-[500px] h-[500px] bg-cyan-500/10 rounded-full blur-[150px]" />
            </div>

            <div className="max-w-xl mx-auto relative">
                <div className="mb-8 text-center">
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full glass mb-4">
                        <Sparkles className="w-4 h-4 text-emerald-400" />
                        <span className="text-sm text-emerald-400">Secure Money Transfer</span>
                    </div>
                    <h1 className="text-3xl font-bold mb-2">Send <span className="gradient-text">Money</span></h1>
                    <p className="text-muted-foreground">Transfer funds to any Kodbank user instantly.</p>
                </div>

                <div className="glass-card rounded-3xl p-6 sm:p-8">
                    <form onSubmit={handleOpenConfirm} className="space-y-6">
                        <div className="space-y-2 relative" ref={suggestionRef}>
                            <Label htmlFor="email" className="text-sm font-medium ml-1">Recipient Email</Label>
                            <div className="relative">
                                <Input
                                    id="email"
                                    type="email"
                                    placeholder="recipient@example.com"
                                    value={recipientEmail}
                                    onChange={(e) => setRecipientEmail(e.target.value)}
                                    onFocus={() => recipientEmail.length > 0 && setShowSuggestions(true)}
                                    className="glass-input pl-10 h-12 bg-white/5 border-white/10"
                                    required
                                    autoComplete="off"
                                />
                                <Send className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                            </div>

                            {/* Suggestions Dropdown */}
                            {showSuggestions && (
                                <div className="absolute z-[100] w-full mt-1 bg-[#151728] border border-white/20 rounded-xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.5)] animate-in fade-in slide-in-from-top-2 duration-200">
                                    {suggestions.map((u) => (
                                        <button
                                            key={u.email}
                                            type="button"
                                            onClick={() => {
                                                setRecipientEmail(u.email);
                                                setRecipientName(u.username);
                                                setShowSuggestions(false);
                                            }}
                                            className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/10 text-left transition-colors border-b border-white/5 last:border-0"
                                        >
                                            <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center shrink-0">
                                                <User className="w-4 h-4 text-emerald-400" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-bold text-white truncate">{u.username}</p>
                                                <p className="text-xs text-emerald-400/80 truncate">{u.email}</p>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="amount" className="text-sm font-medium ml-1">Amount & Currency</Label>
                            <div className="flex gap-2">
                                <div className="relative flex-1">
                                    <Input
                                        id="amount"
                                        type="number"
                                        step="0.01"
                                        placeholder="0.00"
                                        value={amount}
                                        onChange={(e) => setAmount(e.target.value)}
                                        className="glass-input pl-10 h-12 bg-white/5 border-white/10"
                                        required
                                    />
                                    <Wallet className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                </div>
                                <Select value={currency} onValueChange={setCurrency}>
                                    <SelectTrigger className="w-[120px] h-12 glass bg-white/5 border-white/10">
                                        <SelectValue placeholder="USD" />
                                    </SelectTrigger>
                                    <SelectContent className="glass border-white/10">
                                        {CURRENCIES.map((c) => (
                                            <SelectItem key={c.value} value={c.value}>
                                                {c.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <Button
                            type="submit"
                            className="w-full h-12 bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-600 hover:to-cyan-600 text-white border-0 group"
                        >
                            Review Transfer
                            <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                        </Button>
                    </form>
                </div>

                {/* Info card */}
                <div className="mt-6 flex items-start gap-3 p-4 rounded-2xl bg-white/5 border border-white/10">
                    <AlertCircle className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
                    <p className="text-xs text-muted-foreground leading-relaxed">
                        Transfers are processed instantly and cannot be reversed. Please double-check the recipient's email address and the amount before confirming.
                    </p>
                </div>
            </div>

            {/* Confirmation Modal */}
            <Dialog open={showConfirm} onOpenChange={setShowConfirm}>
                <DialogContent className="glass border-white/10 max-w-sm rounded-3xl">
                    <DialogHeader>
                        <DialogTitle className="text-xl font-bold">Confirm Transfer</DialogTitle>
                        <DialogDescription className="text-muted-foreground">
                            Are you sure you want to send money?
                        </DialogDescription>
                    </DialogHeader>

                    <div className="py-6 space-y-4">
                        <div className="flex justify-between items-center p-3 rounded-xl bg-white/5">
                            <span className="text-sm text-muted-foreground">Recipient</span>
                            <span className="font-medium text-sm truncate max-w-[150px]">{recipientEmail}</span>
                        </div>
                        <div className="flex justify-between items-center p-3 rounded-xl bg-white/5">
                            <span className="text-sm text-muted-foreground">Amount</span>
                            <span className="text-lg font-bold text-emerald-400">
                                {selectedCurrency.symbol}{parseFloat(amount || '0').toFixed(2)}
                            </span>
                        </div>
                    </div>

                    <DialogFooter className="flex-col gap-2 sm:flex-col">
                        <Button
                            onClick={handleTransfer}
                            disabled={isLoading}
                            className="w-full bg-gradient-to-r from-emerald-500 to-cyan-500 border-0"
                        >
                            {isLoading ? 'Processing...' : 'Confirm & Send'}
                        </Button>
                        <Button
                            variant="outline"
                            onClick={() => setShowConfirm(false)}
                            className="w-full border-white/10 hover:bg-white/5"
                        >
                            Cancel
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
