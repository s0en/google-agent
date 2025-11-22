# SEA Website Discovery Script

A Node.js script to automatically discover high-potential small business websites in Southeast Asia that might need a website refresh service.

## Features

- ✅ Google Custom Search JSON API integration
- ✅ Pagination support (fetches up to 30 results per query)
- ✅ Rate limiting and retry logic with exponential backoff
- ✅ Progress tracking and detailed logging
- ✅ Error handling for API failures and network issues
- ✅ URL deduplication
- ✅ JSON output with timestamp and statistics
- ✅ Input validation

## Prerequisites

- Node.js 14.0.0 or higher
- npm (Node Package Manager)
- Google Custom Search API credentials (see setup below)

## Quick Start

### 1. Initialize Project

```bash
npm init -y
```

### 2. Install Dependencies

```bash
npm install axios dotenv
```

### 3. Set Up Environment Variables

Copy the example environment file:

```bash
cp .env.example .env
```

Edit `.env` and add your API credentials:

```env
GOOGLE_API_KEY=your_api_key_here
GOOGLE_CSE_ID=your_cse_id_here
REQUEST_DELAY_MS=200
```

### 4. Run the Script

```bash
node index.js
```

Or use npm:

```bash
npm start
```

## Google Custom Search API Setup

### Step 1: Get Google API Key

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Navigate to **APIs & Services** > **Library**
4. Search for "Custom Search API"
5. Click **Enable**
6. Go to **APIs & Services** > **Credentials**
7. Click **Create Credentials** > **API Key**
8. Copy your API key

### Step 2: Create Custom Search Engine

