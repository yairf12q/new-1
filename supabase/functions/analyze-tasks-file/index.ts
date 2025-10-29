import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { fileContent, fileType, fileName } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    console.log('Analyzing file with AI...', { fileType, fileName });

    const systemPrompt = `אתה עוזר מקצועי לניתוח קבצי משימות. תפקידך לנתח את תוכן הקובץ בצורה מדויקת ולחלץ רק מידע שקיים בקובץ.

חוקים קריטיים:
1. חלץ רק מידע שקיים בפועל בקובץ - אל תמציא או תשער
2. אם שדה חסר בקובץ - השאר אותו ריק או השתמש בערך ברירת מחדל פשוט
3. אל תוסיף משימות שלא מופיעות בקובץ
4. זהה קטגוריות רק לפי התוכן הקיים (עמודות, כותרות, קבוצות)

מידע לחילוץ:
- שם המשימה (name) - חובה
- תיאור (description) - אופציונלי
- עדיפות (priority: low, medium, high) - אם לא צוין, השתמש ב-medium
- קטגוריה (category_name) - זהה לפי הקשר או הגדר "general"
- שעות משוערות (estimated_hours) - רק אם צוין
- האם נדרשת (is_required) - אם לא צוין, השתמש ב-true`;

    const userPrompt = `נתח את הקובץ הבא (${fileName}) וחלץ קטגוריות ומשימות בדיוק לפי התוכן:

${fileContent}

זכור: חלץ רק מידע שקיים בפועל בקובץ. אל תמציא משימות או פרטים שלא כתובים שם.`;

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        tools: [
          {
            type: 'function',
            function: {
              name: 'extract_tasks',
              description: 'חלץ קטגוריות ומשימות מהקובץ',
              parameters: {
                type: 'object',
                properties: {
                  categories: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        name: { type: 'string', description: 'שם הקטגוריה באנגלית עם מקפים במקום רווחים' },
                        display_name: { type: 'string', description: 'שם הקטגוריה להצגה' },
                        color: { type: 'string', description: 'צבע בפורמט hex' }
                      },
                      required: ['name', 'display_name', 'color']
                    }
                  },
                  tasks: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        name: { type: 'string' },
                        description: { type: 'string' },
                        priority: { type: 'string', enum: ['low', 'medium', 'high'] },
                        category_name: { type: 'string', description: 'שם הקטגוריה המתאימה' },
                        estimated_hours: { type: 'number' },
                        is_required: { type: 'boolean' }
                      },
                      required: ['name', 'priority', 'category_name']
                    }
                  }
                },
                required: ['categories', 'tasks']
              }
            }
          }
        ],
        tool_choice: { type: 'function', function: { name: 'extract_tasks' } }
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI gateway error:', response.status, errorText);
      return new Response(
        JSON.stringify({ error: `AI gateway error: ${response.status}` }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const data = await response.json();
    console.log('AI Response:', JSON.stringify(data, null, 2));

    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall) {
      throw new Error('No tool call in AI response');
    }

    const result = JSON.parse(toolCall.function.arguments);
    console.log('Extracted data:', result);

    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in analyze-tasks-file function:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
