import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });
dotenv.config({ path: path.resolve(__dirname, '..', '..', '.env') });

export const config = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  publicUrl: process.env.PUBLIC_URL || process.env.CLIENT_URL || 'http://localhost:5173',
  jwtSecret: process.env.JWT_SECRET || 'shivam-bakery-dev-jwt-secret-change-in-production',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'shivam-bakery-dev-refresh-secret-change-in-production',

  supabaseUrl: (process.env.SUPABASE_URL || '').trim(),
  supabaseAnonKey: (process.env.SUPABASE_ANON_KEY || '').trim(),
  supabaseServiceRoleKey: (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim(),
  supabaseBucket: (process.env.SUPABASE_STORAGE_BUCKET || 'shivam-bakery-media').trim(),

  razorpayKeyId: (process.env.RAZORPAY_KEY_ID || '').trim(),
  razorpayKeySecret: (process.env.RAZORPAY_KEY_SECRET || '').trim(),

  bakery: {
    name: 'SHIVAM BAKERY',
    upiId: process.env.BAKERY_UPI_ID || 'shivambakery@okaxis',
    upiName: process.env.BAKERY_UPI_NAME || 'SHIVAM BAKERY',
    phone: process.env.BAKERY_PHONE || '+91 98765 43210',
    whatsappNumber: (process.env.BAKERY_WHATSAPP_NUMBER || '919876543210').replace(/\D/g, ''),
    email: process.env.BAKERY_EMAIL || 'hello@shivambakery.in',
    address: process.env.BAKERY_ADDRESS || "42 Baker's Street, Jubilee Hills Road, Hyderabad, Telangana 500033",
    lat: Number(process.env.BAKERY_LAT || 17.4326),
    lng: Number(process.env.BAKERY_LNG || 78.4071),
    hours: '6:00 AM – 10:30 PM (Open Daily)',
  },

  googleMapsApiKey: (process.env.GOOGLE_MAPS_API_KEY || '').trim(),

  whatsapp: {
    apiUrl: (process.env.WHATSAPP_API_URL || 'https://graph.facebook.com/v21.0').trim(),
    phoneNumberId: (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim(),
    accessToken: (process.env.WHATSAPP_ACCESS_TOKEN || '').trim(),
  },

  smtp: {
    host: (process.env.SMTP_HOST || '').trim(),
    port: Number(process.env.SMTP_PORT || 587),
    user: (process.env.SMTP_USER || '').trim(),
    pass: (process.env.SMTP_PASS || '').trim(),
    from: process.env.SMTP_FROM || 'SHIVAM BAKERY <no-reply@shivambakery.in>',
  },

  uploadsDir: path.resolve(__dirname, '..', 'uploads'),
  dataDir: path.resolve(__dirname, '..', 'data'),
  clientDistDir: path.resolve(__dirname, '..', '..', 'client', 'dist'),
};

export const integrations = {
  supabase: Boolean(config.supabaseUrl && config.supabaseServiceRoleKey),
  razorpay: Boolean(config.razorpayKeyId && config.razorpayKeySecret),
  googleMaps: Boolean(config.googleMapsApiKey),
  whatsappCloudApi: Boolean(config.whatsapp.phoneNumberId && config.whatsapp.accessToken),
  smtp: Boolean(config.smtp.host && config.smtp.user && config.smtp.pass),
};
