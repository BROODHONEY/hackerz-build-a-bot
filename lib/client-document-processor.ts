// Client-side document processor for browser usage
export class ClientDocumentProcessor {
  async loadDocument(file: File): Promise<{ content: string; metadata: any }> {
    const ext = file.name.split('.').pop()?.toLowerCase();
    let content: string;

    switch (ext) {
      case 'txt':
      case 'md':
        content = await file.text();
        break;
      default:
        throw new Error(`Client-side processing not supported for ${ext}. Please use server-side processing.`);
    }

    return {
      content,
      metadata: {
        source: file.name,
        file_type: ext || 'unknown'
      }
    };
  }
}