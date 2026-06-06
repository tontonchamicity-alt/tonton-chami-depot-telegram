export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const data = req.body;
    
    const orderNumber = data.name || 'N/A';
    const clientName = data.partner_id?.[1] || 'Client inconnu';
    const deliveryAddress = data.partner_shipping_id?.[1] || 'Adresse non spécifiée';
    const orderDate = data.date_order || 'Date inconnue';
    
    let articlesList = '';
    if (data.order_line && Array.isArray(data.order_line)) {
      data.order_line.forEach(line => {
        const productName = line[2]?.name || 'Produit inconnu';
        const quantity = line[2]?.quantity || 0;
        articlesList += `• ${productName} x${quantity}\n`;
      });
    } else {
      articlesList = '• Aucun article détecté';
    }
    
    let totalAmount = 0;
    if (data.order_line && Array.isArray(data.order_line)) {
      data.order_line.forEach(line => {
        if (line[2]?.price_subtotal) {
          totalAmount += line[2].price_subtotal;
        }
      });
    }
    
    const message = `🆕 NOUVELLE COMMANDE

Commande: #${orderNumber}
Client: ${clientName}
Date: ${orderDate}

Articles:
${articlesList}
Montant: €${totalAmount.toFixed(2)}
Adresse: ${deliveryAddress}`;

    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    
    if (!botToken || !chatId) {
      return res.status(500).json({ error: 'Configuration manquante' });
    }
    
    const telegramUrl = `https://api.telegram.org/bot${botToken}/sendMessage`;
    
    const telegramResponse = await fetch(telegramUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: 'HTML'
      })
    });
    
    if (!telegramResponse.ok) {
      const error = await telegramResponse.json();
      return res.status(500).json({ error: 'Erreur Telegram', details: error });
    }
    
    res.status(200).json({ 
      success: true, 
      message: 'Notification envoyée à Telegram',
      order: orderNumber 
    });
    
  } catch (error) {
    console.error('Erreur:', error);
    res.status(500).json({ 
      error: 'Erreur serveur', 
      details: error.message 
    });
  }
}
