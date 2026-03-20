export const analyzeAddress = async (address) => {
  // Имитация задержки API
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  const riskScore = Math.floor(Math.random() * 100);
  const riskLevel = riskScore < 30 ? 'low' : riskScore < 70 ? 'medium' : 'high';
  
  // Генерация факторов риска
  const riskFactors = [
    {
      name: 'Связи с санкционными адресами',
      value: Math.random() > 0.7 ? 'Обнаружены' : 'Не обнаружены',
      risk: Math.random() > 0.7 ? 'high' : 'low',
      details: Math.random() > 0.7 ? 'Найдены связи с адресами из списка OFAC' : 'Чистый адрес'
    },
    {
      name: 'Миксеры и тумблеры',
      value: Math.random() > 0.8 ? 'Использовались' : 'Не использовались',
      risk: Math.random() > 0.8 ? 'high' : 'low',
      details: Math.random() > 0.8 ? 'Обнаружены транзакции через известные миксеры' : 'Нет связей с миксерами'
    },
    {
      name: 'Подозрительная активность',
      value: Math.random() > 0.6 ? 'Обнаружена' : 'Не обнаружена',
      risk: Math.random() > 0.6 ? 'medium' : 'low',
      details: Math.random() > 0.6 ? 'Паттерн транзакций похож на мошеннический' : 'Обычная активность'
    },
    {
      name: 'Возраст кошелька',
      value: Math.random() > 0.5 ? 'Более года' : 'Менее месяца',
      risk: Math.random() > 0.5 ? 'low' : 'medium',
      details: Math.random() > 0.5 ? 'Старый, проверенный кошелек' : 'Новый кошелек (повышенный риск)'
    }
  ];
  
  // Рекомендации
  const recommendations = {
    low: [
      { action: 'accept', text: '✅ Низкий риск. Операция безопасна.' },
      { action: 'info', text: 'Стандартная проверка пройдена' }
    ],
    medium: [
      { action: 'review', text: '⚠️ Средний риск. Требуется дополнительная проверка.' },
      { action: 'action', text: 'Проверьте источник средств' }
    ],
    high: [
      { action: 'reject', text: '❌ ВЫСОКИЙ РИСК! Операция не рекомендуется.' },
      { action: 'warning', text: 'Возможна блокировка средств на биржах' },
      { action: 'action', text: 'Требуется ручная проверка' }
    ]
  };
  
  return {
    success: true,
    address,
    riskScore,
    riskLevel,
    riskFactors,
    recommendations: recommendations[riskLevel],
    timestamp: new Date().toISOString()
  };
};

export const analyzeTransaction = async (txid) => {
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  const riskScore = Math.floor(Math.random() * 100);
  const riskLevel = riskScore < 30 ? 'low' : riskScore < 70 ? 'medium' : 'high';
  
  const recommendations = {
    low: [
      { action: 'accept', text: '✅ Транзакция безопасна' },
      { action: 'info', text: 'Средства можно принимать' }
    ],
    medium: [
      { action: 'review', text: '⚠️ Транзакция требует проверки' },
      { action: 'action', text: 'Проверьте источник средств' }
    ],
    high: [
      { action: 'reject', text: '❌ Транзакция высокого риска' },
      { action: 'warning', text: 'Не принимайте средства без ручной проверки' }
    ]
  };
  
  return {
    success: true,
    txid,
    riskScore,
    riskLevel,
    recommendations: recommendations[riskLevel],
    timestamp: new Date().toISOString(),
    transactionDetails: {
      from: 'T' + Math.random().toString(36).substring(2, 15),
      to: 'T' + Math.random().toString(36).substring(2, 15),
      amount: (Math.random() * 100).toFixed(4) + ' USDT',
      confirmations: Math.floor(Math.random() * 50) + 1
    }
  };
};