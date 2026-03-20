import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';

export default function WalletConnect({ onConnect, onDisconnect }) {
  const [walletAddress, setWalletAddress] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);

  // Проверка, был ли кошелёк уже подключён
  useEffect(() => {
    const check = async () => {
      if (window.tronWeb && window.tronWeb.defaultAddress?.base58) {
        setWalletAddress(window.tronWeb.defaultAddress.base58);
        onConnect?.(window.tronWeb.defaultAddress.base58);
      }
    };
    check();
  }, []);

  const connect = async () => {
    setIsConnecting(true);
    try {
      // Проверяем, есть ли TronWeb (TrustWallet внедряет его)
      if (!window.tronWeb) {
        console.log('tronWeb:', window.tronWeb);
        console.log('methods:', Object.keys(window.tronWeb));
        toast.error('Откройте сайт во встроенном браузере TrustWallet');
        return;
      }

      // Ждём, если нужно, чтобы TronWeb инициализировался
      await new Promise((resolve) => {
        if (window.tronWeb.ready) resolve();
        else window.tronWeb.on('ready', resolve);
      });

      // Запрашиваем разрешение
      const accounts = await window.tronWeb.request({ method: 'tron_requestAccounts' });
      const address = accounts?.[0] || window.tronWeb.defaultAddress?.base58;

      if (!address) throw new Error('Не удалось получить адрес');

      setWalletAddress(address);
      onConnect?.(address);
      toast.success('Кошелёк подключён');
    } catch (err) {
      console.error(err);
      toast.error('Ошибка подключения. Попробуйте ещё раз или перезагрузите страницу.');
    } finally {
      setIsConnecting(false);
    }
  };

  const disconnect = () => {
    setWalletAddress(null);
    onDisconnect?.();
    toast.success('Кошелёк отключён');
  };

  const formatAddress = (addr) => `${addr.slice(0,6)}...${addr.slice(-4)}`;

  return (
    <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '20px' }}>
      {!walletAddress ? (
        <button
          onClick={connect}
          disabled={isConnecting}
          style={{
            background: 'linear-gradient(135deg, #3b82f6, #60a5fa)',
            border: 'none',
            borderRadius: '40px',
            padding: '12px 24px',
            color: 'white',
            fontWeight: 'bold',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            cursor: 'pointer'
          }}
        >
          {isConnecting ? 'Подключение...' : 'Подключить TrustWallet'}
        </button>
      ) : (
        <div style={{
          background: 'rgba(59,130,246,0.1)',
          borderRadius: '40px',
          padding: '8px 16px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px'
        }}>
          <span style={{ fontFamily: 'monospace', color: '#60a5fa' }}>
            {formatAddress(walletAddress)}
          </span>
          <button onClick={disconnect} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}>
            <i className="fas fa-sign-out-alt" />
          </button>
        </div>
      )}
    </div>
  );
}
