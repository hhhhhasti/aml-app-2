import { useState, useEffect } from 'react';
import { WalletConnectModal } from '@walletconnect/modal';

const projectId = '7a01fc0d75597c9ec6bb51608ad91767'; // замените на ваш

export default function WalletConnect({ onConnect, onDisconnect }) {
  const [address, setAddress] = useState(null);

  useEffect(() => {
    const modal = new WalletConnectModal({
      projectId,
      chains: ['eip155:1'], // для Ethereum (TrustWallet подходит)
    });

    modal.subscribeProvider((provider) => {
      if (provider?.accounts?.[0]) {
        const addr = provider.accounts[0];
        setAddress(addr);
        onConnect?.(addr);
      }
    });

    return () => modal.disconnect();
  }, []);

  const connect = async () => {
    const modal = new WalletConnectModal({ projectId });
    await modal.openModal();
  };

  const disconnect = () => {
    setAddress(null);
    onDisconnect?.();
  };

  const short = (addr) => addr ? `${addr.slice(0,6)}...${addr.slice(-4)}` : '';

  return (
    <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '20px' }}>
      {!address ? (
        <button onClick={connect} style={{
          background: '#3b82f6',
          border: 'none',
          borderRadius: '40px',
          padding: '10px 20px',
          color: 'white',
          fontWeight: 'bold',
          cursor: 'pointer',
        }}>
          Подключить TrustWallet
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
