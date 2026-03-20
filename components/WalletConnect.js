import { useState, useEffect } from 'react';
import { Web3Modal } from '@web3modal/standalone';
import { ethers } from 'ethers';

// Ваш Project ID с WalletConnect Cloud
const projectId = '7a01fc0d75597c9ec6bb51608ad91767';

const web3Modal = new Web3Modal({
  projectId,
  walletConnectVersion: 2,
  standaloneChains: ['eip155:1'], // Ethereum Mainnet
});

export default function WalletConnect({ onConnect, onDisconnect }) {
  const [address, setAddress] = useState(null);
  const [balance, setBalance] = useState(null);

  useEffect(() => {
    const checkConnection = async () => {
      if (web3Modal.cachedProvider) {
        const provider = await web3Modal.connect();
        const ethersProvider = new ethers.providers.Web3Provider(provider);
        const signer = ethersProvider.getSigner();
        const addr = await signer.getAddress();
        setAddress(addr);
        onConnect?.(addr);
        const bal = await ethersProvider.getBalance(addr);
        setBalance(ethers.utils.formatEther(bal));
      }
    };
    checkConnection();
  }, []);

  const connect = async () => {
    try {
      const provider = await web3Modal.connect();
      const ethersProvider = new ethers.providers.Web3Provider(provider);
      const signer = ethersProvider.getSigner();
      const addr = await signer.getAddress();
      setAddress(addr);
      onConnect?.(addr);
      const bal = await ethersProvider.getBalance(addr);
      setBalance(ethers.utils.formatEther(bal));
    } catch (err) {
      console.error('Connection error', err);
    }
  };

  const disconnect = () => {
    web3Modal.clearCachedProvider();
    setAddress(null);
    setBalance(null);
    onDisconnect?.();
  };

  const formatAddress = (addr) => `${addr.slice(0,6)}...${addr.slice(-4)}`;

  return (
    <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '2rem' }}>
      {!address ? (
        <button
          onClick={connect}
          style={{
            background: 'linear-gradient(135deg, #3b82f6, #60a5fa)',
            color: 'white',
            border: 'none',
            borderRadius: '40px',
            padding: '1rem 2rem',
            fontSize: '1rem',
            fontWeight: '600',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.8rem',
          }}
        >
          <i className="fas fa-wallet" />
          Подключить кошелёк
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
          }}
        >
          <i className="fas fa-check-circle" style={{ color: '#10b981' }} />
          <div style={{ textAlign: 'right' }}>
            <div style={{ color: '#60a5fa', fontFamily: 'monospace' }}>
              {formatAddress(address)}
            </div>
            {balance && (
              <div style={{ fontSize: '0.75rem', color: '#a0b3d9' }}>
                {parseFloat(balance).toFixed(4)} ETH
              </div>
            )}
          </div>
          <button
            onClick={disconnect}
            style={{
              background: 'none',
              border: 'none',
              color: '#ef4444',
              cursor: 'pointer',
            }}
          >
            <i className="fas fa-sign-out-alt" />
          </button>
        </div>
      )}
    </div>
  );
}
