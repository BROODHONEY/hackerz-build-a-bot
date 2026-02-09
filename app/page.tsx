'use client';

import { useState, useEffect } from 'react';
import { FileUpload } from '@/components/file-upload';
import { ChatInterface } from '@/components/chat-interface';
import { StatsPanel } from '@/components/stats-panel';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Brain, Zap, Search } from 'lucide-react';

export default function Home() {
  const [stats, setStats] = useState<any>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    // Check if system is already initialized
    checkSystemStatus();
  }, []);

  const checkSystemStatus = async () => {
    try {
      const response = await fetch('/api/chat');
      if (response.ok) {
        const data = await response.json();
        if (data.initialized && data.stats.totalChunks > 0) {
          setStats(data.stats);
          setIsReady(true);
        }
      }
    } catch (error) {
      console.error('Failed to check system status:', error);
    }
  };

  const handleFilesUploaded = (uploadStats: any) => {
    setStats(uploadStats);
    setIsReady(true);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            RAG Document Q&A System
          </h1>
          <p className="text-lg text-gray-600">
            Upload documents and ask intelligent questions using advanced retrieval techniques
          </p>
        </div>

        {/* Features */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="text-center">
              <Brain className="h-8 w-8 mx-auto text-blue-600 mb-2" />
              <CardTitle className="text-lg">Hybrid Retrieval</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-center">
                Combines dense embeddings and sparse keyword search for optimal results
              </CardDescription>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="text-center">
              <Zap className="h-8 w-8 mx-auto text-green-600 mb-2" />
              <CardTitle className="text-lg">Groq-Powered</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-center">
                Ultra-fast inference using Groq's LLM infrastructure
              </CardDescription>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="text-center">
              <Search className="h-8 w-8 mx-auto text-purple-600 mb-2" />
              <CardTitle className="text-lg">Smart Chunking</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-center">
                Intelligent document processing with context-aware chunking
              </CardDescription>
            </CardContent>
          </Card>
        </div>

        {/* Main Interface */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Left Column - Upload & Stats */}
          <div className="space-y-6">
            <FileUpload onFilesUploaded={handleFilesUploaded} />
            <StatsPanel stats={stats} />
          </div>

          {/* Right Column - Chat */}
          <div className="lg:col-span-2">
            <ChatInterface isReady={isReady} />
          </div>
        </div>

        {/* Footer */}
        <div className="mt-12 text-center text-gray-500">
          <p>
            Built with Next.js, Groq, and advanced RAG techniques. 
            Supports PDF, DOCX, and TXT files.
          </p>
        </div>
      </div>
    </div>
  );
}