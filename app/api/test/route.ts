import { NextRequest, NextResponse } from 'next/server';
import { RAGSystem } from '@/lib/rag-system';

export async function GET() {
  try {
    console.log('🧪 Running system test...');
    
    // Create a test RAG system
    const testRag = new RAGSystem();
    
    // Load some test text
    await testRag.loadText("This is a test document about artificial intelligence and machine learning.", "test.txt");
    
    // Try a query
    const result = await testRag.query("What is this document about?", "hybrid", 3);
    
    console.log('✅ Test completed successfully');
    
    return NextResponse.json({
      success: true,
      message: 'System test passed',
      testResult: {
        answer: result.answer,
        chunks: result.retrieved_chunks.length,
        method: result.retrieval_method
      }
    });
  } catch (error) {
    console.error('❌ Test failed:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}