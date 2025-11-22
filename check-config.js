/**
 * Configuration Diagnostic Script
 * Run this to check if your .env file is set up correctly
 */

require('dotenv').config();
const path = require('path');
const fs = require('fs');

console.log('🔍 Checking Configuration...\n');
console.log('='.repeat(60));

// Check if .env file exists
const envPath = path.join(__dirname, '.env');
const envExists = fs.existsSync(envPath);
console.log(`📄 .env file: ${envExists ? '✅ Found' : '❌ Not found'}`);
if (!envExists) {
  console.log(`   Expected location: ${envPath}`);
  console.log(`   💡 Create it by copying .env.example: cp .env.example .env\n`);
  process.exit(1);
}

// Check API Key
const apiKey = process.env.GOOGLE_API_KEY;
console.log(`\n🔑 GOOGLE_API_KEY:`);
if (!apiKey) {
  console.log('   ❌ NOT SET');
  console.log('   💡 Add it to your .env file: GOOGLE_API_KEY=your_key_here');
} else if (apiKey === 'your_api_key_here' || apiKey.trim() === '') {
  console.log('   ❌ Still set to placeholder value');
  console.log('   💡 Replace "your_api_key_here" with your actual API key');
} else {
  const preview = `${apiKey.substring(0, 10)}...${apiKey.substring(apiKey.length - 4)}`;
  console.log(`   ✅ Set (${preview})`);
  console.log(`   Length: ${apiKey.length} characters`);
  if (apiKey.length < 20) {
    console.log('   ⚠️  Warning: API key seems too short');
  }
}

// Check CSE ID
const cseId = process.env.GOOGLE_CSE_ID;
console.log(`\n🔍 GOOGLE_CSE_ID:`);
if (!cseId) {
  console.log('   ❌ NOT SET');
  console.log('   💡 Add it to your .env file: GOOGLE_CSE_ID=your_cse_id_here');
} else if (cseId === 'your_cse_id_here' || cseId.trim() === '') {
  console.log('   ❌ Still set to placeholder value');
  console.log('   💡 Replace "your_cse_id_here" with your actual CSE ID');
} else {
  const preview = `${cseId.substring(0, 10)}...${cseId.substring(cseId.length - 4)}`;
  console.log(`   ✅ Set (${preview})`);
  console.log(`   Length: ${cseId.length} characters`);
}

// Check optional settings
const delay = process.env.REQUEST_DELAY_MS;
console.log(`\n⏱️  REQUEST_DELAY_MS:`);
if (delay) {
  console.log(`   ✅ Set to ${delay}ms`);
} else {
  console.log('   ℹ️  Using default: 200ms');
}

console.log('\n' + '='.repeat(60));

// Summary
if (apiKey && apiKey !== 'your_api_key_here' && cseId && cseId !== 'your_cse_id_here') {
  console.log('✅ Configuration looks good!');
  console.log('\n💡 Next steps:');
  console.log('   1. Verify your API key has Custom Search API enabled');
  console.log('   2. Verify your CSE ID is set to search the entire web');
  console.log('   3. Run: node index.js');
} else {
  console.log('❌ Configuration incomplete');
  console.log('\n💡 Fix the issues above and run this script again');
  process.exit(1);
}

