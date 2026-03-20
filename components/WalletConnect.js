import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';

export default function WalletConnect({ onConnect, onDisconnect }) {
  const [walletAddress, setWalletAddress] = useState(null);
  const [walletBalance, setWalletBalance] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    // Проверяем, мобильное ли устройство
    const checkMobile = () => {
      const userAgent = navigator.userAgent || navigator.vendor || window.opera;
      return /android|iPad|iPhone|iPod/i.test(userAgent);
    };
    setIsMobile(checkMobile());

    // Проверяем, есть ли tronWeb уже (например, при загрузке страницы)
    if (window.tronWeb && window.tronWeb.ready) {
      const address = window.tronWeb.defaultAddress?.base58;
      if (address) {
        handleConnected(address);
      }
    }

    // Слушаем события TronLink (если они есть)
    if (window.tronWeb) {
      window.tronWeb.on('addressChanged', (address) => {
        if (address) handleConnected(address);
        else handleDisconnected();
      });
    }
  }, []);

  const handleConnected = async (address) => {
    setWalletAddress(address);
    // Получаем баланс через TronGrid (как раньше)
    try {
      const trxRes = await fetch(`https://api.trongrid.io/v1/accounts/${address}`);
      const trxData = await trxRes.json();
      const trxBalance = trxData.data?.[0]?.balance / 1e6 || 0;
      const usdtContract = 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t';
      const usdtRes = await fetch(`https://api.trongrid.io/v1/accounts/${address}/trc20tokenbalance?contract=${usdtContract}`);
      const usdtData = await usdtRes.json();
      const usdtBalance = usdtData.data?.[0]?.balance / 1e6 || 0;
      setWalletBalance({ trx: trxBalance, usdt: usdtBalance });
    } catch (error) {
      console.error('Balance error:', error);
    }
    onConnect?.(address);
    toast.success('Кошелёк подключён');
  };

  const handleDisconnected = () => {
    setWalletAddress(null);
    setWalletBalance(null);
    onDisconnect?.();
    toast.success('Кошелёк отключён');
  };

  const connectWallet = async () => {
    setIsConnecting(true);
    try {
      // На мобильных TrustWallet tronWeb уже есть, но может не быть ready
      if (!window.tronWeb) {
        if (isMobile) {
          toast.error('Пожалуйста, откройте этот сайт во встроенном браузере TrustWallet');
        } else {
          toast.error('Установите TronLink для браузера');
          window.open('https://www.tronlink.org/', '_blank');
        }
        setIsConnecting(false);
        return;
      }

      // Если tronWeb есть, но не готов, запрашиваем аккаунты
      if (!window.tronWeb.ready) {
        await window.tronWeb.request({ method: 'tron_requestAccounts' });
      }

      const address = window.tronWeb.defaultAddress?.base58;
      if (address) {
        handleConnected(address);
      } else {
        throw new Error('Не удалось получить адрес');
      }
    } catch (error) {
      console.error('Connection error:', error);
      toast.error('Не удалось подключить кошелёк. Попробуйте ещё раз.');
    } finally {
      setIsConnecting(false);
    }
  };

  const disconnectWallet = () => {
    handleDisconnected();
  };

  const formatAddress = (addr) => `${addr.slice(0,6)}...${addr.slice(-4)}`;
  const formatBalance = (bal) => bal?.toFixed(2) || '0';

  return (
    <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '2rem' }}>
      {!walletAddress ? (
        <button
          onClick={connectWallet}
          disabled={isConnecting}
          style={{
            background: 'linear-gradient(135deg, #3b82f6, #60a5fa)',
            color: 'white',
            border: 'none',
            borderRadius: '40px',
            padding: '1rem 2rem',
            fontSize: '1rem',
            fontWeight: '600',
            cursor: isConnecting ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.8rem',
            opacity: isConnecting ? 0.7 : 1,
            transition: 'all 0.3s ease',
          }}
        >
          {isConnecting ? (
            <>
              <div className="spinner" />
              Подключение...
            </>
          ) : (
            <>
              <i className="fas fa-wallet" />
              Подключить кошелёк
            </>
          )}
        </button>
      ) : (
        <div
          style={{
            background: 'rgba(59, 130, 246, 0.1)',
            border: '1px solid rgba(59, 130, 246, 0.2)',
            borderRadius: '40px',
            padding: '0.8rem 1.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            backdropFilter: 'blur(10px)',
          }}
        >
          <i className="fas fa-check-circle" style={{ color: '#10b981' }} />
          <div style={{ textAlign: 'right' }}>
            <div style={{ color: '#60a5fa', fontFamily: 'monospace', fontSize: '0.9rem' }}>
              {formatAddress(walletAddress)}
            </div>
            {walletBalance && (
              <div style={{ fontSize: '0.75rem', color: '#a0b3d9' }}>
                {formatBalance(walletBalance.trx)} TRX | {formatBalance(walletBalance.usdt)} USDT
              </div>
            )}
          </div>
          <button
            onClick={disconnectWallet}
            style={{
              background: 'none',
              border: 'none',
              color: '#ef4444',
              cursor: 'pointer',
              fontSize: '1.1rem',
              padding: '0.5rem',
              borderRadius: '50%',
              transition: 'all 0.3s ease',
            }}
            onMouseEnter={(e) => (e.target.style.background = 'rgba(239, 68, 68, 0.1)')}
            onMouseLeave={(e) => (e.target.style.background = 'none')}
          >
            <i className="fas fa-sign-out-alt" />
          </button>
        </div>
      )}
    </div>
  );
}
