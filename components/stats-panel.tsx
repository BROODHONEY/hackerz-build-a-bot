'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FileText, Database, Layers } from 'lucide-react';

interface StatsPanelProps {
  stats: {
    totalChunks: number;
    totalDocuments: number;
    sources: string[];
  } | null;
}

export function StatsPanel({ stats }: StatsPanelProps) {
  if (!stats) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Knowledge Base
          </CardTitle>
          <CardDescription>No documents loaded</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Database className="h-5 w-5" />
          Knowledge Base Stats
        </CardTitle>
        <CardDescription>Current system status</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="flex items-center gap-2 p-3 bg-blue-50 rounded-lg">
            <FileText className="h-5 w-5 text-blue-600" />
            <div>
              <p className="text-sm font-medium">Documents</p>
              <p className="text-2xl font-bold text-blue-600">{stats.totalDocuments}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2 p-3 bg-green-50 rounded-lg">
            <Layers className="h-5 w-5 text-green-600" />
            <div>
              <p className="text-sm font-medium">Chunks</p>
              <p className="text-2xl font-bold text-green-600">{stats.totalChunks}</p>
            </div>
          </div>
        </div>

        {stats.sources.length > 0 && (
          <div>
            <h4 className="font-medium mb-2">Loaded Documents:</h4>
            <div className="space-y-1 max-h-32 overflow-y-auto">
              {stats.sources.map((source, index) => (
                <div key={index} className="text-sm p-2 bg-gray-50 rounded flex items-center gap-2">
                  <FileText className="h-3 w-3 text-gray-500" />
                  {source}
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}