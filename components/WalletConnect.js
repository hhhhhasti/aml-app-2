import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';

export default function WalletConnect({ onConnect, onDisconnect }) {
  const [address, setAddress] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Проверяем, есть ли уже подключение
    const check = () => {
      if (window.tronWeb && window.tronWeb.defaultAddress?.base58) {
        setAddress(window.tronWeb.defaultAddress.base58);
        onConnect?.(window.tronWeb.defaultAddress.base58);
      }
    };
    check();
    // Если TronWeb ещё не появился, подождём
    if (!window.tronWeb) {
      const interval = setInterval(() => {
        if (window.tronWeb) {
          check();
          clearInterval(interval);
        }
      }, 500);
      return () => clearInterval(interval);
    }
  }, []);

  const connect = async () => {
    setLoading(true);
    try {
      // Ждём появления tronWeb
      let attempts = 0;
      while (!window.tronWeb && attempts < 20) {
        await new Promise(r => setTimeout(r, 200));
        attempts++;
      }
      if (!window.tronWeb) throw new Error('TrustWallet не обнаружен');

      console.log('TronWeb found, methods:', Object.keys(window.tronWeb));

      let addr;
      // Пытаемся requestAccounts
      if (typeof window.tronWeb.requestAccounts === 'function') {
        const accounts = await window.tronWeb.requestAccounts();
        addr = accounts?.[0];
      } else if (typeof window.tronWeb.request === 'function') {
        const res = await window.tronWeb.request({ method: 'tron_requestAccounts' });
        addr = res?.[0];
      } else {
        addr = window.tronWeb.defaultAddress?.base58;
      }

      if (!addr) throw new Error('Не удалось получить адрес');

      setAddress(addr);
      onConnect?.(addr);
      toast.success('Кошелёк подключён');
    } catch (err) {
      console.error(err);
      toast.error('Ошибка: ' + (err.message || 'Не удалось подключиться'));
    } finally {
      setLoading(false);
    }
  };

  const disconnect = () => {
    setAddress(null);
    onDisconnect?.();
    toast.success('Отключено');
  };

  const short = (addr) => addr ? `${addr.slice(0,6)}...${addr.slice(-4)}` : '';

  return (
    <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '20px' }}>
      {!address ? (
        <button onClick={connect} disabled={loading} style={{
          background: '#3b82f6', border: 'none', borderRadius: '40px',
          padding: '10px 20px', color: 'white', fontWeight: 'bold', cursor: 'pointer'
        }}>
          {loading ? '...' : 'Подключить TrustWallet'}
        </button>
      ) : (
        <div style={{ background: 'rgba(59,130,246,0.1)', borderRadius: '40px', padding: '8px 16px', display: 'flex', gap: '10px' }}>
          <span style={{ fontFamily: 'monospace' }}>{short(address)}</span>
          <button onClick={disconnect} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}>
            <i className="fas fa-sign-out-alt" />
          </button>
        </div>
      )}
    </div>
  );
}
