import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { OrderTracker } from '../components/OrderTracker';
import { ReceiptModal } from '../components/ReceiptModal';
import { LoadingSpinner } from '../components/UI';

export function OrderTrackingPage() {
  const { id } = useParams();
  const toast = useToast();
  const [order, setOrder] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadOrder = () => {
    setLoading(true);
    api
      .get(`/orders/${id}`)
      .then((r) => setOrder(r.order))
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrder();
  }, [id]);

  const openReceipt = async (o) => {
    try {
      const res = await api.get(`/payments/receipt/${o.id}`);
      setReceipt(res.receipt);
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <LoadingSpinner label="Fetching live order tracking..." />;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-5 flex items-center justify-between">
        <Link to="/dashboard" className="inline-flex items-center gap-1.5 text-sm font-bold text-[#7C4321] hover:text-[#D9580E]">
          <ArrowLeft className="h-4 w-4" /> Back to Dashboard
        </Link>
        <button onClick={loadOrder} className="btn-secondary py-1.5 text-xs">
          <RefreshCw className="h-3.5 w-3.5" /> Refresh Status
        </button>
      </div>
      <OrderTracker order={order} onViewReceipt={openReceipt} />
      <ReceiptModal receipt={receipt} onClose={() => setReceipt(null)} />
    </div>
  );
}
