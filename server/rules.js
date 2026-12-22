// Money and day rules, kept apart from the web code so they can be tested alone.
export const DEFAULTS = {
  business_name: 'Rent a Car', business_phone: '', business_address: '', grace_hours: '2', require_cnic: 'true', require_licence: 'true', branding: 'true', language: 'ur', service_warn_km: '500',
  terms_en: 'The customer is responsible for the vehicle, traffic fines and tolls until it is returned.\nThe vehicle must not be given to anyone else, used for illegal work or taken outside the agreed area without permission.\nDamage or loss caused by the customer is paid by the customer.\nLate return is charged at the agreed rate.\nThe vehicle is returned with the same fuel level.',
  terms_ur: 'واپسی تک گاڑی، چالان اور ٹول ٹیکس کی ذمہ داری گاہک کی ہے۔\nگاڑی کسی اور کو دینا، غیر قانونی کام میں استعمال کرنا یا اجازت کے بغیر طے شدہ علاقے سے باہر لے جانا منع ہے۔\nگاہک کی وجہ سے ہونے والا نقصان گاہک ادا کرے گا۔\nدیر سے واپسی پر طے شدہ ریٹ کے مطابق رقم لی جائے گی۔\nگاڑی اتنے ہی فیول کے ساتھ واپس کی جائے گی جتنا لیتے وقت تھا۔' };
// A rental day is 24 hours. Going over by no more than the grace hours is not a new day.
export const rentalDays = (start, end, grace) => Math.max(1, Math.ceil(((new Date(end) - new Date(start)) / 36e5 - grace) / 24));
// The customer always gets the cheapest mix: 6 days never cost more than a week.
export function rentFor(days, { daily_rate: d, weekly_rate: w, monthly_rate: m }) {
  const week = w || d * 7, upto = n => { const r = Math.floor(n / 7) * week + Math.min((n % 7) * d, week); return m ? Math.min(r, m) : r; };
  return m ? Math.floor(days / 30) * m + upto(days % 30) : upto(days);
}
export const bill = b => { const total = b.rent + b.driver_total + b.charges - b.discount, paid = b.pay_in - b.pay_out + b.dep_use; return { total, paid, due: total - paid, deposit: b.dep_in - b.dep_out - b.dep_use }; };
