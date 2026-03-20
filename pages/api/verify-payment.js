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

  const { txId } = req.body;

  if (!txId) {
    return res.status(400).json({ error: 'Transaction ID required' });
  }

  try {
    // Проверяем транзакцию через TronGrid API
    const response = await fetch(`https://api.trongrid.io/v1/transactions/${txId}`);
    const data = await response.json();
    
    if (data && data.data && data.data[0]) {
      const tx = data.data[0];
      const isSuccess = tx.ret && tx.ret[0] && tx.ret[0].contractRet === 'SUCCESS';
      
      return res.status(200).json({
        success: isSuccess,
        txId,
        status: isSuccess ? 'SUCCESS' : 'PENDING',
        data: tx
      });
    }
    
    return res.status(200).json({
      success: false,
      txId,
      status: 'PENDING',
      message: 'Transaction not confirmed yet'
    });
    
  } catch (error) {
    console.error('API error:', error);
    return res.status(200).json({
      success: false,
      txId,
      status: 'ERROR',
      error: error.message
    });
  }
}