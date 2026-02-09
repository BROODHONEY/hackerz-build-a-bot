export interface DocumentChunk {
  content: string;
  metadata: {
    source: string;
    file_type: string;
    [key: string]: any;
  };
  chunk_id: string;
  token_count: number;
}

export class DocumentProcessor {
  private chunkSize: number;
  private overlap: number;
  private chunkCounter: number = 0;

  constructor(chunkSize: number = 512, overlap: number = 50) {
    this.chunkSize = chunkSize;
    this.overlap = overlap;
  }

  private countTokens(text: string): number {
    // Simple approximation: 1 token ≈ 4 characters for English text
    // This is close enough for chunking purposes
    return Math.ceil(text.length / 4);
  }

  // Server-side document processing methods
  async loadPdfBuffer(buffer: Buffer): Promise<string> {
    const pdf = await import('pdf-parse');
    const data = await pdf.default(buffer);
    return data.text;
  }

  async loadDocxBuffer(buffer: Buffer): Promise<string> {
    const mammoth = await import('mammoth');
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }

  async loadTxtBuffer(buffer: Buffer): Promise<string> {
    return buffer.toString('utf-8');
  }

  async loadDocumentFromBuffer(buffer: Buffer, filename: string): Promise<{ content: string; metadata: any }> {
    const ext = filename.split('.').pop()?.toLowerCase();
    let content: string;

    switch (ext) {
      case 'pdf':
        content = await this.loadPdfBuffer(buffer);
        break;
      case 'docx':
        content = await this.loadDocxBuffer(buffer);
        break;
      case 'txt':
      case 'md':
        content = await this.loadTxtBuffer(buffer);
        break;
      default:
        throw new Error(`Unsupported file type: ${ext}`);
    }

    return {
      content,
      metadata: {
        source: filename,
        file_type: ext || 'unknown'
      }
    };
  }

  // Client-side method for browser usage
  async loadTxt(file: File): Promise<string> {
    return await file.text();
  }

  private generateChunkId(content: string, source: string): string {
    const uniqueStr = `${source}_${this.chunkCounter}_${content.slice(0, 50)}`;
    const hash = this.simpleHash(uniqueStr);
    const chunkId = `chunk_${this.chunkCounter}_${hash}`;
    this.chunkCounter++;
    return chunkId;
  }

  private simpleHash(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(16).slice(0, 8);
  }

  chunkText(text: string, metadata: any = {}): DocumentChunk[] {
    const source = metadata.source || 'unknown';
    
    // Split into sentences
    const sentences = text
      .replace(/! /g, '!|')
      .replace(/\? /g, '?|')
      .replace(/\. /g, '.|')
      .split('|')
      .map(s => s.trim())
      .filter(s => s.length > 0);

    const chunks: DocumentChunk[] = [];
    let currentChunk: string[] = [];
    let currentTokens = 0;

    for (const sentence of sentences) {
      const sentTokens = this.countTokens(sentence);

      // If adding this sentence exceeds limit, save current chunk
      if (currentTokens + sentTokens > this.chunkSize && currentChunk.length > 0) {
        const chunkText = currentChunk.join(' ');
        const chunkId = this.generateChunkId(chunkText, source);

        chunks.push({
          content: chunkText,
          metadata: { ...metadata },
          chunk_id: chunkId,
          token_count: currentTokens
        });

        // Start new chunk with overlap (keep sentences that fit within overlap token limit)
        const overlapSentences: string[] = [];
        let overlapTokens = 0;
        
        for (let i = currentChunk.length - 1; i >= 0 && overlapTokens < this.overlap; i--) {
          const sentenceTokens = this.countTokens(currentChunk[i]);
          if (overlapTokens + sentenceTokens <= this.overlap) {
            overlapSentences.unshift(currentChunk[i]);
            overlapTokens += sentenceTokens;
          } else {
            break;
          }
        }
        
        currentChunk = overlapSentences;
        currentTokens = overlapTokens;
      }

      currentChunk.push(sentence);
      currentTokens += sentTokens;
    }

    // Add final chunk
    if (currentChunk.length > 0) {
      const chunkText = currentChunk.join(' ');
      const chunkId = this.generateChunkId(chunkText, source);

      chunks.push({
        content: chunkText,
        metadata: { ...metadata },
        chunk_id: chunkId,
        token_count: currentTokens
      });
    }

    return chunks;
  }
}