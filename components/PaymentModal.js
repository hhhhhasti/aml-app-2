import { useState } from 'react';
import toast from 'react-hot-toast';

// НАСТРОЙКИ ПЛАТЕЖА - ЗАМЕНИТЕ НА ВАШИ ДАННЫЕ
const YOUR_USDT_ADDRESS = 'TВашАдресКошелька'; // ВАШ USDT (TRC-20) АДРЕС
const PAYMENT_AMOUNT = 1.29; // Сумма в USDT
const USDT_CONTRACT = 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t';

export default function PaymentModal({ isOpen, onClose, onSuccess, walletAddress }) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [txStatus, setTxStatus] = useState(null);
  const [txHash, setTxHash] = useState(null);
  const [txError, setTxError] = useState(null);

  if (!isOpen) return null;

  // Функция для проверки наличия кошелька
  const checkWallet = () => {
    if (window.tronWeb && window.tronWeb.ready) {
      return { type: 'tronlink', tronWeb: window.tronWeb };
    }
    if (window.tronWeb && window.tronWeb.defaultAddress) {
      return { type: 'trustwallet', tronWeb: window.tronWeb };
    }
    return null;
  };

  // Функция отправки USDT
  const sendUSDT = async (tronWeb) => {
    try {
      // Проверяем наличие адреса кошелька
      if (!walletAddress) {
        throw new Error('Кошелек не подключен. Пожалуйста, подключите кошелек.');
      }
      
      console.log('Sending USDT from:', walletAddress);
      console.log('To address:', YOUR_USDT_ADDRESS);
      
      // Получаем контракт USDT
      const usdtContract = await tronWeb.contract().at(USDT_CONTRACT);
      
      // Проверяем баланс
      const balance = await usdtContract.balanceOf(walletAddress).call();
      const usdtBalance = tronWeb.fromSun(balance.toString()) / 1e6;

      console.log('USDT Balance:', usdtBalance);
      
      if (usdtBalance < PAYMENT_AMOUNT) {
        throw new Error(`Недостаточно USDT. Баланс: ${usdtBalance.toFixed(2)} USDT`);
      }

      toast.loading('Подтвердите транзакцию в кошельке...', { id: 'payment' });
      
      // Отправляем транзакцию
      const amountInSun = Math.floor(PAYMENT_AMOUNT * 1e6);
      const transaction = await usdtContract.transfer(YOUR_USDT_ADDRESS, amountInSun).send();
      
      console.log('Transaction hash:', transaction);
      return transaction;
      
    } catch (error) {
      console.error('Send USDT error:', error);
      throw error;
    }
  };

  // Функция проверки транзакции
  const verifyTransaction = async (txHash) => {
    let confirmed = false;
    let attempts = 0;
    const maxAttempts = 15;
    
    while (!confirmed && attempts < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      try {
        const response = await fetch(`https://api.trongrid.io/v1/transactions/${txHash}`);
        const data = await response.json();
        
        if (data && data.data && data.data[0] && data.data[0].ret && data.data[0].ret[0].contractRet === 'SUCCESS') {
          confirmed = true;
        }
      } catch (e) {
        console.log('Waiting for confirmation...', attempts);
      }
      attempts++;
    }
    
    return confirmed;
  };

  const handlePayment = async () => {
    setIsProcessing(true);
    setTxStatus('initiating');
    setTxError(null);

    try {
      // Проверяем наличие адреса кошелька
      if (!walletAddress) {
        toast.error('Кошелек не подключен. Пожалуйста, подключите кошелек.');
        setIsProcessing(false);
        return;
      }
      
      // Проверяем наличие кошелька
      const wallet = checkWallet();
      
      if (!wallet) {
        toast.error('Установите TronLink для браузера');
        window.open('https://www.tronlink.org/', '_blank');
        setIsProcessing(false);
        return;
      }

      setTxStatus('checking');
      toast.loading('Проверка баланса...', { id: 'payment' });
      
      // Отправляем USDT
      const transaction = await sendUSDT(wallet.tronWeb);
      
      if (!transaction) {
        throw new Error('Транзакция не была создана');
      }

      setTxHash(transaction);
      setTxStatus('verifying');
      toast.loading('Ожидание подтверждения транзакции...', { id: 'payment' });
      
      // Проверяем транзакцию
      const confirmed = await verifyTransaction(transaction);
      
      if (confirmed) {
        setTxStatus('success');
        toast.success('Платеж подтвержден!', { id: 'payment' });
        onSuccess(transaction);
      } else {
        setTxStatus('pending');
        toast.success('Транзакция отправлена! Ожидайте подтверждения.', { id: 'payment' });
        onSuccess(transaction);
      }

    } catch (error) {
      console.error('Payment error:', error);
      setTxStatus('error');
      setTxError(error.message);
      
      if (error.message?.includes('User rejected') || error.message?.includes('cancelled')) {
        toast.error('Вы отменили транзакцию', { id: 'payment' });
      } else if (error.message?.includes('balance') || error.message?.includes('insufficient')) {
        toast.error('Недостаточно средств для оплаты', { id: 'payment' });
      } else {
        toast.error(error.message || 'Ошибка при обработке платежа', { id: 'payment' });
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const formatAddress = (address) => {
    if (!address) return '';
    return `${address.substring(0, 8)}...${address.substring(address.length - 6)}`;
  };

  const getStatusIcon = () => {
    switch(txStatus) {
      case 'initiating': return <div className="spinner" />;
      case 'checking': return <div className="spinner" />;
      case 'verifying': return <div className="spinner" />;
      case 'pending': return <i className="fas fa-hourglass-half" style={{ color: '#f59e0b', fontSize: '1.2rem' }} />;
      case 'success': return <i className="fas fa-check-circle" style={{ color: '#10b981', fontSize: '1.2rem' }} />;
      case 'error': return <i className="fas fa-exclamation-circle" style={{ color: '#ef4444', fontSize: '1.2rem' }} />;
      default: return null;
    }
  };

  const getStatusText = () => {
    switch(txStatus) {
      case 'initiating': return 'Подготовка платежа...';
      case 'checking': return 'Проверка баланса...';
      case 'verifying': return 'Ожидание подтверждения...';
      case 'pending': return 'Транзакция отправлена, ожидает подтверждения';
      case 'success': return 'Платеж подтвержден!';
      case 'error': return `Ошибка: ${txError?.substring(0, 100)}`;
      default: return null;
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0, 0, 0, 0.85)',
      backdropFilter: 'blur(12px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      animation: 'fadeIn 0.3s ease'
    }} onClick={onClose}>
      <div style={{
        background: 'linear-gradient(135deg, rgba(15, 25, 45, 0.98), rgba(10, 18, 35, 0.98))',
        backdropFilter: 'blur(20px)',
        border: '1px solid rgba(59, 130, 246, 0.2)',
        borderRadius: '48px',
        padding: '2.5rem',
        maxWidth: '520px',
        width: '90%',
        position: 'relative',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
      }} onClick={e => e.stopPropagation()}>
        <button 
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '1.5rem',
            right: '1.5rem',
            background: 'rgba(255,255,255,0.05)',
            border: 'none',
            color: '#a0b3d9',
            fontSize: '1.2rem',
            cursor: 'pointer',
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'all 0.3s ease'
          }}
          onMouseEnter={(e) => { e.target.style.background = 'rgba(239, 68, 68, 0.2)'; e.target.style.color = '#ef4444'; }}
          onMouseLeave={(e) => { e.target.style.background = 'rgba(255,255,255,0.05)'; e.target.style.color = '#a0b3d9'; }}
        >
          ×
        </button>
        
        <h2 style={{ color: '#60a5fa', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem', fontSize: '1.8rem' }}>
          <i className="fas fa-lock" style={{ fontSize: '1.5rem' }} />
          Оплата AML проверки
        </h2>
        
        <div style={{
          background: 'rgba(59, 130, 246, 0.08)',
          borderRadius: '28px',
          padding: '1.8rem',
          margin: '1.5rem 0',
          border: '1px solid rgba(59, 130, 246, 0.1)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', paddingBottom: '0.8rem', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
            <span style={{ color: '#a0b3d9' }}>Услуга:</span>
            <span style={{ color: '#fff' }}>AML проверка адреса/транзакции</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', paddingBottom: '0.8rem', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
            <span style={{ color: '#a0b3d9' }}>Стоимость:</span>
            <span style={{ color: '#60a5fa', fontSize: '1.3rem', fontWeight: '700' }}>{PAYMENT_AMOUNT} USDT (TRC-20)</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#a0b3d9' }}>Получатель:</span>
            <span style={{ color: '#fff', fontFamily: 'monospace', fontSize: '0.85rem', background: 'rgba(0,0,0,0.3)', padding: '0.3rem 0.6rem', borderRadius: '12px' }}>
              {formatAddress(YOUR_USDT_ADDRESS)}
            </span>
          </div>
          {walletAddress && (
            <div style={{ marginTop: '1rem', paddingTop: '0.5rem', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#a0b3d9' }}>Ваш кошелек:</span>
                <span style={{ color: '#fff', fontFamily: 'monospace', fontSize: '0.75rem' }}>
                  {formatAddress(walletAddress)}
                </span>
              </div>
            </div>
          )}
        </div>

        {txStatus && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            padding: '1rem 1.2rem',
            background: txStatus === 'error' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(59, 130, 246, 0.08)',
            borderRadius: '20px',
            margin: '1rem 0',
            border: `1px solid ${txStatus === 'error' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(59, 130, 246, 0.1)'}`
          }}>
            {getStatusIcon()}
            <span style={{ color: txStatus === 'error' ? '#ef4444' : '#a0b3d9', fontSize: '0.9rem' }}>
              {getStatusText()}
            </span>
          </div>
        )}

        {txHash && txStatus === 'pending' && (
          <div style={{ marginTop: '1rem', textAlign: 'center' }}>
            <a 
              href={`https://tronscan.org/#/transaction/${txHash}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: '#60a5fa', fontSize: '0.85rem', textDecoration: 'none' }}
            >
              <i className="fas fa-external-link-alt" /> Посмотреть на Tronscan
            </a>
          </div>
        )}

        <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
          <button 
            style={{
              flex: 1,
              padding: '1rem',
              borderRadius: '28px',
              background: 'transparent',
              border: '1px solid rgba(59, 130, 246, 0.2)',
              color: '#a0b3d9',
              cursor: isProcessing ? 'not-allowed' : 'pointer',
              fontWeight: '500',
              transition: 'all 0.3s ease'
            }}
            onClick={onClose}
            disabled={isProcessing}
            onMouseEnter={(e) => { e.target.style.borderColor = '#ef4444'; e.target.style.color = '#ef4444'; }}
            onMouseLeave={(e) => { e.target.style.borderColor = 'rgba(59, 130, 246, 0.2)'; e.target.style.color = '#a0b3d9'; }}
          >
            Отмена
          </button>
          <button 
            style={{
              flex: 1,
              padding: '1rem',
              borderRadius: '28px',
              background: 'linear-gradient(135deg, #3b82f6, #60a5fa)',
              border: 'none',
              color: 'white',
              fontWeight: '600',
              cursor: (isProcessing || txStatus === 'success') ? 'not-allowed' : 'pointer',
              opacity: (isProcessing || txStatus === 'success') ? 0.7 : 1,
              transition: 'all 0.3s ease'
            }}
            onClick={handlePayment}
            disabled={isProcessing || txStatus === 'success'}
          >
            {isProcessing ? 'Обработка...' : `Оплатить ${PAYMENT_AMOUNT} USDT`}
          </button>
        </div>

        <div style={{ marginTop: '1.5rem', padding: '0.8rem', background: 'rgba(0,0,0,0.2)', borderRadius: '16px' }}>
          <p style={{ fontSize: '0.75rem', color: '#6f8ab3', textAlign: 'center', margin: 0 }}>
            <i className="fas fa-shield-alt" style={{ marginRight: '0.3rem' }} />
            Для оплаты необходимо установить TronLink. TrustWallet поддерживается через встроенный браузер.
          </p>
        </div>
      </div>
    </div>
  );
}
