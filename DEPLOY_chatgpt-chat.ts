// DEPLOY THIS VERSION IN SUPABASE DASHBOARD
// Function name: chatgpt-chat

import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

// CORS headers inlined (no external imports needed)
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { messages, max_tokens, model, api_key, temperature } = await req.json()

    if (!api_key) {
      return new Response(
        JSON.stringify({ error: 'ChatGPT API key not configured' }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 400 
        }
      )
    }

    // Call OpenAI ChatGPT API
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${api_key}`,
      },
      body: JSON.stringify({
        model: model || 'gpt-4o-mini',
        messages: messages,
        max_tokens: max_tokens || 3000,
        temperature: temperature || 0.7,
      }),
    })

    if (!response.ok) {
      const error = await response.json()
      console.error('ChatGPT API error:', error)
      return new Response(
        JSON.stringify({ error: error.error?.message || 'ChatGPT API request failed' }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: response.status 
        }
      )
    }

    const data = await response.json()
    const reply = data.choices[0]?.message?.content || 'No response generated'

    return new Response(
      JSON.stringify({ reply }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200 
      }
    )

  } catch (error) {
    console.error('ChatGPT function error:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500 
      }
    )
  }
})
