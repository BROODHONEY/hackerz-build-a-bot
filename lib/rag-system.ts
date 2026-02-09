import { DocumentProcessor, DocumentChunk } from './document-processor';
import { HybridRetriever, RetrievedChunk } from './retrieval-engine';
import { GroqRAGChatbot } from './groq-chatbot';

export interface RAGResult {
  answer: string;
  retrieved_chunks: RetrievedChunk[];
  retrieval_method: string;
  num_chunks: number;
  model: string;
}

export class RAGSystem {
  private processor: DocumentProcessor;
  private retriever: HybridRetriever;
  private chatbot: GroqRAGChatbot;
  private chunks: DocumentChunk[] = [];

  constructor(groqModel: string = 'llama-3.3-70b-versatile') {
    this.processor = new DocumentProcessor();
    this.retriever = new HybridRetriever();
    this.chatbot = new GroqRAGChatbot(groqModel);
    console.log('🚀 RAG System initialized');
  }

  async loadDocuments(files: File[]): Promise<number> {
    console.log(`📚 Loading ${files.length} documents...`);
    
    let totalChunks = 0;
    
    for (const file of files) {
      try {
        const doc = await this.processor.loadDocument(file);
        const chunks = this.processor.chunkText(doc.content, doc.metadata);
        this.chunks.push(...chunks);
        totalChunks += chunks.length;
        console.log(`✅ Processed ${file.name}: ${chunks.length} chunks`);
      } catch (error) {
        console.error(`❌ Error processing ${file.name}:`, error);
        throw error;
      }
    }

    // Index all chunks
    await this.retriever.indexDocuments(this.chunks);
    
    console.log(`🎉 Loaded ${totalChunks} total chunks from ${files.length} documents`);
    return totalChunks;
  }

  async loadDocumentsFromBuffers(fileData: Array<{ buffer: Buffer; filename: string }>): Promise<number> {
    console.log(`📚 Loading ${fileData.length} documents from buffers...`);
    
    let totalChunks = 0;
    
    for (const { buffer, filename } of fileData) {
      try {
        const doc = await this.processor.loadDocumentFromBuffer(buffer, filename);
        const chunks = this.processor.chunkText(doc.content, doc.metadata);
        this.chunks.push(...chunks);
        totalChunks += chunks.length;
        console.log(`✅ Processed ${filename}: ${chunks.length} chunks`);
      } catch (error) {
        console.error(`❌ Error processing ${filename}:`, error);
        throw error;
      }
    }

    // Index all chunks
    await this.retriever.indexDocuments(this.chunks);
    
    console.log(`🎉 Loaded ${totalChunks} total chunks from ${fileData.length} documents`);
    return totalChunks;
  }

  async loadText(text: string, sourceName: string = 'text_input'): Promise<number> {
    const metadata = { source: sourceName, file_type: 'txt' };
    const chunks = this.processor.chunkText(text, metadata);
    
    this.chunks.push(...chunks);
    await this.retriever.indexDocuments(this.chunks);
    
    console.log(`✅ Loaded text: ${chunks.length} chunks`);
    return chunks.length;
  }

  async query(
    query: string,
    retrievalMethod: 'dense' | 'sparse' | 'hybrid' = 'hybrid',
    topK: number = 5
  ): Promise<RAGResult> {
    if (this.chunks.length === 0) {
      throw new Error('No documents loaded. Please load documents first.');
    }

    console.log(`🔍 Querying: "${query}" using ${retrievalMethod} retrieval`);

    // Retrieve relevant chunks
    let retrievedChunks: RetrievedChunk[];
    
    switch (retrievalMethod) {
      case 'dense':
        retrievedChunks = await this.retriever.denseSearch(query, topK);
        break;
      case 'sparse':
        retrievedChunks = this.retriever.sparseSearch(query, topK);
        break;
      case 'hybrid':
        retrievedChunks = await this.retriever.hybridSearch(query, topK);
        break;
      default:
        throw new Error(`Unknown retrieval method: ${retrievalMethod}`);
    }

    // Generate answer
    const answer = await this.chatbot.generateAnswer(query, retrievedChunks);

    return {
      answer,
      retrieved_chunks: retrievedChunks,
      retrieval_method: retrievalMethod,
      num_chunks: retrievedChunks.length,
      model: 'llama-3.3-70b-versatile'
    };
  }

  async compareRetrievalMethods(query: string, topK: number = 3): Promise<{
    dense: RAGResult;
    sparse: RAGResult;
    hybrid: RAGResult;
  }> {
    const methods: ('dense' | 'sparse' | 'hybrid')[] = ['dense', 'sparse', 'hybrid'];
    const results: any = {};

    for (const method of methods) {
      results[method] = await this.query(query, method, topK);
    }

    return results;
  }

  clearHistory(): void {
    this.chatbot.clearHistory();
  }

  getStats(): {
    totalChunks: number;
    totalDocuments: number;
    sources: string[];
  } {
    const sources = [...new Set(this.chunks.map(chunk => chunk.metadata.source))];
    
    return {
      totalChunks: this.chunks.length,
      totalDocuments: sources.length,
      sources
    };
  }
}