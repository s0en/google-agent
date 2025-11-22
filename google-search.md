# Enhanced Prompt: Node.js Script to Discover High-Potential SEA Websites

You are an expert Node.js developer.

I want to automatically discover **high-potential small business websites in Southeast Asia** that might need a cheap "website refresh" (e.g., USD 39.99 one-time).

Please write a **Node.js script** that does the following:

---

## 1. Use a Google-Compliant Search API
The script must use:
- **Google Custom Search JSON API**, or  
- A legitimate SERP API (SerpAPI, Zenserp, DataForSEO, etc.)

**Do NOT scrape HTML directly from google.com**.

**Note**: If using Google Custom Search JSON API, you'll need to handle pagination (10 results per page) to fetch 30 results. Most SERP APIs support fetching multiple pages in a single call.

---

## 2. Accept the Following Inputs

### Keywords Array (examples)
- "small gym"
- "fitness studio"
- "personal training gym"
- "boutique hotel"
- "guesthouse"
- "budget hotel"

**Note**: Removed "Interior Design Company" from the default keywords list. Focus is on small businesses in specific service industries.

### Target Countries Array (limited to)
- "Malaysia"
- "Singapore"
- "Thailand"

**Note**: Limited to these three countries only. Removed Vietnam, Indonesia, and Philippines to focus the search scope.

### Result Limit
- e.g., `30`  
The script must fetch **30 results per keyword per country combination**.

**Note**: If fewer than 30 results are available, capture all available results. Handle cases where the API returns fewer results gracefully.

---

## 3. Query Generation Rules

For each combination of **keyword + country**, generate search queries using the following strategy:

### Primary Query Format
Use: `"<keyword> <country> small business"`

**Important**: The query includes "small business" modifier to specifically target small businesses and filter out large corporations, chains, and franchises.

Examples:
- "small gym Malaysia small business"
- "boutique hotel Thailand small business"
- "guesthouse Singapore small business"

### Optional: City-Based Queries
To increase result diversity, you may also generate queries with major cities:
- "small gym Kuala Lumpur"
- "boutique hotel Bangkok"
- "guesthouse Ho Chi Minh City"

**City Mapping Reference** (optional enhancement):
- Malaysia: Kuala Lumpur, Penang, Johor Bahru
- Thailand: Bangkok, Chiang Mai, Phuket
- Singapore: Singapore (city-state)

**Implementation Note**: Start with country-level queries. If you want to expand results, you can add city-based queries as a secondary pass, but ensure you deduplicate URLs across all queries.

**Small Business Targeting**: The query automatically includes "small business" to help filter results to independent, local businesses rather than large chains or corporations. This improves the likelihood of finding businesses that would benefit from affordable website refresh services.

---

## 4. Fetch and Store Search Results

### Pagination Handling
- Google Custom Search API returns 10 results per page (max 100 total)
- To fetch 30 results, make 3 API calls with `start` parameter: 1, 11, 21
- Most SERP APIs support `num` parameter to request 30+ results directly
- Implement pagination logic that stops when no more results are available

### Data Capture
For each result, capture:
- `title` - The page title
- `url` - The full URL (standardize to "url" throughout)
- `snippet` - The description/snippet from search results

### Error Handling
The script must handle:
- **API rate limits**: Implement delays between requests (e.g., 100-500ms)
- **API failures**: Retry failed requests up to 3 times with exponential backoff
- **Network errors**: Log errors and continue with remaining queries
- **Partial results**: If a query fails, log the error but continue processing other queries
- **Empty results**: Handle cases where a query returns no results gracefully

### Rate Limiting
- Add a configurable delay between API calls (default: 200ms)
- For Google Custom Search: free tier allows 100 queries/day, paid tier allows more
- Implement request throttling to avoid hitting rate limits

---

## 5. Output Format

### Console Logging
Log progress to console with:
- Current keyword and country being processed
- Number of results found per query
- Any errors or warnings
- Summary statistics at the end (total queries, total results, errors)

### JSON Output File
Save to `results.json` with this structure:

```json
[
  {
    "keyword": "small gym",
    "country": "Malaysia",
    "query": "small gym Malaysia",
    "resultCount": 30,
    "results": [
      {
        "title": "...",
        "url": "...",
        "snippet": "..."
      }
    ]
  }
]
```

### Deduplication
- If the same URL appears across multiple queries (e.g., same site found via country and city queries), include it only once per keyword-country combination
- Track URLs using a Set to prevent duplicates within each keyword-country group

---

## 6. Clear Configuration Instructions

At the top of the script, clearly show:

### Configuration Section
```javascript
// ============================================
// CONFIGURATION
// ============================================
// Option 1: Using Google Custom Search JSON API
const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY; // Get from: https://console.cloud.google.com/
const GOOGLE_CSE_ID = process.env.GOOGLE_CSE_ID;   // Get from: https://programmablesearchengine.google.com/

// Option 2: Using SERP API (e.g., SerpAPI)
const SERP_API_KEY = process.env.SERP_API_KEY;     // Get from: https://serpapi.com/

// Rate limiting
const REQUEST_DELAY_MS = 200; // Delay between API calls
```

