import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Check, X, Loader2, Lock, HardDrive } from 'lucide-react';
import { Button } from '../components/ui/button';
import { paymentsAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';

export const PaymentSuccess = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isAuthenticated } = useAuth();
  const [status, setStatus] = useState('checking');
  const [attempts, setAttempts] = useState(0);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    const sessionId = searchParams.get('session_id');
    if (!sessionId) {
      setStatus('error');
      return;
    }

    pollPaymentStatus(sessionId);
  }, [isAuthenticated, navigate, searchParams]);

  const pollPaymentStatus = async (sessionId, attempt = 0) => {
    const maxAttempts = 5;
    
    if (attempt >= maxAttempts) {
      setStatus('timeout');
      return;
    }

    try {
      const result = await paymentsAPI.getStatus(sessionId);
      setAttempts(attempt + 1);

      if (result.payment_status === 'paid') {
        setStatus('success');
        toast.success('Payment successful! Your storage is now active.');
      } else if (result.status === 'expired') {
        setStatus('expired');
      } else {
        // Continue polling
        setTimeout(() => pollPaymentStatus(sessionId, attempt + 1), 2000);
      }
    } catch (error) {
      setStatus('error');
    }
  };

  return (
    <div className="min-h-screen bg-vault-charcoal flex items-center justify-center p-6">
      <div className="absolute inset-0 grid-bg opacity-30" />
      
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md text-center relative"
      >
        <div className="solid-card rounded-2xl p-8">
          {status === 'checking' && (
            <>
              <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-vault-green/10 flex items-center justify-center">
                <Loader2 className="w-10 h-10 text-vault-green animate-spin" />
              </div>
              <h1 className="font-cabinet text-2xl font-bold text-white mb-2">
                Verifying Payment
              </h1>
              <p className="text-zinc-400">
                Please wait while we confirm your payment...
              </p>
              <p className="text-xs text-zinc-500 mt-4">Attempt {attempts + 1} of 5</p>
            </>
          )}

          {status === 'success' && (
            <>
              <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-vault-green flex items-center justify-center vault-pulse">
                <Check className="w-10 h-10 text-black" />
              </div>
              <h1 className="font-cabinet text-2xl font-bold text-white mb-2">
                Payment Successful!
              </h1>
              <p className="text-zinc-400 mb-6">
                Your encrypted storage is now active. Start uploading your files securely.
              </p>
              <div className="flex flex-col gap-3">
                <Button 
                  className="w-full bg-vault-green text-black font-bold"
                  onClick={() => navigate('/my-storage')}
                  data-testid="go-to-storage-btn"
                >
                  <HardDrive className="w-4 h-4 mr-2" />
                  Go to My Storage
                </Button>
                <Button 
                  variant="outline"
                  className="w-full border-white/10"
                  onClick={() => navigate('/dashboard')}
                >
                  Back to Dashboard
                </Button>
              </div>
            </>
          )}

          {(status === 'error' || status === 'expired' || status === 'timeout') && (
            <>
              <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-red-500/10 flex items-center justify-center">
                <X className="w-10 h-10 text-red-500" />
              </div>
              <h1 className="font-cabinet text-2xl font-bold text-white mb-2">
                {status === 'expired' ? 'Payment Expired' : 
                 status === 'timeout' ? 'Verification Timeout' : 'Payment Failed'}
              </h1>
              <p className="text-zinc-400 mb-6">
                {status === 'expired' 
                  ? 'Your payment session has expired. Please try again.'
                  : status === 'timeout'
                  ? 'We could not verify your payment. Please check your dashboard or try again.'
                  : 'There was an issue processing your payment. Please try again.'}
              </p>
              <div className="flex flex-col gap-3">
                <Button 
                  className="w-full bg-vault-green text-black font-bold"
                  onClick={() => navigate('/marketplace')}
                >
                  Try Again
                </Button>
                <Button 
                  variant="outline"
                  className="w-full border-white/10"
                  onClick={() => navigate('/dashboard')}
                >
                  Back to Dashboard
                </Button>
              </div>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export const PaymentCancel = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-vault-charcoal flex items-center justify-center p-6">
      <div className="absolute inset-0 grid-bg opacity-30" />
      
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md text-center relative"
      >
        <div className="solid-card rounded-2xl p-8">
          <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-yellow-500/10 flex items-center justify-center">
            <X className="w-10 h-10 text-yellow-500" />
          </div>
          <h1 className="font-cabinet text-2xl font-bold text-white mb-2">
            Payment Cancelled
          </h1>
          <p className="text-zinc-400 mb-6">
            Your payment was cancelled. No charges were made to your account.
          </p>
          <div className="flex flex-col gap-3">
            <Button 
              className="w-full bg-vault-green text-black font-bold"
              onClick={() => navigate('/marketplace')}
            >
              Return to Marketplace
            </Button>
            <Button 
              variant="outline"
              className="w-full border-white/10"
              onClick={() => navigate('/dashboard')}
            >
              Back to Dashboard
            </Button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
