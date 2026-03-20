import { useState, useEffect } from 'react';
import Head from 'next/head';
import toast from 'react-hot-toast';
import WalletConnect from '@/components/WalletConnect';
import PaymentModal from '@/components/PaymentModal';
import RiskReport from '@/components/RiskReport';
import { analyzeAddress, analyzeTransaction } from '@/utils/riskAnalysis';

export default function Home() {
  const [walletAddress, setWalletAddress] = useState(null);
  const [inputValue, setInputValue] = useState('');
  const [checkType, setCheckType] = useState('address');
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [riskReport, setRiskReport] = useState(null);
  const [pendingCheck, setPendingCheck] = useState(null);
  const [verifiedCount, setVerifiedCount] = useState(12847);

  useEffect(() => {
    const interval = setInterval(() => {
      setVerifiedCount(prev => prev + Math.floor(Math.random() * 3) + 1);
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleConnect = (address) => {
    setWalletAddress(address);
    toast.success('Кошелек подключен');
  };

  const handleDisconnect = () => {
    setWalletAddress(null);
    setRiskReport(null);
    toast.success('Кошелек отключен');
  };

  const handleCheck = () => {
  if (!inputValue.trim()) {
    toast.error('Введите адрес или TXID для проверки');
    return;
  }

  if (!walletAddress) {
    toast.error('Сначала подключите кошелек');
    return;
  }

  // Базовая валидация формата
  if (checkType === 'address') {
    const isValidTron = inputValue.trim().startsWith('T') && inputValue.trim().length === 34;
    const isValidEth = inputValue.trim().startsWith('0x') && inputValue.trim().length === 42;
    
    if (!isValidTron && !isValidEth) {
      toast.error('Неверный формат адреса. Адрес должен начинаться с T (TRC-20) или 0x (ERC-20/BSC)');
      return;
    }
  }

  if (checkType === 'transaction' && inputValue.trim().length < 64) {
    toast.error('Неверный формат TXID. Хэш транзакции должен содержать 64 символа');
    return;
  }

  setPendingCheck({
    type: checkType,
    data: inputValue.trim()
  });
  setIsPaymentModalOpen(true);
};
  const handlePaymentSuccess = async (txId) => {
  setIsPaymentModalOpen(false);
  setIsChecking(true);

  try {
    toast.loading('Проверка платежа...', { id: 'payment' });
    
    // Сначала проверяем платеж
    const verifyRes = await fetch('/api/verify-payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        txId, 
        userAddress: walletAddress 
      })
    });
    
    const verifyData = await verifyRes.json();
    
    if (!verifyData.success) {
      throw new Error(verifyData.error || 'Платеж не подтвержден');
    }
    
    toast.success('Платеж подтвержден!', { id: 'payment' });
    toast.loading('Выполняется AML анализ...', { id: 'analysis' });

    // Затем выполняем AML проверку
    const amlRes = await fetch('/api/aml-check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: pendingCheck.type,
        data: pendingCheck.data
      })
    });
    
    const amlData = await amlRes.json();

    if (amlData.success) {
      setRiskReport(amlData);
      toast.success('AML проверка успешно выполнена', { id: 'analysis' });
      setVerifiedCount(prev => prev + 1);
      
      // Сохраняем в историю
      const history = JSON.parse(localStorage.getItem('aml_history') || '[]');
      history.unshift({
        type: pendingCheck.type,
        data: pendingCheck.data,
        result: amlData,
        paymentTx: txId,
        timestamp: new Date().toISOString()
      });
      if (history.length > 50) history.pop();
      localStorage.setItem('aml_history', JSON.stringify(history));
    } else {
      throw new Error(amlData.error || 'Ошибка анализа');
    }

  } catch (error) {
    console.error('Check error:', error);
    toast.error('Ошибка: ' + error.message, { id: 'analysis' });
  } finally {
    setIsChecking(false);
    setPendingCheck(null);
  }
};

  return (
    <>
      <Head>
        <title>AML Checker Pro • Безопасная проверка</title>
        <meta name="description" content="Профессиональная AML проверка адресов и транзакций" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <div className="container">
        <WalletConnect onConnect={handleConnect} onDisconnect={handleDisconnect} />

        <div className="subtitle">
          <i className="fas fa-shield-halved"></i>
          AML Checker Pro
        </div>
        <h1>Профессиональная AML проверка<br />для безопасных криптоплатежей</h1>

        <div className="unified-block">
          <div className="unified-search">
            <div className="search-label">
              <i className="fas fa-magnifying-glass"></i>
              Проверка адреса или транзакции
            </div>
            
            <div style={{ 
              display: 'flex', 
              gap: '2rem', 
              marginBottom: '1.5rem',
              padding: '1rem',
              background: 'rgba(59, 130, 246, 0.1)',
              borderRadius: '40px'
            }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                <input 
                  type="radio" 
                  value="address" 
                  checked={checkType === 'address'} 
                  onChange={(e) => setCheckType(e.target.value)}
                  style={{ accentColor: '#3b82f6' }}
                />
                <span style={{ color: checkType === 'address' ? '#60a5fa' : '#fff' }}>
                  Адрес кошелька
                </span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                <input 
                  type="radio" 
                  value="transaction" 
                  checked={checkType === 'transaction'} 
                  onChange={(e) => setCheckType(e.target.value)}
                  style={{ accentColor: '#3b82f6' }}
                />
                <span style={{ color: checkType === 'transaction' ? '#60a5fa' : '#fff' }}>
                  Транзакция (TXID)
                </span>
              </label>
            </div>

            <div className="search-box">
              <input 
                type="text" 
                placeholder={checkType === 'address' 
                  ? "Введите адрес кошелька (T... или 0x...)" 
                  : "Введите TXID транзакции"
                }
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
              />
              <button 
                className="btn" 
                onClick={handleCheck}
                disabled={isChecking || !walletAddress}
              >
                <i className="fas fa-shield"></i>
                {isChecking ? 'Анализ...' : `Проверить (1,29 USDT)`}
              </button>
            </div>
          </div>

          <div className="unified-features">
            <div className="unified-card">
              <div className="feature-icon"><i className="fas fa-brain"></i></div>
              <h3>AI Risk Score</h3>
              <p>Оценка риска на основе машинного обучения</p>
            </div>
            <div className="unified-card">
              <div className="feature-icon"><i className="fas fa-bolt"></i></div>
              <h3>Real-time проверка</h3>
              <p>Мгновенная проверка через ведущих провайдеров</p>
            </div>
            <div className="unified-card">
              <div className="feature-icon"><i className="fas fa-file-lines"></i></div>
              <h3>Детальные отчеты</h3>
              <p>Полный анализ с факторами риска</p>
            </div>
          </div>
        </div>

        {riskReport && <RiskReport report={riskReport} type={checkType} />}

        <div className="guide-section">
          <div className="guide-title">
            <i className="fas fa-compass"></i>
            Как выбрать AML решение
          </div>
          
          <div className="guide-content">
            <div className="guide-block">
              <h3><i className="fas fa-arrow-right"></i> Для планируемых операций</h3>
              <ul className="guide-list">
                <li><strong>Проверка адреса получателя</strong> — перед переводом или депозитом</li>
                <li><strong>Проверка перед переводом</strong> — быстрый сценарий «ввёл адрес → получил риск»</li>
              </ul>
            </div>
            
            <div className="guide-block">
              <h3><i className="fas fa-clock"></i> Для уже отправленных средств</h3>
              <ul className="guide-list">
                <li><strong>Проверка транзакции (TXID)</strong> — после отправки</li>
                <li><strong>Проверка кошелька</strong> — для оценки контрагента</li>
              </ul>
            </div>
            
            <div className="guide-block centered-block">
              <h3><i className="fas fa-list-check"></i> Короткая памятка</h3>
              <ul className="guide-list">
                <li><i className="fas fa-check-circle" style={{color: '#60a5fa'}} /> <strong>Адрес</strong> — до перевода</li>
                <li><i className="fas fa-check-circle" style={{color: '#60a5fa'}} /> <strong>Кошелек</strong> — для контрагента</li>
                <li><i className="fas fa-check-circle" style={{color: '#60a5fa'}} /> <strong>TXID</strong> — после отправки</li>
              </ul>
            </div>
            
            <div className="guide-note">
              <i className="fas fa-exclamation-triangle" style={{ color: '#60a5fa' }} />
              <strong>Почему это важно:</strong> Биржи используют AML-скрининг. При повышенном риске — задержки и manual review.
            </div>
          </div>
        </div>

        <div className="how-it-works">
          <div className="works-title">
            <i className="fas fa-cogs"></i>
            Как работает AML проверка
          </div>
          
          <div className="works-description">
            Вы выбираете тип проверки, оплачиваете 1 USDT и получаете профессиональный AML отчет.
          </div>
          
          <div className="steps-grid">
            <div className="step-card">
              <div className="step-number">1</div>
              <div className="step-icon"><i className="fas fa-wallet"></i></div>
              <h3>Шаг 1. Подключите кошелек</h3>
              <p>Подключите TrustWallet с TronLink для оплаты</p>
            </div>
            
            <div className="step-card">
              <div className="step-number">2</div>
              <div className="step-icon"><i className="fas fa-search"></i></div>
              <h3>Шаг 2. Введите данные</h3>
              <p>Введите адрес кошелька или TXID для проверки</p>
            </div>
            
            <div className="step-card">
              <div className="step-number">3</div>
              <div className="step-icon"><i className="fas fa-coins"></i></div>
              <h3>Шаг 3. Оплатите 1 USDT</h3>
              <p>Оплатите проверку через TronLink (только 1 USDT)</p>
            </div>
            
            <div className="step-card">
              <div className="step-number">4</div>
              <div className="step-icon"><i className="fas fa-chart-pie"></i></div>
              <h3>Шаг 4. Получите отчет</h3>
              <p>Мгновенный AML отчет с факторами риска</p>
            </div>
          </div>
        </div>

        <div className="stats-container">
          <div className="stat-card">
            <div className="stat-icon"><i className="fas fa-check-double"></i></div>
            <span className="stat-number">{verifiedCount.toLocaleString()}</span>
            <span className="stat-label">Verified Today</span>
            <span className="stat-desc">адресов проверено за 24ч</span>
          </div>
          <div className="stat-card">
            <div className="stat-icon"><i className="fas fa-link"></i></div>
            <span className="stat-number">12</span>
            <span className="stat-label">Blockchains</span>
            <span className="stat-desc">поддерживаемых сетей</span>
          </div>
          <div className="stat-card">
            <div className="stat-icon"><i className="fas fa-building"></i></div>
            <span className="stat-number">98%</span>
            <span className="stat-label">Accuracy</span>
            <span className="stat-desc">точность обнаружения</span>
          </div>
        </div>

        <footer>
          <div>
            <i className="fas fa-microchip"></i>
            AML Checker Pro • Официальный сервис
          </div>
          <div className="footer-links">
            <span><i className="fas fa-file-contract"></i> Условия использования</span>
            <span><i className="fas fa-lock"></i> Политика конфиденциальности</span>
            <span><i className="fas fa-envelope"></i> compliance@amlchecker.pro</span>
          </div>
        </footer>
      </div>

      <PaymentModal 
  isOpen={isPaymentModalOpen}
  onClose={() => {
    setIsPaymentModalOpen(false);
    setPendingCheck(null);
  }}
  onSuccess={handlePaymentSuccess}
  walletAddress={walletAddress}  // Убедитесь, что эта строка есть!
	/>
    </>
  );
}
