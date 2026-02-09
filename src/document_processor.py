"""
Document Processor - Handles multiple file types
"""
import os
from typing import List, Dict
import pypdf
from docx import Document
import tiktoken
import hashlib


class DocumentProcessor:
    """Process and chunk documents from various formats"""
    
    def __init__(self, chunk_size: int = 512, overlap: int = 50):
        self.chunk_size = chunk_size
        self.overlap = overlap
        self.encoding = tiktoken.get_encoding("cl100k_base")
        self._chunk_counter = 0  # Global counter for unique IDs
    
    def load_pdf(self, file_path: str) -> str:
        """Extract text from PDF"""
        text = ""
        with open(file_path, 'rb') as file:
            pdf = pypdf.PdfReader(file)
            for page in pdf.pages:
                text += page.extract_text() + "\n"
        return text
    
    def load_docx(self, file_path: str) -> str:
        """Extract text from DOCX"""
        doc = Document(file_path)
        text = "\n".join([paragraph.text for paragraph in doc.paragraphs])
        return text
    
    def load_txt(self, file_path: str) -> str:
        """Load text file"""
        with open(file_path, 'r', encoding='utf-8') as file:
            return file.read()
    
    def load_document(self, file_path: str) -> Dict:
        """Load any supported document type"""
        ext = os.path.splitext(file_path)[1].lower()
        
        if ext == '.pdf':
            content = self.load_pdf(file_path)
        elif ext == '.docx':
            content = self.load_docx(file_path)
        elif ext in ['.txt', '.md']:
            content = self.load_txt(file_path)
        else:
            raise ValueError(f"Unsupported file type: {ext}")
        
        return {
            'content': content,
            'metadata': {
                'source': os.path.basename(file_path),
                'file_type': ext
            }
        }
    
    def _generate_chunk_id(self, content: str, source: str) -> str:
        """
        Generate unique chunk ID using hash + counter
        This prevents duplicates across documents
        """
        # Create a hash from content + source + counter
        unique_str = f"{source}_{self._chunk_counter}_{content[:50]}"
        chunk_hash = hashlib.md5(unique_str.encode()).hexdigest()[:8]
        
        chunk_id = f"chunk_{self._chunk_counter}_{chunk_hash}"
        self._chunk_counter += 1
        
        return chunk_id
    
    def chunk_text(self, text: str, metadata: Dict = None) -> List[Dict]:
        """
        Smart chunking: splits by sentences, respects token limits
        NOW WITH UNIQUE IDs!
        """
        # Get source name for ID generation
        source = metadata.get('source', 'unknown') if metadata else 'unknown'
        
        # Split into sentences
        sentences = text.replace('! ', '!|').replace('? ', '?|').replace('. ', '.|').split('|')
        
        chunks = []
        current_chunk = []
        current_tokens = 0
        
        for sentence in sentences:
            sentence = sentence.strip()
            if not sentence:
                continue
            
            sent_tokens = len(self.encoding.encode(sentence))
            
            # If adding this sentence exceeds limit, save current chunk
            if current_tokens + sent_tokens > self.chunk_size and current_chunk:
                chunk_text = ' '.join(current_chunk)
                
                # Generate UNIQUE chunk ID
                chunk_id = self._generate_chunk_id(chunk_text, source)
                
                chunks.append({
                    'content': chunk_text,
                    'metadata': metadata or {},
                    'chunk_id': chunk_id,  # Now unique!
                    'token_count': current_tokens
                })
                
                # Start new chunk with overlap
                overlap_sentences = current_chunk[-2:] if len(current_chunk) > 2 else current_chunk
                current_chunk = overlap_sentences
                current_tokens = sum(len(self.encoding.encode(s)) for s in current_chunk)
            
            current_chunk.append(sentence)
            current_tokens += sent_tokens
        
        # Add final chunk
        if current_chunk:
            chunk_text = ' '.join(current_chunk)
            chunk_id = self._generate_chunk_id(chunk_text, source)
            
            chunks.append({
                'content': chunk_text,
                'metadata': metadata or {},
                'chunk_id': chunk_id,
                'token_count': current_tokens
            })
        
        return chunks


# Test it
if __name__ == "__main__":
    processor = DocumentProcessor()
    
    # Test with multiple documents
    doc1_chunks = processor.chunk_text("First document. Has multiple sentences.", {'source': 'doc1.txt'})
    doc2_chunks = processor.chunk_text("Second document. Also has sentences.", {'source': 'doc2.txt'})
    
    print("Document 1 chunks:")
    for chunk in doc1_chunks:
        print(f"  - {chunk['chunk_id']}: {chunk['content'][:30]}...")
    
    print("\nDocument 2 chunks:")
    for chunk in doc2_chunks:
        print(f"  - {chunk['chunk_id']}: {chunk['content'][:30]}...")
    
    # Verify uniqueness
    all_ids = [c['chunk_id'] for c in doc1_chunks + doc2_chunks]
    print(f"\nTotal chunks: {len(all_ids)}")
    print(f"Unique IDs: {len(set(all_ids))}")
    print(f"✅ All IDs unique!" if len(all_ids) == len(set(all_ids)) else "❌ Duplicate IDs found!")