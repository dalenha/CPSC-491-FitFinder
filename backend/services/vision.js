// Student: Dalen Ha
// Class: CPSC 491-12, Spring 2026
// File: vision.js
const fs = require('fs');
const path = require('path');

// Analyze a clothing image using OpenAI Vision API
async function analyzeClothingImage(imagePath) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return null;
  }

  try {
    // Read image and encode as base64
    const fullPath = path.isAbsolute(imagePath) ? imagePath : path.join(__dirname, '..', imagePath);
    const imageBuffer = fs.readFileSync(fullPath);
    const base64 = imageBuffer.toString('base64');
    const ext = path.extname(fullPath).slice(1).toLowerCase();
    const mime = ext === 'jpg' ? 'jpeg' : ext;

    const prompt = `Analyze this clothing item and return ONLY a JSON object with these exact fields (no markdown, no explanation):
{
  "name": "short descriptive name like 'Black Leather Jacket'",
  "category": "one of: top, bottom, outerwear, shoes, accessory, dress",
  "sub_category": "specific type like 't-shirt', 'jeans', 'sneakers'",
  "color": "primary color name",
  "color_hex": "approximate hex code like #1a1a1a",
  "pattern": "one of: solid, striped, plaid, floral, graphic, other",
  "season": "one of: spring, summer, fall, winter, all",
  "formality": "one of: casual, business-casual, formal",
  "tags": ["array", "of", "style", "tags"]
}`;

    // Send image to OpenAI Vision API
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              {
                type: 'image_url',
                image_url: { url: `data:image/${mime};base64,${base64}` },
              },
            ],
          },
        ],
        max_tokens: 400,
      }),
    });

    if (!response.ok) {
      console.error('Vision API error:', await response.text());
      return null;
    }

    // Parse and return the JSON response
    const data = await response.json();
    const text = data.choices?.[0]?.message?.content || '';
    const cleaned = text.replace(/```json|```/g, '').trim();
    return JSON.parse(cleaned);
  } catch (err) {
    console.error('Vision analysis failed:', err.message);
    return null;
  }
}

module.exports = { analyzeClothingImage };
