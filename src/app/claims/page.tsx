import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import db, { initDatabase } from '@/lib/database';
import { parseJsonField } from '@/lib/utils/database-utils';

// Initialize database
initDatabase();

interface ClaimWithDetails {
  id: string;
  claim_number: string;
  dos: string;
  billed_cents: number;
  paid_cents: number;
  status: string;
  carc_codes: string;
  patient_first_name: string;
  patient_last_name: string;
  payer_name: string;
  action_kind: string;
  action_reason: string;
  action_due_date: string;
  action_status: string;
}

async function getClaims(): Promise<ClaimWithDetails[]> {
  const query = `
    SELECT 
      c.id,
      c.claim_number,
      c.dos,
      c.billed_cents,
      c.paid_cents,
      c.status,
      c.carc_codes,
      p.first_name as patient_first_name,
      p.last_name as patient_last_name,
      py.name as payer_name,
      a.kind as action_kind,
      a.reason as action_reason,
      a.due_date as action_due_date,
      a.status as action_status
    FROM claims c
    LEFT JOIN patients p ON c.patient_id = p.id
    LEFT JOIN payers py ON c.payer_id = py.id
    LEFT JOIN actions a ON c.id = a.claim_id
    ORDER BY c.dos DESC
  `;
  
  return db.prepare(query).all() as ClaimWithDetails[];
}

function formatCurrency(cents: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(cents / 100);
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString();
}

function getStatusBadgeColor(status: string): string {
  switch (status?.toLowerCase()) {
    case 'denied':
      return 'bg-red-100 text-red-800';
    case 'paid':
      return 'bg-green-100 text-green-800';
    case 'pending':
      return 'bg-yellow-100 text-yellow-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
}

function getActionBadgeColor(kind: string): string {
  switch (kind) {
    case 'appeal_1':
      return 'bg-purple-100 text-purple-800';
    case 'reconsideration':
      return 'bg-blue-100 text-blue-800';
    case 'correction':
      return 'bg-orange-100 text-orange-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
}

export default async function ClaimsPage() {
  const claims = await getClaims();

  return (
    <div className="container mx-auto py-8">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">Claims</h1>
          <p className="text-gray-600">Manage and track your medical claims</p>
        </div>
        <Link href="/upload">
          <Button>Upload New ERA</Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Claims</CardTitle>
          <CardDescription>
            View all processed claims with their current status and recommended actions.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {claims.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500">No claims found. Upload an ERA to get started.</p>
              <Link href="/upload">
                <Button className="mt-4">Upload ERA</Button>
              </Link>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Claim #</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Payer</TableHead>
                  <TableHead>DOS</TableHead>
                  <TableHead>Billed</TableHead>
                  <TableHead>Paid</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Denial Codes</TableHead>
                  <TableHead>Recommended Action</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {claims.map((claim) => (
                  <TableRow key={claim.id}>
                    <TableCell className="font-medium">
                      <Link href={`/claims/${claim.id}`} className="text-blue-600 hover:underline">
                        {claim.claim_number}
                      </Link>
                    </TableCell>
                    <TableCell>
                      {claim.patient_first_name} {claim.patient_last_name}
                    </TableCell>
                    <TableCell>{claim.payer_name}</TableCell>
                    <TableCell>{formatDate(claim.dos)}</TableCell>
                    <TableCell>{formatCurrency(claim.billed_cents)}</TableCell>
                    <TableCell>{formatCurrency(claim.paid_cents)}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadgeColor(claim.status)}`}>
                        {claim.status}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        {parseJsonField(claim.carc_codes)?.map((code: string, index: number) => (
                          <span key={index} className="inline-block px-2 py-1 bg-gray-100 text-gray-800 rounded text-xs">
                            {code}
                          </span>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>
                      {claim.action_kind && (
                        <div>
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getActionBadgeColor(claim.action_kind)}`}>
                            {claim.action_kind.replace('_', ' ')}
                          </span>
                          <p className="text-xs text-gray-600 mt-1">{claim.action_reason}</p>
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      {claim.action_due_date && formatDate(claim.action_due_date)}
                    </TableCell>
                    <TableCell>
                      <Link href={`/claims/${claim.id}`}>
                        <Button variant="outline" size="sm">
                          View Details
                        </Button>
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
