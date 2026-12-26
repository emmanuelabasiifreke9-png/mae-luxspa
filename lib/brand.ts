export const BRAND_NAME = "Royal Xtasy Spa";
export const SPA_ADDRESS = "Block B4, Flat 107, Victoria Island, Lagos, Nigeria";
export const CONTACT_NUMBERS = ["07030824149", "08118111442"] as const;
export const CALL_NUMBER = CONTACT_NUMBERS[0];
export const WHATSAPP_NUMBER = `234${CALL_NUMBER.slice(1)}`;
export const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}`;
