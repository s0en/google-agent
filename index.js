/**
 * SETUP INSTRUCTIONS:
 * 
 * 1. Initialize project:
 *    npm init -y
 * 
 * 2. Install dependencies:
 *    npm install axios dotenv
 * 
 * 3. Create .env file in project root:
 *    GOOGLE_API_KEY=your_key
 *    GOOGLE_CSE_ID=your_cse_id
 * 
 * 4. Run the script:
 *    node index.js
 */

require('dotenv').config();
const axios = require('axios');
const fs = require('fs').promises;
const path = require('path');

// ============================================
// CONFIGURATION
// ============================================
// Option 1: Using Google Custom Search JSON API
const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY; // Get from: https://console.cloud.google.com/
const GOOGLE_CSE_ID = process.env.GOOGLE_CSE_ID;   // Get from: https://programmablesearchengine.google.com/

// Option 2: Using SERP API (e.g., SerpAPI) - Future implementation
// const SERP_API_KEY = process.env.SERP_API_KEY;     // Get from: https://serpapi.com/

// Rate limiting
const REQUEST_DELAY_MS = parseInt(process.env.REQUEST_DELAY_MS) || 200; // Delay between API calls

// Default search parameters
const DEFAULT_RESULT_LIMIT = 30;
const RESULTS_PER_PAGE = 10; // Google Custom Search returns 10 results per page
const MAX_RETRIES = 3;
const RETRY_DELAY_BASE = 1000; // Base delay for exponential backoff (ms)

// ============================================
// INPUT CONFIGURATION
// ============================================
// TARGET MODE: Choose between "small_business" or "micro_merchant"
// - small_business: Targets established small businesses
// - micro_merchant: Targets micro merchants (very small, local businesses, often with basic/no websites)
const TARGET_MODE = process.env.TARGET_MODE || 'micro_merchant'; // Change to 'small_business' for previous mode

// Keywords optimized for micro merchants (local shops, street vendors, small services)
// These are more likely to have basic websites or no websites
const KEYWORDS_MICRO_MERCHANT = [
  "local shop",
  "small shop",
  "family business",
  "street vendor",
  "hawker stall",
  "small cafe",
  "local restaurant",
  "corner shop",
  "mom and pop shop",
  "small bakery",
  "local tailor",
  "small repair shop"
];

// Keywords for small businesses (more established)
const KEYWORDS_SMALL_BUSINESS = [
  "small gym",
  "fitness studio",
  "personal training gym",
  "boutique hotel",
  "guesthouse",
  "budget hotel"
];

// Select keywords based on target mode
const KEYWORDS = TARGET_MODE === 'micro_merchant' ? KEYWORDS_MICRO_MERCHANT : KEYWORDS_SMALL_BUSINESS;

// Limited to Malaysia, Singapore, and Thailand only
const COUNTRIES = [
  "Malaysia",
  "Singapore",
  "Thailand"
];

const RESULT_LIMIT = DEFAULT_RESULT_LIMIT;

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Sleep/delay function for rate limiting
 * @param {number} ms - Milliseconds to delay
 */
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Validate input configuration
 * @returns {Object} Validation result with isValid flag and error message
 */
function validateInputs() {
  // Check if .env file exists
  const envPath = path.join(__dirname, '.env');
  const fs = require('fs');
  if (!fs.existsSync(envPath)) {
    return {
      isValid: false,
      error: `.env file not found at ${envPath}. Please create it from .env.example and add your API credentials.`
    };
  }

  // Check for API key
  if (!GOOGLE_API_KEY || GOOGLE_API_KEY.trim() === '' || GOOGLE_API_KEY === 'your_api_key_here') {
    return {
      isValid: false,
      error: 'GOOGLE_API_KEY is missing or not set. Please set it in your .env file.\n' +
             'Get your API key from: https://console.cloud.google.com/'
    };
  }

  // Check for CSE ID
  if (!GOOGLE_CSE_ID || GOOGLE_CSE_ID.trim() === '' || GOOGLE_CSE_ID === 'your_cse_id_here') {
    return {
      isValid: false,
      error: 'GOOGLE_CSE_ID is missing or not set. Please set it in your .env file.\n' +
             'Get your CSE ID from: https://programmablesearchengine.google.com/'
    };
  }

  // Validate API key format (basic check)
  if (GOOGLE_API_KEY.length < 20) {
    return {
      isValid: false,
      error: 'GOOGLE_API_KEY appears to be invalid (too short). Please check your .env file.'
    };
  }

  if (!Array.isArray(KEYWORDS) || KEYWORDS.length === 0) {
    return {
      isValid: false,
      error: 'KEYWORDS array must not be empty.'
    };
  }

  if (!Array.isArray(COUNTRIES) || COUNTRIES.length === 0) {
    return {
      isValid: false,
      error: 'COUNTRIES array must not be empty.'
    };
  }

  if (typeof RESULT_LIMIT !== 'number' || RESULT_LIMIT <= 0) {
    return {
      isValid: false,
      error: 'RESULT_LIMIT must be a positive number.'
    };
  }

  return { isValid: true };
}

