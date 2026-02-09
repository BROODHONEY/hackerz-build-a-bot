import Groq from 'groq-sdk';
import { RetrievedChunk } from './retrieval-engine';

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export class GroqRAGChatbot {
  private client: Groq;
  private model: string;
  private conversationHistory: ChatMessage[] = [];

  constructor(model: string = 'llama-3.3-70b-versatile') {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      throw new Error('GROQ_API_KEY not found in environment variables');
    }

    this.client = new Groq({ apiKey });
    this.model = model;
    console.log(`🤖 Initialized Groq chatbot with ${model}`);
  }

  async generateAnswer(
    query: string, 
    contextChunks: RetrievedChunk[], 
    useHistory: boolean = true
  ): Promise<string> {
    // Build context from chunks
    const context = contextChunks
      .map((chunk, i) => `[Source ${i + 1}]: ${chunk.content}`)
      .join('\n\n');

    // Build messages
    const messages: ChatMessage[] = [];

    // Add system prompt
    messages.push({
      role: 'system',
      content: `You are a helpful AI assistant that answers questions based on provided context.

Rules:
- Answer based ONLY on the context provided
- If the answer isn't in the context, say "I don't have enough information to answer that"
- Be concise but complete
- Cite which source you're using when relevant (e.g., "According to Source 1...")
- If asked about previous conversation, use the chat history`
    });

    // Add conversation history if enabled
    if (useHistory && this.conversationHistory.length > 0) {
      const recentHistory = this.conversationHistory.slice(-6); // Last 3 turns
      messages.push(...recentHistory);
    }

    // Add current query with context
    const userMessage = `Context:
${context}

Question: ${query}

Answer based on the context above:`;

    messages.push({
      role: 'user',
      content: userMessage
    });

    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages,
        temperature: 0.7,
        max_tokens: 1024,
      });

      const answer = response.choices[0]?.message?.content || 'No response generated';

      // Update conversation history
      if (useHistory) {
        this.conversationHistory.push(
          { role: 'user', content: query },
          { role: 'assistant', content: answer }
        );
      }

      return answer;
    } catch (error) {
      console.error('❌ Groq API Error:', error);
      return 'Error generating response. Please check your API key and try again.';
    }
  }

  clearHistory(): void {
    this.conversationHistory = [];
    console.log('🗑️ Conversation history cleared');
  }

  getHistory(): ChatMessage[] {
    return [...this.conversationHistory];
  }
}