"""
Groq-powered RAG Chatbot with conversation memory
"""
import os
from typing import List, Dict, Optional
from groq import Groq
from dotenv import load_dotenv

load_dotenv()


class GroqRAGChatbot:
    """
    RAG Chatbot using Groq's ultra-fast inference
    """
    
    def __init__(self, model: str = "llama-3.3-70b-versatile"):
        """
        Initialize with Groq model
        
        Recommended models:
        - llama-3.3-70b-versatile (best balance)
        - llama-4-scout (function calling)
        - qwen-3-32b (multilingual)
        """
        api_key = os.getenv("GROQ_API_KEY")
        if not api_key:
            raise ValueError("GROQ_API_KEY not found in .env file")
        
        self.client = Groq(api_key=api_key)
        self.model = model
        self.conversation_history = []
        
        print(f"🤖 Initialized Groq chatbot with {model}")
    
    def generate_answer(self, query: str, context_chunks: List, 
                       use_history: bool = True) -> str:
        """
        Generate answer using retrieved context
        """
        # Build context from chunks
        context = "\n\n".join([
            f"[Source {i+1}]: {chunk.content}"
            for i, chunk in enumerate(context_chunks)
        ])
        
        # Build messages
        messages = []
        
        # Add system prompt
        messages.append({
            "role": "system",
            "content": """You are a helpful AI assistant that answers questions based on provided context.

Rules:
- Answer based ONLY on the context provided
- If the answer isn't in the context, say "I don't have enough information to answer that"
- Be concise but complete
- Cite which source you're using when relevant (e.g., "According to Source 1...")
- If asked about previous conversation, use the chat history
"""
        })
        
        # Add conversation history if enabled
        if use_history and self.conversation_history:
            for msg in self.conversation_history[-6:]:  # Last 3 turns
                messages.append(msg)
        
        # Add current query with context
        user_message = f"""Context:
{context}

Question: {query}

Answer based on the context above:"""
        
        messages.append({
            "role": "user",
            "content": user_message
        })
        
        # Generate response
        response = self.client.chat.completions.create(
            model=self.model,
            messages=messages,
            temperature=0.7,
            max_tokens=1024,
        )
        
        answer = response.choices[0].message.content
        
        # Update conversation history
        if use_history:
            self.conversation_history.append({
                "role": "user",
                "content": query
            })
            self.conversation_history.append({
                "role": "assistant",
                "content": answer
            })
        
        return answer
    
    def clear_history(self):
        """Clear conversation history"""
        self.conversation_history = []
        print("🗑️ Conversation history cleared")


# Test it
if __name__ == "__main__":
    # Make sure you have GROQ_API_KEY in .env
    chatbot = GroqRAGChatbot()
    
    # Mock retrieved chunks
    from dataclasses import dataclass
    
    @dataclass
    class MockChunk:
        content: str
    
    chunks = [
        MockChunk("RAG stands for Retrieval-Augmented Generation"),
        MockChunk("It combines retrieval and language model generation")
    ]
    
    answer = chatbot.generate_answer("What is RAG?", chunks)
    print(f"Answer: {answer}")