1. Go to [Programmable Search Engine](https://programmablesearchengine.google.com/)
2. Click **Add** to create a new search engine
3. In **Sites to search**, enter: `*` (asterisk to search the entire web)
4. Click **Create**
5. Click **Control Panel** for your search engine
6. Under **Basics**, find your **Search engine ID** (CSE_ID)
7. Copy the Search engine ID

### Step 3: Configure API Key Restrictions (Recommended)

1. Go back to [Google Cloud Console](https://console.cloud.google.com/)
2. Navigate to **APIs & Services** > **Credentials**
3. Click on your API key
4. Under **API restrictions**, select **Restrict key**
5. Choose **Custom Search API** from the list
6. Click **Save**

## Configuration

### Target Mode: Micro Merchants vs Small Businesses

The script supports two targeting modes:

#### 1. Micro Merchants (Default)
Targets very small, local businesses (micro merchants) who often have:
- No website at all (won't appear in search results)
- Very basic/outdated websites
- Simple Facebook pages or social media only

**Set in `.env` file:**
```env
TARGET_MODE=micro_merchant
```

**Keywords used:**
- local shop, small shop, family business
- street vendor, hawker stall
- small cafe, local restaurant
- corner shop, mom and pop shop
- small bakery, local tailor, small repair shop

**Query format:** `"<keyword> <country> local micro business"`

#### 2. Small Businesses
Targets more established small businesses with existing websites.

**Set in `.env` file:**
```env
TARGET_MODE=small_business
```

**Keywords used:**
- small gym, fitness studio, personal training gym
- boutique hotel, guesthouse, budget hotel

**Query format:** `"<keyword> <country> small business"`

### Modify Search Keywords and Countries

Edit the arrays in `index.js`:

```javascript
// For micro merchants
const KEYWORDS_MICRO_MERCHANT = [
  "local shop",
  "small shop",
  "family business",
  // Add your keywords here
];

// For small businesses
const KEYWORDS_SMALL_BUSINESS = [
  "small gym",
  "fitness studio",
  // Add your keywords here
];

const COUNTRIES = [
  "Malaysia",
  "Singapore",
  "Thailand"
  // Limited to these three countries
];
```

**Important Note**: 
- Businesses **without websites** cannot be found via Google search (they don't appear in results)
- The script finds businesses with **basic or outdated websites** that need refresh
- For businesses without websites, you'll need alternative discovery methods (local directories, social media, etc.)

### Adjust Result Limit

Change the `RESULT_LIMIT` constant in `index.js`:

```javascript
const RESULT_LIMIT = 30; // Change this value
```

### Adjust Rate Limiting

Modify the delay in `.env`:

```env
REQUEST_DELAY_MS=200  # Milliseconds between API calls
```

## Output

The script generates a `results.json` file with the following structure:

```json
{
  "timestamp": "2024-01-15T10:30:00.000Z",
  "totalQueries": 36,
  "totalResults": 1080,
  "data": [
    {
      "keyword": "small gym",
      "country": "Singapore",
      "query": "small gym Singapore small business",
      "resultCount": 30,
      "results": [
        {
          "title": "Example Website Title",
          "url": "https://example.com",
          "snippet": "Website description snippet..."
        }
      ]
    }
  ]
}
```

## Quota and Cost Considerations

### Google Custom Search JSON API

- **Free Tier**: 100 queries per day
- **Paid Tier**: $5 per 1,000 queries (first 100 queries/day remain free)
- **Rate Limit**: 10 queries per second

### Cost Estimation

**For Micro Merchants mode:**
- 12 keywords × 3 countries = 36 queries
- 30 results per query = 3 API calls per query (pagination)
- Total: 36 × 3 = 108 API calls

**For Small Businesses mode:**
- 6 keywords × 3 countries = 18 queries
- 30 results per query = 3 API calls per query (pagination)
- Total: 18 × 3 = 54 API calls

**Free tier** covers approximately 36 queries/day (single page). For full pagination:
- Micro Merchants: Requires paid tier or spread across multiple days
- Small Businesses: Requires paid tier or spread across multiple days

### Tips to Stay Within Free Tier

1. Reduce the number of keywords or countries
2. Reduce `RESULT_LIMIT` to 10 (no pagination needed)
3. Run the script once per day
4. Use the paid tier for larger scale operations

## Error Handling

The script includes robust error handling:

- **Rate Limits**: Automatically retries with exponential backoff (up to 3 attempts)
- **Network Errors**: Retries failed requests automatically
- **API Failures**: Logs errors and continues with remaining queries
- **Partial Results**: Saves available results even if some queries fail

## Future Extensions

The script is structured to easily extend with website analysis features:

### 1. Outdated Sites Detection
- Check last modified date in HTTP headers
- Analyze copyright year in footer
- Detect old HTML/CSS patterns (tables for layout, inline styles)

### 2. Non-Mobile-Friendly Detection
- Check for viewport meta tag
- Analyze CSS media queries
- Test responsive design patterns

### 3. Missing SSL Detection
- Check if URL uses HTTPS
- Flag HTTP-only sites

### 4. Old HTML Structure Detection
- Detect HTML4 vs HTML5 doctypes
- Check for deprecated tags
- Analyze modern framework usage (React, Vue, etc.)

### Implementation Example

To add website analysis, you would:

1. Install additional dependencies:
   ```bash
   npm install cheerio
   ```

2. Add analysis functions to `index.js`:
   ```javascript
   async function analyzeWebsite(url) {
     // Fetch and analyze HTML
     // Return analysis results
   }
   ```

3. Call analysis function for each discovered URL

## Troubleshooting

### "Missing API credentials" Error

- Ensure `.env` file exists in the project root
- Verify `GOOGLE_API_KEY` and `GOOGLE_CSE_ID` are set correctly
- Check for typos in variable names

### "Rate limit exceeded" Error

- Increase `REQUEST_DELAY_MS` in `.env` (e.g., 500ms or 1000ms)
- Reduce the number of keywords or countries
- Wait 24 hours for quota reset (free tier)

### "API Error: 403" Error

- Verify your API key is correct
- Check that Custom Search API is enabled in Google Cloud Console
- Ensure API key restrictions allow Custom Search API
- Verify your CSE_ID is correct

### No Results Returned

- Check that your search engine is configured to search the entire web (`*`)
- Verify your queries are generating correctly
- Some queries may legitimately return no results

## License

MIT

## Contributing

Feel free to submit issues and enhancement requests!

