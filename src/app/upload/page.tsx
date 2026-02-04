'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';

export default function UploadPage() {
  const [jsonData, setJsonData] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      // Validate JSON
      JSON.parse(jsonData);

      const response = await fetch('/api/ingest/era', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: jsonData,
      });

      const result = await response.json();

      if (result.success) {
        router.push('/claims');
      } else {
        setError(result.message || 'Failed to process ERA');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid JSON format');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoadSample = () => {
    const sampleData = {
      claim: {
        claimNumber: "CLM001234",
        dos: "2024-01-15",
        billedCents: 25000,
        allowedCents: 20000,
        paidCents: 0,
        status: "denied",
        carcCodes: ["CO-50"],
        rarcCodes: ["N386"],
        cptCodes: ["99213"],
        icd10Codes: ["Z00.00"]
      },
      patient: {
        firstName: "John",
        lastName: "Doe",
        dob: "1985-06-15",
        memberId: "MEM123456789"
      },
      payer: {
        id: "aetna",
        name: "Aetna"
      },
      eraRaw: "Sample ERA raw data..."
    };
    setJsonData(JSON.stringify(sampleData, null, 2));
  };

  return (
    <div className="container mx-auto py-8">
      <Card className="max-w-4xl mx-auto">
        <CardHeader>
          <CardTitle>Upload ERA Data</CardTitle>
          <CardDescription>
            Paste normalized JSON ERA data to process claims and generate recommended actions.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="json-data">Normalized ERA JSON</Label>
              <Textarea
                id="json-data"
                value={jsonData}
                onChange={(e) => setJsonData(e.target.value)}
                placeholder="Paste your normalized ERA JSON here..."
                className="min-h-[400px] font-mono text-sm"
                required
              />
            </div>
            
            {error && (
              <div className="text-red-600 text-sm">{error}</div>
            )}
            
            <div className="flex gap-4">
              <Button type="submit" disabled={isLoading}>
                {isLoading ? 'Processing...' : 'Upload ERA'}
              </Button>
              <Button type="button" variant="outline" onClick={handleLoadSample}>
                Load Sample Data
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
