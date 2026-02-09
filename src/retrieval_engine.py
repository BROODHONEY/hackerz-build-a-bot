"""
Hybrid Retrieval Engine - Dense + Sparse + Hybrid
"""
from typing import List, Dict
import numpy as np
from dataclasses import dataclass

import chromadb
from sentence_transformers import SentenceTransformer
from rank_bm25 import BM25Okapi


@dataclass
class RetrievedChunk:
    content: str
    score: float
    chunk_id: str
    metadata: Dict
    method: str


class HybridRetriever:
    """
    The secret sauce: combines embedding search + keyword search
    """
    
    def __init__(self, embedding_model: str = "all-MiniLM-L6-v2"):
        print("🔧 Initializing retrieval engine...")
        
        # Dense retrieval (embeddings)
        self.encoder = SentenceTransformer(embedding_model)
        self.chroma_client = chromadb.Client()
        self.collection = None
        
        # Sparse retrieval (BM25)
        self.bm25 = None
        self.chunks = []
        self.tokenized_chunks = []
        
        print("✅ Retrieval engine ready!")
    
    def index_documents(self, chunks: List[Dict], collection_name: str = "documents"):
        """
        Index chunks for both dense and sparse retrieval
        """
        print(f"📚 Indexing {len(chunks)} chunks...")
        self.chunks = chunks
        
        # Reset ChromaDB collection
        try:
            self.chroma_client.delete_collection(collection_name)
        except:
            pass
        
        self.collection = self.chroma_client.create_collection(
            name=collection_name,
            metadata={"hnsw:space": "cosine"}
        )
        
        # Add to ChromaDB (dense)
        contents = [chunk['content'] for chunk in chunks]
        ids = [chunk['chunk_id'] for chunk in chunks]
        metadatas = [chunk['metadata'] for chunk in chunks]
        
        self.collection.add(
            documents=contents,
            ids=ids,
            metadatas=metadatas
        )
        
        # Build BM25 index (sparse)
        self.tokenized_chunks = [
            chunk['content'].lower().split() 
            for chunk in chunks
        ]
        self.bm25 = BM25Okapi(self.tokenized_chunks)
        
        print(f"✅ Indexed successfully!")
        return len(chunks)
    
    def dense_search(self, query: str, top_k: int = 5) -> List[RetrievedChunk]:
        """Dense retrieval using embeddings"""
        results = self.collection.query(
            query_texts=[query],
            n_results=top_k
        )
        
        retrieved = []
        for doc, score, meta, doc_id in zip(
            results['documents'][0],
            results['distances'][0],
            results['metadatas'][0],
            results['ids'][0]
        ):
            similarity = 1 / (1 + score)  # Convert distance to similarity
            retrieved.append(RetrievedChunk(
                content=doc,
                score=similarity,
                chunk_id=doc_id,
                metadata=meta,
                method="dense"
            ))
        
        return retrieved
    
    def sparse_search(self, query: str, top_k: int = 5) -> List[RetrievedChunk]:
        """Sparse retrieval using BM25"""
        tokenized_query = query.lower().split()
        scores = self.bm25.get_scores(tokenized_query)
        
        top_indices = np.argsort(scores)[::-1][:top_k]
        
        retrieved = []
        for idx in top_indices:
            chunk = self.chunks[idx]
            retrieved.append(RetrievedChunk(
                content=chunk['content'],
                score=float(scores[idx]),
                chunk_id=chunk['chunk_id'],
                metadata=chunk['metadata'],
                method="sparse"
            ))
        
        return retrieved
    
    def hybrid_search(self, query: str, top_k: int = 5, alpha: float = 0.5) -> List[RetrievedChunk]:
        """
        Hybrid search using Reciprocal Rank Fusion (RRF)
        alpha: weight for dense vs sparse (0.5 = equal)
        """
        # Get results from both
        dense = self.dense_search(query, top_k * 2)
        sparse = self.sparse_search(query, top_k * 2)
        
        # RRF scoring
        rrf_scores = {}
        k = 60  # RRF constant
        
        for rank, result in enumerate(dense):
            chunk_id = result.chunk_id
            rrf_scores[chunk_id] = rrf_scores.get(chunk_id, 0) + alpha / (k + rank + 1)
        
        for rank, result in enumerate(sparse):
            chunk_id = result.chunk_id
            rrf_scores[chunk_id] = rrf_scores.get(chunk_id, 0) + (1 - alpha) / (k + rank + 1)
        
        # Sort by RRF score
        sorted_chunks = sorted(rrf_scores.items(), key=lambda x: x[1], reverse=True)[:top_k]
        
        # Build results
        chunk_map = {c['chunk_id']: c for c in self.chunks}
        retrieved = []
        
        for chunk_id, score in sorted_chunks:
            chunk = chunk_map[chunk_id]
            retrieved.append(RetrievedChunk(
                content=chunk['content'],
                score=score,
                chunk_id=chunk_id,
                metadata=chunk['metadata'],
                method="hybrid"
            ))
        
        return retrieved


# Test it
if __name__ == "__main__":
    retriever = HybridRetriever()
    
    # Sample chunks
    chunks = [
        {'content': 'RAG combines retrieval and generation', 'chunk_id': '0', 'metadata': {}},
        {'content': 'Vector databases store embeddings', 'chunk_id': '1', 'metadata': {}},
        {'content': 'BM25 is a keyword search algorithm', 'chunk_id': '2', 'metadata': {}}
    ]
    
    retriever.index_documents(chunks)
    results = retriever.hybrid_search("What is RAG?", top_k=2)
    
    for r in results:
        print(f"[{r.method}] {r.score:.3f}: {r.content}")