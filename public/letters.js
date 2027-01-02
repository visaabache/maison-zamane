// The message to the customer at each step of an order. The dashboard shows it ready for WhatsApp; worker/mail.js sends it by email.
// shop: currency, deposit, bank
const named = i => i.year && !i.name.includes(i.year) ? `${i.name} ${i.year}` : i.name;
export const split = (o, shop) => { const rate = o.rate || shop.deposit, deposit = Math.round(o.total * rate / 100); return { rate, deposit, rest: o.total - deposit }; };
export const price = (n, shop, lang) => new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-GB').format(n || 0) + '\u00a0' + shop.currency;
export const message = (o, status, shop) => {
  const lang = o.lang === 'fr' ? 'fr' : 'en', p = split(o, shop), money = n => price(n, shop, lang), list = o.items.map(named).join(', '), bank = String(shop.bank || '').trim();
  return lang === 'fr' ? {
    new: `Bonjour ${o.name}, merci pour votre commande ${o.ref}. ${list} : disponible. Le prix est de ${money(o.total)}, livraison incluse.\n\nPour réserver, merci de régler l’acompte de ${p.rate} % par virement : ${money(p.deposit)}. Vous payez le reste, ${money(p.rest)}, à la livraison. L’acompte n’est pas remboursé si vous annulez, sauf si la loi vous donne ce droit.\n\n${bank ? `Nos coordonnées bancaires :\n${bank}\n\nRéférence : ${o.ref}` : 'Je vous envoie nos coordonnées bancaires ici.'}${o.address ? '' : '\n\nMerci de nous envoyer aussi votre adresse de livraison complète.'}`,
    waiting: `Bonjour ${o.name}, ${list} : réservé pour vous. Nous attendons votre acompte de ${money(p.deposit)} pour la commande ${o.ref}. Merci de nous envoyer une photo du virement.${bank ? `\n\nNos coordonnées bancaires :\n${bank}` : ''}`,
    confirmed: `Bonjour ${o.name}, nous avons bien reçu votre acompte de ${money(p.deposit)} pour la commande ${o.ref}. Nous préparons votre montre et vous écrirons à son départ. Vous paierez le reste, ${money(p.rest)}, à la livraison.`,
    shipped: `Bonjour ${o.name}, votre commande ${o.ref} est en route. Merci de prévoir ${money(p.rest)} pour la livraison.`,
    done: `Bonjour ${o.name}, nous espérons que votre montre vous plaît. Pour toute question, écrivez-nous ici.`,
    cancelled: `Bonjour ${o.name}, votre commande ${o.ref} est annulée. Écrivez-nous ici si vous avez une question.`,
  }[status] : {
    new: `Hello ${o.name}, thank you for your order ${o.ref}. ${list} is available. The price is ${money(o.total)}, delivery included.\n\nTo reserve it, please pay the ${p.rate}% deposit by bank transfer: ${money(p.deposit)}. You pay the rest, ${money(p.rest)}, on delivery. The deposit is not refunded if you cancel, unless the law gives you that right.\n\n${bank ? `Our bank details:\n${bank}\n\nReference: ${o.ref}` : 'I will send you our bank details here.'}${o.address ? '' : '\n\nPlease also send us your full delivery address.'}`,
    waiting: `Hello ${o.name}, ${list} is reserved for you. We are waiting for your deposit of ${money(p.deposit)} for order ${o.ref}. Please send us a picture of the transfer.${bank ? `\n\nOur bank details:\n${bank}` : ''}`,
    confirmed: `Hello ${o.name}, we have received your deposit of ${money(p.deposit)} for order ${o.ref}. We are preparing your watch and will write to you when it leaves. You will pay the rest, ${money(p.rest)}, on delivery.`,
    shipped: `Hello ${o.name}, your order ${o.ref} is on its way. Please have ${money(p.rest)} ready for the delivery.`,
    done: `Hello ${o.name}, we hope you enjoy your watch. If you have a question about it, write to us here.`,
    cancelled: `Hello ${o.name}, your order ${o.ref} is cancelled. Write to us here if you have a question.`,
  }[status];
};
