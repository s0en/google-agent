# Micro Merchant Targeting Guide

## Overview

This guide explains how to configure the script to target **micro merchants** - very small, local businesses that either:
1. Don't have a website at all
2. Have a very basic/outdated website

## Important Limitation

⚠️ **Businesses without websites cannot be found via Google search** because they don't appear in search results.

The script can only find businesses that:
- Have a website (even if basic/outdated)
- Have a Facebook page or social media presence that appears in search
- Are listed in online directories

## Configuration

### 1. Set Target Mode

In your `.env` file, add:

```env
TARGET_MODE=micro_merchant
```

Or modify `index.js` directly:

```javascript
const TARGET_MODE = 'micro_merchant'; // or 'small_business'
```

### 2. Default Keywords for Micro Merchants

The script includes these keywords optimized for finding micro merchants:

```javascript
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
```

### 3. Query Format

When `TARGET_MODE=micro_merchant`, queries are formatted as:
```
"<keyword> <country> local micro business"
```

Example: `"local shop Malaysia local micro business"`

## Finding Businesses Without Websites

Since businesses without websites won't appear in Google search results, consider these alternative approaches:

### 1. Local Business Directories
- Google My Business listings
- Local chamber of commerce directories
- City/town business registries
- Industry-specific directories

### 2. Social Media Discovery
- Search Facebook for business pages
- Instagram business accounts
- WhatsApp Business listings
- Local community groups

### 3. Physical Location Discovery
- Street-level mapping (Google Street View)
- Local market directories
- Shopping mall directories
- Food court/hawker center listings

### 4. Hybrid Approach
1. Use this script to find businesses with basic websites
2. Manually research areas with high micro merchant density
3. Cross-reference with local directories
4. Use social media search APIs

## Identifying Basic Websites

Once you find businesses with websites, you can identify which ones need a refresh by looking for:

### Red Flags (Basic/Outdated Websites):
- ❌ No mobile responsiveness
- ❌ Old HTML structure (tables for layout)
- ❌ No SSL certificate (HTTP instead of HTTPS)
- ❌ Outdated copyright year (e.g., 2015, 2018)
- ❌ Basic HTML with no modern framework
- ❌ Broken links or images
- ❌ No contact form or outdated contact info
- ❌ Poor design/UI from early 2000s

### Example Analysis Script

You can extend the script to analyze websites:

```javascript
async function analyzeWebsite(url) {
  try {
    const response = await axios.get(url);
    const html = response.data;
    
    // Check for basic indicators
    const hasViewport = html.includes('viewport');
    const hasHTTPS = url.startsWith('https://');
    const hasModernFramework = html.includes('react') || html.includes('vue');
    const hasTableLayout = html.match(/<table[^>]*>/g)?.length > 2;
    
    return {
      url,
      isBasic: !hasViewport || !hasHTTPS || hasTableLayout || !hasModernFramework,
      needsRefresh: true
    };
  } catch (error) {
    return { url, error: error.message };
  }
}
```

## Recommended Strategy

1. **Run the script** with `TARGET_MODE=micro_merchant`
2. **Analyze results** to identify basic websites
3. **Filter results** by website quality indicators
4. **Prioritize** businesses with:
   - Basic websites (high potential for refresh)
   - Local presence (easier to contact)
   - Service-based businesses (more likely to need online presence)

## Cost Considerations

Micro merchant mode uses **12 keywords** (vs 6 for small businesses), so:
- More API calls required
- May need paid tier for full runs
- Consider reducing keywords or result limit for free tier

## Next Steps

1. Run the script with micro merchant mode
2. Review results for basic website indicators
3. Consider adding website analysis features (see Future Extensions in README)
4. Explore alternative discovery methods for businesses without websites

