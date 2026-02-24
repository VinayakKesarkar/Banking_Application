import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from '@/react-app/components/ui/table';
import {
    ArrowUpRight,
    ArrowDownLeft,
    Search,
    Filter,
    Calendar,
    Sparkles,
    Eye,
    Download,
    X
} from 'lucide-react';
import { Input } from '@/react-app/components/ui/input';
import { Badge } from '@/react-app/components/ui/badge';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/react-app/components/ui/select";
import { jsPDF } from "jspdf";

interface Transaction {
    txid: string;
    from_uid: string;
    to_uid: string;
    amount: number;
    currency: string;
    type: string;
    status: string;
    created_at: string;
    from_email: string;
    to_email: string;
}

const CURRENCY_SYMBOLS: Record<string, string> = {
    'USD': '$',
    'EUR': '€',
    'GBP': '£',
    'INR': '₹',
    'JPY': '¥',
};

export default function Transactions() {
    const { user } = useAuth();
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [filterType, setFilterType] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);

    useEffect(() => {
        fetchTransactions();
    }, []);

    const fetchTransactions = async () => {
        setIsLoading(true);
        try {
            const response = await fetch('/api/transactions');
            if (response.ok) {
                const data = await response.json();
                setTransactions(data.transactions);
            }
        } catch (error) {
            console.error('Failed to fetch transactions');
        } finally {
            setIsLoading(false);
        }
    };

    const downloadPDF = (tx: Transaction) => {
        const doc = new jsPDF();
        const symbol = CURRENCY_SYMBOLS[tx.currency] || '$';
        const isDebit = tx.from_uid === user?.uid;

        // Customise PDF
        doc.setFontSize(22);
        doc.setTextColor(16, 185, 129); // Emerald-500
        doc.text("KodBank Transfer Receipt", 20, 30);

        doc.setFontSize(12);
        doc.setTextColor(100, 116, 139); // Slate-500
        doc.text(`Generated on: ${new Date().toLocaleString()}`, 20, 40);

        doc.setLineWidth(0.5);
        doc.line(20, 45, 190, 45);

        doc.setTextColor(0, 0, 0);
        doc.setFontSize(14);
        doc.text("Transaction Details", 20, 60);

        doc.setFontSize(12);
        let y = 75;
        const lineVal = (label: string, value: string) => {
            doc.setFont("helvetica", "bold");
            doc.text(`${label}:`, 20, y);
            doc.setFont("helvetica", "normal");
            doc.text(value, 60, y);
            y += 10;
        };

        lineVal("Transaction ID", tx.txid);
        lineVal("Date & Time", new Date(tx.created_at.includes(' ') ? tx.created_at.replace(' ', 'T') + 'Z' : tx.created_at).toLocaleString());
        lineVal("From", tx.from_email);
        lineVal("To", tx.to_email);
        lineVal("Amount", `${symbol}${tx.amount.toFixed(2)}`);
        lineVal("Currency", tx.currency);
        lineVal("Type", isDebit ? 'Debit' : 'Credit');
        lineVal("Status", tx.status);

        doc.save(`KodBank_TX_${tx.txid.slice(0, 8)}.pdf`);
    };

    const filteredTransactions = transactions.filter(tx => {
        const isDebit = tx.from_uid === user?.uid;
        const type = isDebit ? 'debit' : 'credit';

        const matchesFilter = filterType === 'all' || type === filterType;
        const matchesSearch = tx.to_email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            tx.from_email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            tx.txid.includes(searchQuery);

        return matchesFilter && matchesSearch;
    });

    return (
        <div className="min-h-screen pt-20 pb-12 px-4">
            {/* Background Effects */}
            <div className="fixed inset-0 overflow-hidden pointer-events-none">
                <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-emerald-500/10 rounded-full blur-[150px]" />
                <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-cyan-500/10 rounded-full blur-[150px]" />
            </div>

            <div className="max-w-6xl mx-auto relative">
                <div className="mb-8">
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full glass mb-4">
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
                        <Sparkles className="w-4 h-4 text-emerald-400" />
                        <span className="text-sm text-emerald-400">Transaction History</span>
                    </div>
                    <h1 className="text-3xl font-bold mb-2">My <span className="gradient-text">Activities</span></h1>
                    <p className="text-muted-foreground">Detailed record of all your money transfers.</p>
                </div>

                {/* Filters */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                            placeholder="Search email or ID..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="glass-input pl-10 bg-white/5 border-white/10"
                        />
                    </div>

                    <Select value={filterType} onValueChange={setFilterType}>
                        <SelectTrigger className="glass bg-white/5 border-white/10">
                            <div className="flex items-center gap-2">
                                <Filter className="w-4 h-4 text-muted-foreground" />
                                <SelectValue placeholder="All Transactions" />
                            </div>
                        </SelectTrigger>
                        <SelectContent className="glass border-white/10">
                            <SelectItem value="all">All Transactions</SelectItem>
                            <SelectItem value="credit">Credits</SelectItem>
                            <SelectItem value="debit">Debits</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                {/* Transactions Table */}
                <div className="glass-card rounded-3xl overflow-hidden">
                    <Table>
                        <TableHeader className="bg-white/5">
                            <TableRow className="border-white/10 hover:bg-transparent">
                                <TableHead className="text-muted-foreground uppercase text-[10px] font-bold tracking-wider">Date & Time</TableHead>
                                <TableHead className="text-muted-foreground uppercase text-[10px] font-bold tracking-wider">Transaction ID</TableHead>
                                <TableHead className="text-muted-foreground uppercase text-[10px] font-bold tracking-wider">Entity</TableHead>
                                <TableHead className="text-muted-foreground uppercase text-[10px] font-bold tracking-wider">Type</TableHead>
                                <TableHead className="text-muted-foreground uppercase text-[10px] font-bold tracking-wider text-right">Amount</TableHead>
                                <TableHead className="text-muted-foreground uppercase text-[10px] font-bold tracking-wider">Status</TableHead>
                                <TableHead className="text-muted-foreground uppercase text-[10px] font-bold tracking-wider text-center">Details</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                Array.from({ length: 5 }).map((_, i) => (
                                    <TableRow key={i} className="border-white/5">
                                        <TableCell colSpan={7} className="h-16 animate-pulse bg-white/5" />
                                    </TableRow>
                                ))
                            ) : filteredTransactions.length === 0 ? (
                                <TableRow className="border-white/5 hover:bg-transparent">
                                    <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                                        No transactions found.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredTransactions.map((tx) => {
                                    const isDebit = tx.from_uid === user?.uid;
                                    const symbol = CURRENCY_SYMBOLS[tx.currency] || '$';
                                    return (
                                        <TableRow key={tx.txid} className="border-white/5 hover:bg-white/5 transition-colors group">
                                            <TableCell className="py-4">
                                                <div className="flex items-center gap-2">
                                                    <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                                                    <span className="text-sm">
                                                        {new Date(tx.created_at.includes(' ') ? tx.created_at.replace(' ', 'T') + 'Z' : tx.created_at).toLocaleString()}
                                                    </span>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <span className="text-xs font-mono text-muted-foreground group-hover:text-emerald-400 transition-colors">
                                                    {tx.txid.slice(0, 8)}...
                                                </span>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isDebit ? 'bg-rose-500/10' : 'bg-emerald-500/10'}`}>
                                                        {isDebit ? <ArrowUpRight className="w-4 h-4 text-rose-400" /> : <ArrowDownLeft className="w-4 h-4 text-emerald-400" />}
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-medium">{isDebit ? tx.to_email : tx.from_email}</p>
                                                        <p className="text-[10px] text-muted-foreground uppercase">{isDebit ? 'Sent to' : 'Received from'}</p>
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="outline" className={`capitalize border-0 ${isDebit ? 'bg-rose-500/10 text-rose-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
                                                    {isDebit ? 'Debit' : 'Credit'}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <span className={`text-base font-bold ${isDebit ? 'text-rose-400' : 'text-emerald-400'}`}>
                                                    {isDebit ? '-' : '+'}{symbol}{tx.amount.toFixed(2)}
                                                </span>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-1.5 text-emerald-400">
                                                    <CheckCircle2 className="w-4 h-4" />
                                                    <span className="text-xs font-medium">{tx.status}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-center">
                                                <button
                                                    onClick={() => setSelectedTx(tx)}
                                                    className="p-2 hover:bg-emerald-500/20 rounded-full transition-colors text-emerald-400"
                                                >
                                                    <Eye className="w-4 h-4" />
                                                </button>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })
                            )}
                        </TableBody>
                    </Table>
                </div>
            </div>

            {/* Transaction Detail Modal */}
            {selectedTx && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="glass-card w-full max-w-md rounded-3xl p-6 shadow-2xl relative animate-in zoom-in-95 duration-200">
                        <button
                            onClick={() => setSelectedTx(null)}
                            className="absolute right-6 top-6 p-2 hover:bg-white/10 rounded-full transition-colors"
                        >
                            <X className="w-5 h-5" />
                        </button>

                        <div className="mb-6">
                            <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 flex items-center justify-center mb-4">
                                <Sparkles className="w-6 h-6 text-emerald-400" />
                            </div>
                            <h2 className="text-xl font-bold">Transaction Details</h2>
                        </div>

                        <div className="space-y-4 mb-8">
                            <DetailRow label="Transaction ID" value={selectedTx.txid} mono />
                            <DetailRow label="Status" value={selectedTx.status} status />
                            <DetailRow label="Date" value={new Date(selectedTx.created_at.includes(' ') ? selectedTx.created_at.replace(' ', 'T') + 'Z' : selectedTx.created_at).toLocaleString()} />
                            <div className="h-px bg-white/10 my-4" />
                            <DetailRow label="From" value={selectedTx.from_email} />
                            <DetailRow label="To" value={selectedTx.to_email} />
                            <DetailRow
                                label="Amount"
                                value={`${CURRENCY_SYMBOLS[selectedTx.currency] || '$'}${selectedTx.amount.toFixed(2)}`}
                                highlight
                            />
                        </div>

                        <button
                            onClick={() => downloadPDF(selectedTx)}
                            className="w-full h-12 glass bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 rounded-xl flex items-center justify-center gap-2 font-medium transition-all"
                        >
                            <Download className="w-4 h-4" />
                            Download Receipt (PDF)
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

function DetailRow({ label, value, mono = false, highlight = false, status = false }: { label: string, value: string, mono?: boolean, highlight?: boolean, status?: boolean }) {
    return (
        <div className="flex justify-between items-center gap-4">
            <span className="text-sm text-muted-foreground whitespace-nowrap">{label}</span>
            <span className={`text-sm truncate max-w-[200px] ${mono ? 'font-mono' : ''} ${highlight ? 'text-lg font-bold text-emerald-400' : ''} ${status ? 'text-emerald-400 font-medium' : ''}`}>
                {value}
            </span>
        </div>
    );
}

function CheckCircle2(props: any) {
    return (
        <svg
            {...props}
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" />
            <path d="m9 12 2 2 4-4" />
        </svg>
    );
}
