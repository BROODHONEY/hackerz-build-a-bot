"""
Test your RAG system with sample documents
"""
import os
import sys
sys.path.append('src')

from rag_system import RAGSystem


def test_basic_rag():
    """Test basic RAG functionality"""
    print("🧪 Testing Basic RAG Functionality\n")
    
    # Initialize
    rag = RAGSystem(groq_model="openai/gpt-oss-20b")
    
    # Load sample documents
    doc_files = [
        'data/rag_basics.txt',
        'data/vector_search.txt',
        'data/groq_api.txt',
        'data/evaluation_metrics.txt'
    ]
    
    # Check if files exist, if not create them
    if not os.path.exists('data/rag_basics.txt'):
        print("📝 Creating sample documents...")
        from data.sample_docs import save_sample_documents
        save_sample_documents()
    
    # Load documents
    total = rag.load_documents(doc_files)
    print(f"\n✅ Loaded {total} chunks from {len(doc_files)} documents\n")
    
    # Test queries
    test_queries = [
        "What is RAG and why is it useful?",
        "How does vector search work?",
        "Why is Groq API good for hackathons?",
        "What metrics should I use to evaluate retrieval?",
    ]
    
    print("="*70)
    print("TESTING QUERIES")
    print("="*70)
    
    for i, query in enumerate(test_queries, 1):
        print(f"\n{'='*70}")
        print(f"Query {i}: {query}")
        print(f"{'='*70}")
        
        result = rag.query(query, retrieval_method="hybrid", top_k=3)
        
        print(f"\n💬 ANSWER:")
        print(result['answer'])
        
        print(f"\n📊 METADATA:")
        print(f"  - Method: {result['retrieval_method']}")
        print(f"  - Chunks retrieved: {result['num_chunks']}")
        print(f"  - Model: {result['model']}")
        
        print(f"\n📚 TOP RETRIEVED CHUNKS:")
        for j, chunk in enumerate(result['retrieved_chunks'][:2], 1):
            print(f"\n  [{j}] Score: {chunk.score:.4f} | Source: {chunk.metadata.get('source', 'unknown')}")
            print(f"      {chunk.content[:100]}...")
        
        if i < len(test_queries):
            input("\n⏸️  Press Enter for next query...")


def test_method_comparison():
    """Compare dense vs sparse vs hybrid"""
    print("\n\n🔬 TESTING METHOD COMPARISON\n")
    
    rag = RAGSystem()
    
    # Load one document
    rag.load_text("""
    Dense retrieval uses embeddings and neural networks to find semantically similar content.
    Sparse retrieval uses keyword matching with algorithms like BM25.
    Hybrid retrieval combines both approaches for the best results.
    """, source_name="retrieval_methods.txt")
    
    query = "What are the different retrieval methods?"
    
    print(f"Query: {query}\n")
    
    results = rag.compare_retrieval_methods(query, top_k=3)
    
    print("\n" + "="*70)
    print("COMPARISON RESULTS")
    print("="*70)
    
    for method in ['dense', 'sparse', 'hybrid']:
        print(f"\n--- {method.upper()} METHOD ---")
        print(f"Answer: {results[method]['answer']}")
        print(f"Top chunk score: {results[method]['retrieved_chunks'][0].score:.4f}")


def test_conversation_memory():
    """Test multi-turn conversation"""
    print("\n\n💬 TESTING CONVERSATION MEMORY\n")
    
    rag = RAGSystem()
    
    rag.load_text("""
    RAG stands for Retrieval-Augmented Generation. It was introduced in 2020.
    The technique combines information retrieval with text generation.
    It helps reduce hallucinations in language models.
    """, source_name="rag_info.txt")
    
    # Turn 1
    print("User: What is RAG?")
    result1 = rag.query("What is RAG?")
    print(f"Bot: {result1['answer']}\n")
    
    # Turn 2 (tests if it remembers context)
    print("User: When was it introduced?")
    result2 = rag.query("When was it introduced?")
    print(f"Bot: {result2['answer']}\n")
    
    # Turn 3 (tests longer context)
    print("User: Why is it useful?")
    result3 = rag.query("Why is it useful?")
    print(f"Bot: {result3['answer']}")


if __name__ == "__main__":
    print("""
╔══════════════════════════════════════════════════════════════╗
║                  RAG SYSTEM TEST SUITE                       ║
╚══════════════════════════════════════════════════════════════╝
""")
    
    # Run tests
    test_basic_rag()
    test_method_comparison()
    test_conversation_memory()
    
    print("\n" + "="*70)
    print("✅ ALL TESTS COMPLETED!")
    print("="*70)