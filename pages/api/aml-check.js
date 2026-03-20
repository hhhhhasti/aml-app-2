export default async function handler(req, res) {
  // Разрешаем CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { type, data } = req.body;

  if (!type || !data) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    // Демо-анализ
    const riskScore = Math.floor(Math.random() * 100);
    const riskLevel = riskScore < 30 ? 'low' : riskScore < 70 ? 'medium' : 'high';
    
    const result = {
      success: true,
      type,
      address: type === 'address' ? data : null,
      txid: type === 'transaction' ? data : null,
      riskScore,
      riskLevel,
      timestamp: new Date().toISOString(),
      recommendations: getRecommendations(riskLevel)
    };

    return res.status(200).json(result);
    
  } catch (error) {
    console.error('AML check error:', error);
    return res.status(500).json({ 
      success: false,
      error: 'Failed to perform AML check',
      details: error.message 
    });
  }
}

function getRecommendations(riskLevel) {
  const recs = {
    low: [
      { action: 'accept', text: '✅ Низкий риск. Операция безопасна.' }
    ],
    medium: [
      { action: 'review', text: '⚠️ Средний риск. Требуется дополнительная проверка.' }
    ],
    high: [
      { action: 'reject', text: '❌ ВЫСОКИЙ РИСК! Операция не рекомендуется.' }
    ]
  };
  return recs[riskLevel] || recs.low;
}