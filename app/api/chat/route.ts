import { NextRequest, NextResponse } from 'next/server';
import { RAGSystem } from '@/lib/rag-system';

// Global RAG system instance (in production, use proper state management)
let ragSystem: RAGSystem | null = null;

export async function POST(request: NextRequest) {
  try {
    const { query, method = 'hybrid', topK = 5 } = await request.json();
    
    console.log('📝 Chat request received:', { query, method, topK });
    console.log('🔍 RAG system status:', ragSystem ? 'initialized' : 'null');
    
    if (!query) {
      console.log('❌ No query provided');
      return NextResponse.json({ error: 'Query is required' }, { status: 400 });
    }

    if (!ragSystem) {
      console.log('❌ RAG system not initialized - creating new instance');
      // Try to create a new instance, but it won't have documents
      return NextResponse.json(
        { error: 'No documents loaded. Please upload documents first.' }, 
        { status: 400 }
      );
    }

    // Check if the system has documents
    const stats = ragSystem.getStats();
    if (stats.totalChunks === 0) {
      console.log('❌ RAG system has no documents loaded');
      return NextResponse.json(
        { error: 'No documents loaded. Please upload documents first.' }, 
        { status: 400 }
      );
    }

    console.log('🚀 Processing query with RAG system...', stats);
    const result = await ragSystem.query(query, method, topK);
    console.log('✅ Query processed successfully');
    return NextResponse.json(result);
  } catch (error) {
    console.error('❌ Chat error:', error);
    return NextResponse.json(
      { error: 'Failed to process query', details: error instanceof Error ? error.message : 'Unknown error' }, 
      { status: 500 }
    );
  }
}

// Initialize RAG system
export async function PUT(request: NextRequest) {
  try {
    ragSystem = new RAGSystem();
    return NextResponse.json({ message: 'RAG system initialized' });
  } catch (error) {
    console.error('Initialization error:', error);
    return NextResponse.json(
      { error: 'Failed to initialize RAG system' }, 
      { status: 500 }
    );
  }
}

// Load documents
export async function PATCH(request: NextRequest) {
  try {
    const formData = await request.formData();
    const files = formData.getAll('files') as File[];
    
    console.log('📁 Document upload request:', files.map(f => f.name));
    
    if (!files.length) {
      return NextResponse.json({ error: 'No files provided' }, { status: 400 });
    }

    if (!ragSystem) {
      console.log('🔧 Initializing new RAG system...');
      ragSystem = new RAGSystem();
    }

    // Convert File objects to Buffer data for server-side processing
    const fileData = await Promise.all(
      files.map(async (file) => ({
        buffer: Buffer.from(await file.arrayBuffer()),
        filename: file.name
      }))
    );

    console.log('📚 Loading documents into RAG system...');
    const totalChunks = await ragSystem.loadDocumentsFromBuffers(fileData);
    const stats = ragSystem.getStats();
    
    console.log('✅ Documents loaded successfully:', stats);
    
    return NextResponse.json({ 
      message: `Loaded ${totalChunks} chunks from ${files.length} documents`,
      stats
    });
  } catch (error) {
    console.error('❌ Document loading error:', error);
    return NextResponse.json(
      { error: 'Failed to load documents', details: error instanceof Error ? error.message : 'Unknown error' }, 
      { status: 500 }
    );
  }
}

// Get system stats
export async function GET() {
  try {
    console.log('📊 Stats request - RAG system status:', ragSystem ? 'initialized' : 'null');
    
    if (!ragSystem) {
      return NextResponse.json({ 
        initialized: false,
        stats: { totalChunks: 0, totalDocuments: 0, sources: [] }
      });
    }

    const stats = ragSystem.getStats();
    console.log('📊 Current stats:', stats);
    
    return NextResponse.json({ 
      initialized: true,
      stats
    });
  } catch (error) {
    console.error('❌ Stats error:', error);
    return NextResponse.json(
      { error: 'Failed to get stats' }, 
      { status: 500 }
    );
  }
}