/**
 * Generate search query from keyword and country
 * Enhanced to target micro merchants or small businesses based on TARGET_MODE
 * @param {string} keyword - Search keyword
 * @param {string} country - Target country
 * @returns {string} Formatted search query
 */
function generateQuery(keyword, country) {
  if (TARGET_MODE === 'micro_merchant') {
    // For micro merchants: Use terms that target very small, local businesses
    // Note: Businesses without websites won't appear in search results,
    // but we can find those with basic/outdated websites
    return `${keyword} ${country} local micro business`;
  } else {
    // For small businesses: Use standard small business modifier
    return `${keyword} ${country} small business`;
  }
}

/**
 * Make API request with retry logic and exponential backoff
 * @param {string} query - Search query
 * @param {number} start - Starting index for pagination (1-based)
 * @param {number} retryCount - Current retry attempt
 * @returns {Promise<Object>} API response data
 */
async function searchWithRetry(query, start = 1, retryCount = 0) {
  try {
    const url = 'https://www.googleapis.com/customsearch/v1';
    const params = {
      key: GOOGLE_API_KEY,
      cx: GOOGLE_CSE_ID,
      q: query,
      start: start,
      num: RESULTS_PER_PAGE
    };

    const response = await axios.get(url, { params });
    return response.data;
  } catch (error) {
    // Handle rate limiting and API errors
    if (error.response) {
      const status = error.response.status;
      const statusText = error.response.statusText;
      const errorMessage = error.response.data?.error?.message || 'Unknown error';
      const errorDetails = error.response.data?.error?.errors || [];

      // API key errors (400 Bad Request)
      if (status === 400 && (errorMessage.includes('API key') || errorMessage.includes('invalid'))) {
        throw new Error(
          `Invalid API Key (400): ${errorMessage}\n` +
          `Please verify:\n` +
          `1. Your GOOGLE_API_KEY in .env is correct\n` +
          `2. The API key has Custom Search API enabled\n` +
          `3. The API key is not restricted or has correct restrictions\n` +
          `Get help: https://console.cloud.google.com/apis/credentials`
        );
      }

      // CSE ID errors
      if (status === 400 && (errorMessage.includes('cx') || errorMessage.includes('Custom Search Engine'))) {
        throw new Error(
          `Invalid CSE ID (400): ${errorMessage}\n` +
          `Please verify:\n` +
          `1. Your GOOGLE_CSE_ID in .env is correct\n` +
          `2. The Custom Search Engine is set to search the entire web\n` +
          `Get help: https://programmablesearchengine.google.com/`
        );
      }

      // Rate limit or quota exceeded
      if (status === 429 || status === 403) {
        if (retryCount < MAX_RETRIES) {
          const delay = RETRY_DELAY_BASE * Math.pow(2, retryCount);
          console.warn(`⚠️  Rate limit hit. Retrying in ${delay}ms... (Attempt ${retryCount + 1}/${MAX_RETRIES})`);
          await sleep(delay);
          return searchWithRetry(query, start, retryCount + 1);
        } else {
          throw new Error(`Rate limit exceeded after ${MAX_RETRIES} retries. Status: ${status} ${statusText}\n${errorMessage}`);
        }
      }

      // Other API errors
      throw new Error(`API Error: ${status} ${statusText} - ${errorMessage}`);
    }

    // Network errors
    if (error.request) {
      if (retryCount < MAX_RETRIES) {
        const delay = RETRY_DELAY_BASE * Math.pow(2, retryCount);
        console.warn(`⚠️  Network error. Retrying in ${delay}ms... (Attempt ${retryCount + 1}/${MAX_RETRIES})`);
        await sleep(delay);
        return searchWithRetry(query, start, retryCount + 1);
      } else {
        throw new Error(`Network error after ${MAX_RETRIES} retries: ${error.message}`);
      }
    }

    throw error;
  }
}

