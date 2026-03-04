import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    const { prompt, systemInstruction, contents, generationConfig } = await request.json();

    const apiKey = process.env.DASHSCOPE_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'API Key not configured. Please set DASHSCOPE_API_KEY in .env.local' }, { status: 500 });
    }

    let messages = [];

    // 构建消息格式
    if (systemInstruction) {
      messages.push({
        role: 'system',
        content: systemInstruction
      });
    }

    // 处理对话历史
    if (contents && contents.length > 0) {
      contents.forEach(msg => {
        if (msg.parts && msg.parts[0] && msg.parts[0].text) {
          messages.push({
            role: msg.role === 'model' ? 'assistant' : 'user',
            content: msg.parts[0].text
          });
        }
      });
    }

    // 处理单独的prompt
    if (prompt) {
      messages.push({
        role: 'user',
        content: prompt
      });
    }

    const response = await fetch(
      'https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'qwen-plus', // 使用通义千问Plus模型
          input: {
            messages: messages
          },
          parameters: {
            result_format: 'message',
            ...(generationConfig?.responseMimeType === 'application/json' && {
              enable_json: true
            })
          }
        })
      }
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(`API request failed with status ${response.status}: ${JSON.stringify(errorData)}`);
    }

    const data = await response.json();

    // 转换为与原Gemini API兼容的格式返回
    if (data.output && data.output.choices && data.output.choices[0]) {
      const responseText = data.output.choices[0].message.content;
      return NextResponse.json({
        candidates: [{
          content: {
            parts: [{ text: responseText }]
          }
        }]
      });
    }

    throw new Error('Invalid API response format');

  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json({ error: error.message || 'An error occurred while processing your request' }, { status: 500 });
  }
}