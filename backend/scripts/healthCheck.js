require('dotenv').config({ path: './.env' });
const mongoose = require('mongoose');
const https = require('https');

async function httpGet(url, options = {}) {
  return new Promise((resolve) => {
    const req = https.get(url, { timeout: 8000, ...options }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ status: res.statusCode, data }));
    });
    req.on('error', (e) => resolve({ status: 0, error: e.message }));
    req.on('timeout', () => { req.destroy(); resolve({ status: 0, error: 'TIMEOUT' }); });
  });
}

async function check() {
  console.log('=== TruthGuard Health Check ===\n');

  // 1. ENV vars
  const keys = {
    MONGODB_URI: process.env.MONGODB_URI,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    GOOGLE_FACT_CHECK_API_KEY: process.env.GOOGLE_FACT_CHECK_API_KEY,
    NEWS_API_KEY: process.env.NEWS_API_KEY,
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
    TOGETHER_API_KEY: process.env.TOGETHER_API_KEY,
    GROQ_API_KEY: process.env.GROQ_API_KEY,
    JWT_SECRET: process.env.JWT_SECRET,
    BREVO_SMTP_USER: process.env.BREVO_SMTP_USER,
  };

  console.log('--- Environment Variables ---');
  for (const [key, val] of Object.entries(keys)) {
    const status = val ? '✅ SET' : '❌ MISSING';
    const preview = val ? val.slice(0, 14) + '...' : 'N/A';
    console.log(`  ${status}  ${key}  (${preview})`);
  }

  // 2. MongoDB
  console.log('\n--- MongoDB Atlas ---');
  try {
    await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
    console.log('  ✅ MongoDB Atlas: CONNECTED');
    await mongoose.disconnect();
  } catch (e) {
    console.log('  ❌ MongoDB Atlas: FAILED -', e.message.slice(0, 80));
  }

  // 3. Supabase REST ping
  console.log('\n--- Supabase ---');
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const supaUrl = process.env.SUPABASE_URL.replace('https://', '');
    const res = await httpGet(`https://${supaUrl}/rest/v1/`, {
      headers: {
        'apikey': process.env.SUPABASE_SERVICE_ROLE_KEY,
        'Authorization': `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`
      }
    });
    if (res.status === 200 || res.status === 400) {
      console.log('  ✅ Supabase REST: REACHABLE (status:', res.status, ')');
    } else {
      console.log('  ❌ Supabase REST: status', res.status, res.error || '');
    }
  } else {
    console.log('  ⚠️  Supabase: credentials not set');
  }

  // 4. Google Fact Check API
  console.log('\n--- Google Fact Check API ---');
  if (process.env.GOOGLE_FACT_CHECK_API_KEY) {
    const res = await httpGet(
      `https://factchecktools.googleapis.com/v1alpha1/claims:search?query=covid&key=${process.env.GOOGLE_FACT_CHECK_API_KEY}`
    );
    if (res.status === 200) {
      console.log('  ✅ Google Fact Check API: WORKING');
    } else if (res.status === 400) {
      console.log('  ✅ Google Fact Check API: VALID KEY (400 is normal for empty query)');
    } else {
      console.log('  ❌ Google Fact Check API: status', res.status, '- Key may be invalid or expired');
    }
  } else {
    console.log('  ⚠️  Google Fact Check API: key not set');
  }

  // 5. NewsAPI
  console.log('\n--- NewsAPI ---');
  if (process.env.NEWS_API_KEY) {
    const res = await httpGet(
      `https://newsapi.org/v2/everything?q=news&pageSize=1&apiKey=${process.env.NEWS_API_KEY}`
    );
    if (res.status === 200) {
      console.log('  ✅ NewsAPI: WORKING');
    } else if (res.status === 426) {
      console.log('  ⚠️  NewsAPI: Key valid but requires PAID plan for production requests (dev only works on localhost)');
    } else if (res.status === 401) {
      console.log('  ❌ NewsAPI: 401 Unauthorized - Key is INVALID or EXPIRED');
    } else {
      console.log('  ❌ NewsAPI: status', res.status);
    }
  } else {
    console.log('  ⚠️  NewsAPI: key not set');
  }

  // 6. Cloudinary ping
  console.log('\n--- Cloudinary ---');
  if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET) {
    const auth = Buffer.from(`${process.env.CLOUDINARY_API_KEY}:${process.env.CLOUDINARY_API_SECRET}`).toString('base64');
    const res = await httpGet(
      `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/usage`,
      { headers: { Authorization: `Basic ${auth}` } }
    );
    if (res.status === 200) {
      try {
        const data = JSON.parse(res.data);
        const used = data.storage?.usage || 0;
        const limit = data.storage?.limit || 0;
        console.log(`  ✅ Cloudinary: CONNECTED (Storage: ${Math.round(used/1024/1024)}MB / ${Math.round(limit/1024/1024)}MB)`);
      } catch {
        console.log('  ✅ Cloudinary: CONNECTED');
      }
    } else if (res.status === 401) {
      console.log('  ❌ Cloudinary: 401 - Invalid API credentials');
    } else {
      console.log('  ❌ Cloudinary: status', res.status, res.error || '');
    }
  } else {
    console.log('  ⚠️  Cloudinary: credentials not set');
  }

  console.log('\n=== Health Check Complete ===');
  process.exit(0);
}

check().catch(e => { console.error(e); process.exit(1); });