/**
 * Fetch search results with pagination
 * @param {string} query - Search query
 * @param {number} limit - Maximum number of results to fetch
 * @returns {Promise<Array>} Array of search results
 */
async function fetchSearchResults(query, limit = RESULT_LIMIT) {
  const results = [];
  const seenUrls = new Set(); // Deduplication within this query
  const totalPages = Math.ceil(limit / RESULTS_PER_PAGE);

  try {
    for (let page = 0; page < totalPages; page++) {
      const start = page * RESULTS_PER_PAGE + 1;

      // Rate limiting between requests
      if (page > 0) {
        await sleep(REQUEST_DELAY_MS);
      }

      const data = await searchWithRetry(query, start);

      // Check if we have results
      if (!data.items || data.items.length === 0) {
        // No more results available
        break;
      }

      // Process results
      for (const item of data.items) {
        const url = item.link;
        
        // Deduplicate URLs
        if (!seenUrls.has(url)) {
          seenUrls.add(url);
          results.push({
            title: item.title || 'No title',
            url: url,
            snippet: item.snippet || item.htmlSnippet || 'No snippet available'
          });

          // Stop if we've reached the limit
          if (results.length >= limit) {
            break;
          }
        }
      }

      // Check if we've reached the limit or no more pages
      if (results.length >= limit) {
        break;
      }

      // Check if there are more results available
      const totalResults = parseInt(data.searchInformation?.totalResults || '0');
      if (start + RESULTS_PER_PAGE > totalResults) {
        break;
      }
    }

    return results;
  } catch (error) {
    console.error(`❌ Error fetching results for query "${query}": ${error.message}`);
    // Return partial results if available
    return results;
  }
}

/**
 * Process a single keyword-country combination
 * @param {string} keyword - Search keyword
 * @param {string} country - Target country
 * @param {number} currentIndex - Current query index (for progress tracking)
 * @param {number} totalQueries - Total number of queries
 * @returns {Promise<Object>} Result object with keyword, country, query, and results
 */
async function processKeywordCountry(keyword, country, currentIndex, totalQueries) {
  const query = generateQuery(keyword, country);
  const progress = ((currentIndex / totalQueries) * 100).toFixed(1);
  
  console.log(`\n[${currentIndex}/${totalQueries}] (${progress}%) Processing: "${query}"`);

  try {
    const results = await fetchSearchResults(query, RESULT_LIMIT);
    
    console.log(`✅ Found ${results.length} result(s) for "${query}"`);

    return {
      keyword: keyword,
      country: country,
      query: query,
      resultCount: results.length,
      results: results
    };
  } catch (error) {
    console.error(`❌ Failed to process "${query}": ${error.message}`);
    // Return empty result object on failure
    return {
      keyword: keyword,
      country: country,
      query: query,
      resultCount: 0,
      results: []
    };
  }
}

/**
 * Save results to JSON file
 * @param {Array} allResults - Array of all result objects
 */
async function saveResults(allResults) {
  const outputPath = path.join(__dirname, 'results.json');
  const outputData = {
    timestamp: new Date().toISOString(),
    totalQueries: allResults.length,
    totalResults: allResults.reduce((sum, item) => sum + item.resultCount, 0),
    data: allResults
  };

  try {
    await fs.writeFile(outputPath, JSON.stringify(outputData, null, 2), 'utf8');
    console.log(`\n💾 Results saved to ${outputPath}`);
  } catch (error) {
    console.error(`❌ Error saving results: ${error.message}`);
    throw error;
  }
}

