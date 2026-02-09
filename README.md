# Next.js RAG System

A modern, web-based Retrieval-Augmented Generation (RAG) system built with Next.js, featuring hybrid search capabilities and Groq-powered LLM inference.

## Features

🧠 **Hybrid Retrieval**: Combines dense embeddings and sparse keyword search (BM25) for optimal results
⚡ **Groq Integration**: Ultra-fast LLM inference using Groq's infrastructure  
📄 **Multi-format Support**: PDF, DOCX, TXT, and Markdown files
🔍 **Smart Chunking**: Context-aware document processing with overlap
💬 **Conversation Memory**: Maintains chat history for contextual responses
📊 **Real-time Stats**: Live monitoring of knowledge base status

## Architecture

This Next.js application recreates the Python RAG system with the following components:

### Backend (API Routes)
- `/api/chat` - Main chat endpoint with document loading
- `/api/embeddings` - Sentence transformer embeddings generation
- `/api/process-pdf` - PDF text extraction
- `/api/process-docx` - DOCX text extraction

### Core Libraries
- **Document Processing**: PDF parsing, DOCX extraction, smart chunking
- **Retrieval Engine**: Hybrid search with dense + sparse methods
- **Groq Chatbot**: LLM integration with conversation memory
- **RAG System**: Orchestrates all components

### Frontend
- **File Upload**: Drag-and-drop document upload interface
- **Chat Interface**: Real-time Q&A with source citations
- **Stats Panel**: Knowledge base monitoring
- **Responsive Design**: Modern UI with Tailwind CSS

## Quick Start

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Set Environment Variables**
   Create `.env.local`:
   ```
   GROQ_API_KEY=your_groq_api_key_here
   ```

3. **Run Development Server**
   ```bash
   npm run dev
   ```

4. **Open Application**
   Navigate to `http://localhost:3000`

## Usage

1. **Upload Documents**: Drag and drop PDF, DOCX, or TXT files
2. **Wait for Processing**: Documents are chunked and indexed automatically
3. **Ask Questions**: Use the chat interface to query your documents
4. **Choose Retrieval Method**: 
   - **Hybrid** (recommended): Best of both worlds
   - **Dense**: Semantic similarity using embeddings
   - **Sparse**: Keyword matching with BM25

## Retrieval Methods

### Dense Retrieval
- Uses sentence transformers for semantic embeddings
- Great for conceptual and contextual queries
- Finds semantically similar content even with different wording

### Sparse Retrieval  
- BM25 keyword matching algorithm
- Excellent for exact term matches and factual queries
- Fast and interpretable results

### Hybrid Retrieval
- Combines both methods using Reciprocal Rank Fusion (RRF)
- Balances semantic understanding with keyword precision
- Typically provides the best overall performance

## API Endpoints

### POST `/api/chat`
Query the RAG system
```json
{
  "query": "What is RAG?",
  "method": "hybrid",
  "topK": 5
}
```

### PATCH `/api/chat`  
Upload and process documents
```
FormData with 'files' field containing File objects
```

### GET `/api/chat`
Get system statistics
```json
{
  "initialized": true,
  "stats": {
    "totalChunks": 150,
    "totalDocuments": 5,
    "sources": ["doc1.pdf", "doc2.docx"]
  }
}
```

## Configuration

### Chunking Parameters
- **Chunk Size**: 512 tokens (adjustable in `DocumentProcessor`)
- **Overlap**: 50 tokens for context preservation
- **Sentence-aware**: Splits on sentence boundaries

### Retrieval Parameters
- **Top-K**: Number of chunks to retrieve (default: 5)
- **RRF Constant**: 60 (for hybrid fusion)
- **Alpha**: 0.5 (balance between dense/sparse)

### Model Configuration
- **Embeddings**: `Xenova/all-MiniLM-L6-v2` (runs in browser)
- **LLM**: `llama-3.3-70b-versatile` via Groq
- **Temperature**: 0.7 for balanced creativity

## Comparison with Python Version

| Feature | Python Version | Next.js Version |
|---------|---------------|-----------------|
| Document Processing | ✅ pypdf, python-docx | ✅ pdf-parse, mammoth |
| Embeddings | ✅ sentence-transformers | ✅ @xenova/transformers |
| Vector Storage | ✅ ChromaDB | ✅ In-memory with cosine similarity |
| BM25 Search | ✅ rank-bm25 | ✅ Custom implementation |
| Groq Integration | ✅ groq SDK | ✅ groq-sdk |
| UI Framework | ✅ Streamlit | ✅ Next.js + Tailwind |
| Conversation Memory | ✅ | ✅ |
| Hybrid Search | ✅ | ✅ |

## Performance Notes

- **Embeddings**: Generated on-demand (consider caching for production)
- **Memory Usage**: All data stored in memory (use persistent storage for large datasets)
- **Concurrent Users**: Single RAG instance (implement proper state management for multi-user)

## Production Considerations

1. **State Management**: Implement Redis or database for multi-user support
2. **Vector Database**: Replace in-memory storage with Pinecone, Weaviate, or Qdrant
3. **File Storage**: Use cloud storage for uploaded documents
4. **Caching**: Cache embeddings and frequently accessed chunks
5. **Rate Limiting**: Implement API rate limiting for Groq calls
6. **Error Handling**: Add comprehensive error boundaries and retry logic

## Troubleshooting

### Common Issues

1. **Groq API Errors**: Verify API key in `.env.local`
2. **PDF Processing**: Some PDFs may have extraction issues
3. **Memory Usage**: Large documents may cause memory issues
4. **CORS Errors**: Ensure API routes are properly configured

### Debug Mode
Set `NODE_ENV=development` for detailed logging.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details.