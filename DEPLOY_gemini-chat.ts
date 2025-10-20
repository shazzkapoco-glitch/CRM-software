// DEPLOY THIS VERSION IN SUPABASE DASHBOARD
// Function name: gemini-chat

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
        JSON.stringify({ error: 'Gemini API key not configured' }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 400 
        }
      )
    }

    // Convert messages format to Gemini format
    const geminiMessages = messages.map(msg => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }]
    }))

    // Combine consecutive messages from same role (Gemini requirement)
    const consolidatedMessages = []
    for (let i = 0; i < geminiMessages.length; i++) {
      if (i === 0 || geminiMessages[i].role !== geminiMessages[i - 1].role) {
        consolidatedMessages.push(geminiMessages[i])
      } else {
        // Merge with previous message
        consolidatedMessages[consolidatedMessages.length - 1].parts.push(
          ...geminiMessages[i].parts
        )
      }
    }

    // Call Gemini API
    const geminiModel = model || 'gemini-2.0-flash-exp'
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${api_key}`

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: consolidatedMessages,
        generationConfig: {
          maxOutputTokens: max_tokens || 3000,
          temperature: temperature || 0.7,
        },
      }),
    })

    if (!response.ok) {
      const error = await response.json()
      console.error('Gemini API error:', error)
      return new Response(
        JSON.stringify({ error: error.error?.message || 'Gemini API request failed' }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: response.status 
        }
      )
    }

    const data = await response.json()
    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || 'No response generated'

    return new Response(
      JSON.stringify({ reply }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200 
      }
    )

  } catch (error) {
    console.error('Gemini function error:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500 
      }
    )
  }
})
