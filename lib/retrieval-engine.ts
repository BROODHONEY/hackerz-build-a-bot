import { DocumentChunk } from './document-processor';

export interface RetrievedChunk {
  content: string;
  score: number;
  chunk_id: string;
  metadata: any;
  method: string;
}

export class HybridRetriever {
  private chunks: DocumentChunk[] = [];
  private bm25Index: Map<string, number[]> = new Map();
  private idfScores: Map<string, number> = new Map();
  private termFreqs: Map<number, Map<string, number>> = new Map();

  constructor() {
    console.log('🔧 Initializing retrieval engine...');
  }

  async indexDocuments(chunks: DocumentChunk[]): Promise<number> {
    console.log(`📚 Indexing ${chunks.length} chunks...`);
    this.chunks = chunks;

    // Build BM25 index for sparse retrieval
    this.buildBM25Index(chunks);

    console.log('✅ Indexed successfully!');
    return chunks.length;
  }

  private buildBM25Index(chunks: DocumentChunk[]): void {
    const documents = chunks.map(chunk => 
      chunk.content.toLowerCase().split(/\s+/).filter(word => word.length > 0)
    );

    // Calculate document frequencies
    const docFreq = new Map<string, number>();
    const totalDocs = documents.length;

    documents.forEach((doc, docIndex) => {
      const uniqueWords = new Set(doc);
      const termFreq = new Map<string, number>();
      
      // Count term frequencies for this document
      doc.forEach(word => {
        termFreq.set(word, (termFreq.get(word) || 0) + 1);
      });
      
      this.termFreqs.set(docIndex, termFreq);
      
      // Count document frequencies
      uniqueWords.forEach(word => {
        docFreq.set(word, (docFreq.get(word) || 0) + 1);
      });
    });

    // Calculate IDF scores
    docFreq.forEach((freq, word) => {
      const idf = Math.log((totalDocs - freq + 0.5) / (freq + 0.5));
      this.idfScores.set(word, idf);
    });

    // Build term index
    documents.forEach((doc, docIndex) => {
      const uniqueWords = new Set(doc);
      uniqueWords.forEach(word => {
        if (!this.bm25Index.has(word)) {
          this.bm25Index.set(word, []);
        }
        this.bm25Index.get(word)!.push(docIndex);
      });
    });
  }

  // Simple text similarity based on common words and phrases
  private textSimilarity(query: string, text: string): number {
    const queryWords = query.toLowerCase().split(/\s+/).filter(w => w.length > 0);
    const textWords = text.toLowerCase().split(/\s+/).filter(w => w.length > 0);
    
    if (queryWords.length === 0 || textWords.length === 0) return 0;
    
    // Count common words
    const querySet = new Set(queryWords);
    const textSet = new Set(textWords);
    const intersection = new Set([...querySet].filter(x => textSet.has(x)));
    
    // Jaccard similarity with length normalization
    const union = new Set([...querySet, ...textSet]);
    const jaccard = intersection.size / union.size;
    
    // Boost for exact phrase matches
    let phraseBoost = 0;
    const queryLower = query.toLowerCase();
    const textLower = text.toLowerCase();
    
    if (textLower.includes(queryLower)) {
      phraseBoost = 0.5;
    }
    
    return jaccard + phraseBoost;
  }

  async denseSearch(query: string, topK: number = 5): Promise<RetrievedChunk[]> {
    // Use text similarity as a substitute for dense embeddings
    const similarities = this.chunks.map((chunk, index) => ({
      index,
      score: this.textSimilarity(query, chunk.content)
    }));

    // Sort and get top results
    similarities.sort((a, b) => b.score - a.score);
    const topResults = similarities.slice(0, topK);

    return topResults.map(result => ({
      content: this.chunks[result.index].content,
      score: result.score,
      chunk_id: this.chunks[result.index].chunk_id,
      metadata: this.chunks[result.index].metadata,
      method: 'dense'
    }));
  }

  sparseSearch(query: string, topK: number = 5): RetrievedChunk[] {
    const queryTerms = query.toLowerCase().split(/\s+/).filter(word => word.length > 0);
    const scores = new Array(this.chunks.length).fill(0);

    // BM25 parameters
    const k1 = 1.2;
    const b = 0.75;
    const avgDocLength = this.chunks.reduce((sum, chunk) => 
      sum + chunk.content.split(/\s+/).length, 0) / this.chunks.length;

    queryTerms.forEach(term => {
      const idf = this.idfScores.get(term) || 0;
      const docIndices = this.bm25Index.get(term) || [];

      docIndices.forEach(docIndex => {
        const termFreq = this.termFreqs.get(docIndex)?.get(term) || 0;
        const docLength = this.chunks[docIndex].content.split(/\s+/).length;

        const score = idf * (termFreq * (k1 + 1)) / 
          (termFreq + k1 * (1 - b + b * (docLength / avgDocLength)));
        
        scores[docIndex] += score;
      });
    });

    // Get top results
    const results = scores
      .map((score, index) => ({ index, score }))
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);

    return results.map(result => ({
      content: this.chunks[result.index].content,
      score: result.score,
      chunk_id: this.chunks[result.index].chunk_id,
      metadata: this.chunks[result.index].metadata,
      method: 'sparse'
    }));
  }

  async hybridSearch(query: string, topK: number = 5, alpha: number = 0.5): Promise<RetrievedChunk[]> {
    // Get results from both methods
    const dense = await this.denseSearch(query, topK * 2);
    const sparse = this.sparseSearch(query, topK * 2);

    // Reciprocal Rank Fusion (RRF)
    const rrfScores = new Map<string, number>();
    const k = 60; // RRF constant

    dense.forEach((result, rank) => {
      const currentScore = rrfScores.get(result.chunk_id) || 0;
      rrfScores.set(result.chunk_id, currentScore + alpha / (k + rank + 1));
    });

    sparse.forEach((result, rank) => {
      const currentScore = rrfScores.get(result.chunk_id) || 0;
      rrfScores.set(result.chunk_id, currentScore + (1 - alpha) / (k + rank + 1));
    });

    // Sort by RRF score
    const sortedResults = Array.from(rrfScores.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, topK);

    // Build final results
    const chunkMap = new Map(this.chunks.map(chunk => [chunk.chunk_id, chunk]));
    
    return sortedResults.map(([chunkId, score]) => {
      const chunk = chunkMap.get(chunkId)!;
      return {
        content: chunk.content,
        score,
        chunk_id: chunkId,
        metadata: chunk.metadata,
        method: 'hybrid'
      };
    });
  }
}