/**
 * Calculate and display summary statistics
 * @param {Array} allResults - Array of all result objects
 * @param {number} startTime - Start time in milliseconds
 */
function displaySummary(allResults, startTime) {
  const endTime = Date.now();
  const duration = ((endTime - startTime) / 1000).toFixed(2);
  
  const totalQueries = allResults.length;
  const successfulQueries = allResults.filter(r => r.resultCount > 0).length;
  const failedQueries = totalQueries - successfulQueries;
  const totalResults = allResults.reduce((sum, item) => sum + item.resultCount, 0);
  const avgResultsPerQuery = totalQueries > 0 ? (totalResults / totalQueries).toFixed(1) : 0;

  console.log('\n' + '='.repeat(60));
  console.log('📊 SUMMARY STATISTICS');
  console.log('='.repeat(60));
  console.log(`Total Queries:        ${totalQueries}`);
  console.log(`Successful:           ${successfulQueries}`);
  console.log(`Failed:               ${failedQueries}`);
  console.log(`Total Results:        ${totalResults}`);
  console.log(`Avg Results/Query:    ${avgResultsPerQuery}`);
  console.log(`Execution Time:       ${duration}s`);
  console.log('='.repeat(60));
}

/**
 * Main execution function
 */
async function main() {
  console.log('🚀 Starting SEA Website Discovery Script');
  console.log('='.repeat(60));

  // Validate inputs
  const validation = validateInputs();
  if (!validation.isValid) {
    console.error(`❌ Validation Error: ${validation.error}`);
    process.exit(1);
  }

  console.log(`📋 Configuration:`);
  console.log(`   Target Mode: ${TARGET_MODE} (${TARGET_MODE === 'micro_merchant' ? 'Micro Merchants' : 'Small Businesses'})`);
  console.log(`   Keywords: ${KEYWORDS.length} (${KEYWORDS.slice(0, 3).join(', ')}${KEYWORDS.length > 3 ? '...' : ''})`);
  console.log(`   Countries: ${COUNTRIES.length} (${COUNTRIES.join(', ')})`);
  console.log(`   Result Limit: ${RESULT_LIMIT} per query`);
  console.log(`   Request Delay: ${REQUEST_DELAY_MS}ms`);
  
  // Diagnostic information (masked for security)
  const apiKeyPreview = GOOGLE_API_KEY ? `${GOOGLE_API_KEY.substring(0, 10)}...${GOOGLE_API_KEY.substring(GOOGLE_API_KEY.length - 4)}` : 'NOT SET';
  const cseIdPreview = GOOGLE_CSE_ID ? `${GOOGLE_CSE_ID.substring(0, 10)}...${GOOGLE_CSE_ID.substring(GOOGLE_CSE_ID.length - 4)}` : 'NOT SET';
  console.log(`   API Key: ${apiKeyPreview}`);
  console.log(`   CSE ID: ${cseIdPreview}`);
  console.log('='.repeat(60));

  const startTime = Date.now();
  const allResults = [];

  // Generate all keyword-country combinations
  const queries = [];
  for (const keyword of KEYWORDS) {
    for (const country of COUNTRIES) {
      queries.push({ keyword, country });
    }
  }

  const totalQueries = queries.length;
  console.log(`\n📊 Total queries to process: ${totalQueries}\n`);

  // Process each query
  for (let i = 0; i < queries.length; i++) {
    const { keyword, country } = queries[i];
    const result = await processKeywordCountry(keyword, country, i + 1, totalQueries);
    allResults.push(result);

    // Rate limiting between different queries
    if (i < queries.length - 1) {
      await sleep(REQUEST_DELAY_MS);
    }
  }

  // Save results
  try {
    await saveResults(allResults);
  } catch (error) {
    console.error(`❌ Failed to save results: ${error.message}`);
    process.exit(1);
  }

  // Display summary
  displaySummary(allResults, startTime);

  console.log('\n✅ Script completed successfully!');
}

// Run the script
if (require.main === module) {
  main().catch(error => {
    console.error(`\n❌ Fatal error: ${error.message}`);
    console.error(error.stack);
    process.exit(1);
  });
}

module.exports = {
  generateQuery,
  fetchSearchResults,
  processKeywordCountry,
  validateInputs
};