### .env File Example
```env
# Google Custom Search API
GOOGLE_API_KEY=your_api_key_here
GOOGLE_CSE_ID=your_cse_id_here

# OR use SERP API
SERP_API_KEY=your_serp_api_key_here
```

---

## 7. Helpful Comments in the Code

Include comments explaining:

### Setup Instructions
```javascript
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
```

### Code Comments
- Explain each major function's purpose
- Document API request structure
- Clarify pagination logic
- Explain error handling approach
- Note any API-specific quirks or limitations

---

## 8. After the Code, Provide Documentation

### API Setup Guide

#### Google Custom Search JSON API
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable "Custom Search API"
4. Create credentials (API Key)
5. Go to [Programmable Search Engine](https://programmablesearchengine.google.com/)
6. Create a new search engine
7. Set "Sites to search" to "Search the entire web"
8. Copy the Search Engine ID (CSE_ID)

#### Alternative: SERP APIs
- **SerpAPI**: Sign up at serpapi.com, get API key
- **Zenserp**: Sign up at zenserp.com, get API key
- **DataForSEO**: Sign up at dataforseo.com, get API key

### Quota and Cost Considerations

#### Google Custom Search JSON API
- **Free tier**: 100 queries/day
- **Paid tier**: $5 per 1,000 queries (first 100 queries/day free)
- **Rate limit**: 10 queries/second

#### SERP APIs (varies by provider)
- Typically offer free tier (limited queries/month)
- Paid plans: $50-500/month depending on volume
- Check each provider's pricing page

**Cost Estimation Example**:
- 6 keywords × 6 countries = 36 queries
- 30 results per query = 36 queries (if using pagination: 36 × 3 = 108 API calls)
- Google Custom Search: Free tier covers ~36 queries/day
- For larger scale: Consider paid tier or SERP API

### Future Extensions: Website Quality Detection

The script should be structured to easily extend with website analysis features:

1. **Outdated Sites Detection**
   - Check last modified date in HTTP headers
   - Analyze copyright year in footer
   - Detect old HTML/CSS patterns (tables for layout, inline styles)

2. **Non-Mobile-Friendly Detection**
   - Check for viewport meta tag
   - Analyze CSS media queries
   - Test responsive design patterns

3. **Missing SSL Detection**
   - Check if URL uses HTTPS
   - Flag HTTP-only sites

4. **Old HTML Structure Detection**
   - Detect HTML4 vs HTML5 doctypes
   - Check for deprecated tags
   - Analyze modern framework usage (React, Vue, etc.)

**Implementation Note**: These can be added as separate functions that fetch and analyze the HTML of discovered URLs. Use libraries like `cheerio` for HTML parsing and `axios` for fetching.

---

## 9. Example Baseline Use Case

### Starting Example
Begin with this specific case:
- **Keyword**: "small gym"
- **Location**: "Singapore" (using a SEA country from the list)

### Expected Behavior
1. Generate query: "small gym Singapore small business"
2. Fetch 30 results (with pagination if needed)
3. Store results in the specified JSON format
4. Log progress to console

### Generalization
After implementing the baseline, generalize the solution to:
- Accept arrays of keywords and countries
- Process all combinations
- Handle multiple queries per keyword-country pair (if using city expansion)
- Aggregate and deduplicate results appropriately

### Test Cases
The script should handle:
- Single keyword, single country
- Multiple keywords, single country
- Single keyword, multiple countries
- Multiple keywords, multiple countries
- Empty results scenarios
- API error scenarios

---

## 10. Additional Requirements

### Input Validation
- Validate that keywords array is not empty
- Validate that countries array is not empty
- Validate that result limit is a positive number
- Validate API credentials are provided

### Progress Tracking
- Show progress percentage: "Processing 3/36 queries..."
- Estimate time remaining based on current rate
- Display running statistics: total results found, errors encountered

### Output File Management
- Overwrite `results.json` on each run (or add timestamp option)
- Consider adding a timestamp to the output JSON
- Optionally create separate files per keyword or country

### Logging Levels
- **Info**: Normal progress updates
- **Warning**: Rate limit approaching, partial results
- **Error**: API failures, network errors
- **Success**: Query completed successfully

---

## 11. Code Quality Standards

The script should:
- Use modern ES6+ JavaScript features
- Follow Node.js best practices
- Include proper error handling throughout
- Be modular (separate functions for API calls, data processing, file I/O)
- Be well-commented and readable
- Include input validation
- Handle edge cases gracefully

---

## Summary

The final script should be:
- ✅ Production-ready with proper error handling
- ✅ Well-documented with setup instructions
- ✅ Configurable via environment variables
- ✅ Efficient with rate limiting and pagination
- ✅ User-friendly with clear console output
- ✅ Extensible for future website analysis features
