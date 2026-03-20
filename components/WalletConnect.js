import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';

// НАСТРОЙКИ - ЗАМЕНИТЕ НА ВАШИ ДАННЫЕ
const YOUR_USDT_ADDRESS = '0x9461FCB5695396A78Aa512cCC7cE20B049B55632'; // ВАШ USDT (TRC-20) АДРЕС

export default function WalletConnect({ onConnect, onDisconnect }) {
  const [walletAddress, setWalletAddress] = useState(null);
  const [walletBalance, setWalletBalance] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [tronWeb, setTronWeb] = useState(null);

  useEffect(() => {
    checkIfWalletIsConnected();
    
    // Слушаем события TronLink
    if (window.tronWeb) {
      window.tronWeb.on('addressChanged', (address) => {
        if (address) {
          handleConnected(address);
        } else {
          handleDisconnected();
        }
      });
    }
  }, []);

  const checkIfWalletIsConnected = async () => {
    try {
      // Проверяем, есть ли TronLink
      if (window.tronWeb && window.tronWeb.ready) {
        const address = window.tronWeb.defaultAddress?.base58;
        if (address) {
          handleConnected(address);
        }
      }
      // Проверяем TrustWallet (через window.ethereum)
      else if (window.ethereum && window.ethereum.isTrustWallet) {
        try {
          const accounts = await window.ethereum.request({ method: 'eth_accounts' });
          if (accounts && accounts[0]) {
            handleConnected(accounts[0]);
          }
        } catch (err) {
          console.log('TrustWallet accounts error:', err);
        }
      }
    } catch (error) {
      console.error('Check connection error:', error);
    }
  };

  const handleConnected = async (address) => {
    setWalletAddress(address);
    setTronWeb(window.tronWeb);
    
    // Получаем баланс через TronGrid API (работает для всех кошельков)
    try {
      // Баланс TRX через TronGrid
      const trxResponse = await fetch(`https://api.trongrid.io/v1/accounts/${address}`);
      const trxData = await trxResponse.json();
      if (trxData.data && trxData.data[0]) {
        const trxBalance = trxData.data[0].balance / 1e6;
        setWalletBalance({ trx: trxBalance });
      }
      
      // Баланс USDT через TronGrid
      const usdtContract = 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t';
      const usdtResponse = await fetch(
        `https://api.trongrid.io/v1/accounts/${address}/trc20tokenbalance?contract=${usdtContract}`
      );
      const usdtData = await usdtResponse.json();
      if (usdtData.data && usdtData.data[0]) {
        const usdtBalance = usdtData.data[0].balance / 1e6;
        setWalletBalance(prev => ({ ...prev, usdt: usdtBalance }));
      }
    } catch (error) {
      console.error('Balance error:', error);
    }
    
    onConnect?.(address);
    toast.success('Кошелек подключен');
  };

  const handleDisconnected = () => {
    setWalletAddress(null);
    setWalletBalance(null);
    setTronWeb(null);
    onDisconnect?.();
    toast.success('Кошелек отключен');
  };

  const connectWallet = async () => {
    setIsConnecting(true);
    
    try {
      // Метод 1: TronLink
      if (window.tronWeb) {
        if (!window.tronWeb.ready) {
          try {
            await window.tronWeb.request({ method: 'tron_requestAccounts' });
          } catch (err) {
            console.log('TronLink request failed:', err);
          }
        }
        const address = window.tronWeb.defaultAddress?.base58;
        if (address) {
          handleConnected(address);
          setIsConnecting(false);
          return;
        }
      }
      
      // Метод 2: TrustWallet через window.ethereum
      if (window.ethereum) {
        try {
          const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
          if (accounts && accounts[0]) {
            handleConnected(accounts[0]);
            setIsConnecting(false);
            return;
          }
        } catch (err) {
          console.log('Ethereum request failed:', err);
        }
      }
      
      // Если ничего не сработало - показываем инструкцию
      toast.error('Установите TronLink для браузера или используйте TrustWallet');
      window.open('https://www.tronlink.org/', '_blank');
      
    } catch (error) {
      console.error('Connection error:', error);
      toast.error('Ошибка подключения кошелька');
    } finally {
      setIsConnecting(false);
    }
  };

  const disconnectWallet = () => {
    handleDisconnected();
  };

  const formatAddress = (address) => {
    if (!address) return '';
    return `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;
  };

  const formatBalance = (balance) => {
    if (!balance) return '0';
    return parseFloat(balance).toFixed(2);
  };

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
            transition: 'all 0.3s ease'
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
        <div style={{
          background: 'rgba(59, 130, 246, 0.1)',
          border: '1px solid rgba(59, 130, 246, 0.2)',
          borderRadius: '40px',
          padding: '0.8rem 1.5rem',
          display: 'flex',
          alignItems: 'center',
          gap: '1rem',
          backdropFilter: 'blur(10px)'
        }}>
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
              transition: 'all 0.3s ease'
            }}
            onMouseEnter={(e) => e.target.style.background = 'rgba(239, 68, 68, 0.1)'}
            onMouseLeave={(e) => e.target.style.background = 'none'}
          >
            <i className="fas fa-sign-out-alt" />
          </button>
        </div>
      )}
    </div>
  );
}