'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';

interface GenerateLetterButtonProps {
  claimId: string;
}

export function GenerateLetterButton({ claimId }: GenerateLetterButtonProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [letterUrl, setLetterUrl] = useState<string | null>(null);

  const handleGenerateLetter = async () => {
    setIsGenerating(true);
    try {
      const response = await fetch(`/api/claims/${claimId}/generate-letter`, {
        method: 'POST',
      });

      const result = await response.json();

      if (result.success) {
        setLetterUrl(result.data.filePath);
        // Optional: Open letter in new tab
        window.open(result.data.filePath, '_blank');
      } else {
        alert('Failed to generate letter: ' + result.message);
      }
    } catch (error) {
      alert('Error generating letter: ' + (error instanceof Error ? error.message : 'Unknown error'));
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="flex gap-2">
      <Button 
        onClick={handleGenerateLetter}
        disabled={isGenerating}
        size="sm"
      >
        {isGenerating ? 'Generating...' : 'Generate Letter'}
      </Button>
      {letterUrl && (
        <Button 
          variant="outline" 
          size="sm"
          onClick={() => window.open(letterUrl, '_blank')}
        >
          View Letter
        </Button>
      )}
    </div>
  );
}
