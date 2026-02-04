import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import db, { initDatabase } from '@/lib/database';
import { parseJsonField } from '@/lib/utils/database-utils';
import { GenerateLetterButton } from '@/components/GenerateLetterButton';

// Initialize database
initDatabase();

interface ClaimDetails {
  id: string;
  claim_number: string;
  dos: string;
  billed_cents: number;
  allowed_cents: number;
  paid_cents: number;
  status: string;
  carc_codes: string;
  rarc_codes: string;
  cpt_codes: string;
  icd10_codes: string;
  patient_first_name: string;
  patient_last_name: string;
  patient_dob: string;
  patient_member_id: string;
  payer_name: string;
  payer_phone: string;
  payer_portal_url: string;
}

interface Action {
  id: string;
  kind: string;
  reason: string;
  due_date: string;
  status: string;
}

interface Doc {
  id: string;
  kind: string;
  required: boolean;
  received: boolean;
  file_path: string | null;
  notes: string;
}

interface Task {
  id: string;
  kind: string;
  due_date: string;
  completed: boolean;
}

interface Log {
  id: string;
  summary: string;
  ref_number: string;
  sla_date: string;
}

async function getClaimDetails(id: string): Promise<ClaimDetails | null> {
  const query = `
    SELECT 
      c.*,
      p.first_name as patient_first_name,
      p.last_name as patient_last_name,
      p.dob as patient_dob,
      p.member_id as patient_member_id,
      py.name as payer_name,
      py.phone as payer_phone,
      py.portal_url as payer_portal_url
    FROM claims c
    LEFT JOIN patients p ON c.patient_id = p.id
    LEFT JOIN payers py ON c.payer_id = py.id
    WHERE c.id = ?
  `;
  
  return db.prepare(query).get(id) as ClaimDetails | null;
}

async function getClaimActions(claimId: string): Promise<Action[]> {
  return db.prepare('SELECT * FROM actions WHERE claim_id = ? ORDER BY due_date').all(claimId) as Action[];
}

async function getClaimDocs(claimId: string): Promise<Doc[]> {
  return db.prepare('SELECT * FROM docs WHERE claim_id = ? ORDER BY required DESC, kind').all(claimId) as Doc[];
}

async function getClaimTasks(claimId: string): Promise<Task[]> {
  return db.prepare('SELECT * FROM tasks WHERE claim_id = ? ORDER BY due_date').all(claimId) as Task[];
}

async function getClaimLogs(claimId: string): Promise<Log[]> {
  return db.prepare('SELECT * FROM logs WHERE claim_id = ? ORDER BY sla_date DESC').all(claimId) as Log[];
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

export default async function ClaimDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const claim = await getClaimDetails(id);
  
  if (!claim) {
    notFound();
  }

  const [actions, docs, tasks, logs] = await Promise.all([
    getClaimActions(id),
    getClaimDocs(id),
    getClaimTasks(id),
    getClaimLogs(id)
  ]);

  return (
    <div className="container mx-auto py-8">
      <div className="flex justify-between items-start mb-6">
        <div>
          <h1 className="text-3xl font-bold">Claim {claim.claim_number}</h1>
          <p className="text-gray-600">
            {claim.patient_first_name} {claim.patient_last_name} • {claim.payer_name}
          </p>
        </div>
        <Link href="/claims">
          <Button variant="outline">Back to Claims</Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Claim Summary */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Claim Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-gray-500">Date of Service</p>
                <p>{formatDate(claim.dos)}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Status</p>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadgeColor(claim.status)}`}>
                  {claim.status}
                </span>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Billed Amount</p>
                <p>{formatCurrency(claim.billed_cents)}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Allowed Amount</p>
                <p>{formatCurrency(claim.allowed_cents)}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Paid Amount</p>
                <p>{formatCurrency(claim.paid_cents)}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Member ID</p>
                <p>{claim.patient_member_id}</p>
              </div>
            </div>
            
            <div className="mt-4 grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-gray-500">CARC Codes</p>
                <div className="space-y-1">
                  {parseJsonField(claim.carc_codes)?.map((code: string, index: number) => (
                    <span key={index} className="inline-block px-2 py-1 bg-red-100 text-red-800 rounded text-xs mr-1">
                      {code}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">CPT Codes</p>
                <div className="space-y-1">
                  {parseJsonField(claim.cpt_codes)?.map((code: string, index: number) => (
                    <span key={index} className="inline-block px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs mr-1">
                      {code}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Patient & Payer Info */}
        <Card>
          <CardHeader>
            <CardTitle>Patient & Payer</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm font-medium text-gray-500">Patient</p>
              <p>{claim.patient_first_name} {claim.patient_last_name}</p>
              <p className="text-sm text-gray-600">DOB: {formatDate(claim.patient_dob)}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">Payer</p>
              <p>{claim.payer_name}</p>
              <p className="text-sm text-gray-600">{claim.payer_phone}</p>
              {claim.payer_portal_url && (
                <a 
                  href={claim.payer_portal_url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline text-sm"
                >
                  Payer Portal
                </a>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recommended Actions */}
      {actions.length > 0 && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Recommended Actions</CardTitle>
            <CardDescription>Actions to take for this claim</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {actions.map((action) => (
                <div key={action.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getActionBadgeColor(action.kind)}`}>
                        {action.kind.replace('_', ' ')}
                      </span>
                      <span className={`px-2 py-1 rounded-full text-xs ${action.status === 'pending' ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'}`}>
                        {action.status}
                      </span>
                    </div>
                    <p className="mt-1">{action.reason}</p>
                    <p className="text-sm text-gray-600">Due: {formatDate(action.due_date)}</p>
                  </div>
                  <GenerateLetterButton claimId={claim.id} />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Documents Checklist */}
      {docs.length > 0 && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Required Documents</CardTitle>
            <CardDescription>Documents needed for this claim</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Document Type</TableHead>
                  <TableHead>Required</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Notes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {docs.map((doc) => (
                  <TableRow key={doc.id}>
                    <TableCell>{doc.kind.replace('_', ' ')}</TableCell>
                    <TableCell>
                      {doc.required ? (
                        <span className="text-red-600">Required</span>
                      ) : (
                        <span className="text-gray-600">Optional</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded-full text-xs ${doc.received ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                        {doc.received ? 'Received' : 'Missing'}
                      </span>
                    </TableCell>
                    <TableCell>{doc.notes || '-'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Tasks */}
      {tasks.length > 0 && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Tasks</CardTitle>
            <CardDescription>Action items for this claim</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {tasks.map((task) => (
                <div key={task.id} className="flex items-center justify-between p-3 border rounded">
                  <div className="flex items-center gap-3">
                    <input 
                      type="checkbox" 
                      checked={task.completed}
                      readOnly
                      className="h-4 w-4"
                    />
                    <div>
                      <p className={task.completed ? 'line-through text-gray-500' : ''}>
                        {task.kind.replace('_', ' ')}
                      </p>
                      <p className="text-sm text-gray-600">Due: {formatDate(task.due_date)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Activity Log */}
      {logs.length > 0 && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Activity Log</CardTitle>
            <CardDescription>Recent activity on this claim</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {logs.map((log) => (
                <div key={log.id} className="border-l-2 border-blue-500 pl-4">
                  <p>{log.summary}</p>
                  <div className="flex gap-4 text-sm text-gray-600 mt-1">
                    <span>Ref: {log.ref_number}</span>
                    <span>SLA: {formatDate(log.sla_date)}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
