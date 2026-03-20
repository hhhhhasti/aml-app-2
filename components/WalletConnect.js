import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';

export default function WalletConnect({ onConnect, onDisconnect }) {
  const [walletAddress, setWalletAddress] = useState(null);
  const [walletBalance, setWalletBalance] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);

  // Проверяем, подключён ли кошелёк при загрузке
  useEffect(() => {
    checkExistingConnection();
  }, []);

  const checkExistingConnection = async () => {
    if (!window.tronWeb) return;
    try {
      // Пытаемся получить адрес без запроса разрешения
      const address = window.tronWeb.defaultAddress?.base58;
      if (address) {
        handleConnected(address);
      }
    } catch (err) {
      console.log('No existing connection', err);
    }
  };

  const connectWallet = async () => {
    setIsConnecting(true);
    try {
      // 1. Проверяем наличие TronWeb (TrustWallet внедряет его в dApp браузер)
      if (!window.tronWeb) {
        toast.error('TrustWallet не обнаружен. Откройте этот сайт во встроенном браузере TrustWallet.');
        setIsConnecting(false);
        return;
      }

      // 2. Запрашиваем разрешение на подключение
      const accounts = await window.tronWeb.requestAccounts(); // метод для мобильного TrustWallet
      const address = accounts[0] || window.tronWeb.defaultAddress?.base58;

      if (!address) {
        throw new Error('Не удалось получить адрес');
      }

      handleConnected(address);
    } catch (error) {
      console.error('Connection error:', error);
      if (error.message?.includes('User rejected')) {
        toast.error('Вы отклонили подключение');
      } else {
        toast.error('Ошибка подключения кошелька. Убедитесь, что вы используете TrustWallet.');
      }
    } finally {
      setIsConnecting(false);
    }
  };

  const handleConnected = async (address) => {
    setWalletAddress(address);

    // Получаем баланс через TronGrid API (работает для всех)
    try {
      // Баланс TRX
      const trxResponse = await fetch(`https://api.trongrid.io/v1/accounts/${address}`);
      const trxData = await trxResponse.json();
      let trxBalance = 0;
      if (trxData.data && trxData.data[0]) {
        trxBalance = trxData.data[0].balance / 1e6;
      }

      // Баланс USDT
      const usdtContract = 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t';
      const usdtResponse = await fetch(
        `https://api.trongrid.io/v1/accounts/${address}/trc20tokenbalance?contract=${usdtContract}`
      );
      const usdtData = await usdtResponse.json();
      let usdtBalance = 0;
      if (usdtData.data && usdtData.data[0]) {
        usdtBalance = usdtData.data[0].balance / 1e6;
      }

      setWalletBalance({ trx: trxBalance, usdt: usdtBalance });
    } catch (error) {
      console.error('Balance fetch error:', error);
    }

    onConnect?.(address);
    toast.success('Кошелёк подключён');
  };

  const disconnectWallet = () => {
    setWalletAddress(null);
    setWalletBalance(null);
    onDisconnect?.();
    toast.success('Кошелёк отключён');
  };

  const formatAddress = (address) => {
    if (!address) return '';
    return `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;
  };

  const formatBalance = (balance) => (balance ? balance.toFixed(2) : '0');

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
              Подключить TrustWallet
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
